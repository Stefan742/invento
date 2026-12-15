import { randomBytes } from 'crypto'

import {
  ValidationError,
  type CollectionAfterChangeHook,
  type CollectionAfterDeleteHook,
  type CollectionBeforeChangeHook,
  type PayloadRequest,
} from 'payload'

import { monthKey } from '../lib/hall'
import type { BuildEntry } from '../payload-types'

const idOf = (v: unknown): number | null =>
  typeof v === 'number' ? v : v && typeof v === 'object' && 'id' in v ? (v as { id: number }).id : null

function fail(req: PayloadRequest, path: string, message: string): never {
  const error = new ValidationError({ collection: 'build-entries', errors: [{ path, message }], req })
  error.message = message // see src/hooks/kits.ts: production may return only the message
  throw error
}

/** Token and dates, and the two rules: no approval without consent, one winner per month. */
export const prepareEntry: CollectionBeforeChangeHook<BuildEntry> = async ({ data, originalDoc, operation, req }) => {
  if (operation === 'create') data.diplomaToken = randomBytes(24).toString('base64url')
  const next = { ...originalDoc, ...data }

  if (next.status === 'approved') {
    if (!next.consentConfirmed)
      fail(req, 'consentConfirmed', 'The parent’s consent is needed before approving. / Потребна е согласност од родител пред одобрување.')
    if (!next.approvedAt) data.approvedAt = new Date().toISOString()
  }

  // Taking a winner off the page also gives its month back.
  const leaving = originalDoc?.status === 'approved' && next.status !== 'approved'
  if (leaving) data.winnerMonth = null
  const month = leaving ? null : monthKey(next.winnerMonth)
  if (month) {
    if (next.status !== 'approved')
      fail(req, 'winnerMonth', 'Approve the build first, then make it Build of the month. / Прво одобрете ја градбата.')
    const others = await req.payload.find({
      collection: 'build-entries',
      where: { winnerMonth: { exists: true }, ...(originalDoc?.id ? { id: { not_equals: originalDoc.id } } : {}) },
      depth: 0,
      pagination: false,
      req,
    })
    const taken = others.docs.find((d) => monthKey(d.winnerMonth) === month)
    if (taken)
      fail(req, 'winnerMonth', `That month already has a winner: ${taken.childName}. Clear it there first. / Тој месец веќе има победник: ${taken.childName}.`)
  }
  return data
}

async function setApproved(req: PayloadRequest, photo: number, approved: boolean) {
  const doc = await req.payload.findByID({ collection: 'build-photos', id: photo, depth: 0, disableErrors: true, req })
  if (doc && Boolean(doc.approved) !== approved)
    await req.payload.update({ collection: 'build-photos', id: photo, data: { approved }, depth: 0, req })
}

/** The photo is public exactly while its entry is approved. */
export const syncPhoto: CollectionAfterChangeHook<BuildEntry> = async ({ doc, previousDoc, req }) => {
  const now = idOf(doc.photo)
  const before = idOf(previousDoc?.photo)
  if (before && before !== now) await req.payload.delete({ collection: 'build-photos', id: before, req })
  if (now) await setApproved(req, now, doc.status === 'approved')
  return doc
}

/** Deleting an entry removes the photo files too (deletion requests from parents). */
export const deletePhoto: CollectionAfterDeleteHook<BuildEntry> = async ({ doc, req }) => {
  const photo = idOf(doc.photo)
  if (photo) await req.payload.delete({ collection: 'build-photos', id: photo, req }).catch(() => undefined)
  return doc
}
