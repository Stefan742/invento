import config from '@payload-config'
import { getPayload } from 'payload'
import sharp from 'sharp'

import { checkFormToken, clientIp, isTokenUsed, markTokenUsed, rateLimit } from '@/lib/antispam'
import { notifyRecipient } from '@/lib/email'
import { hallEntrySchema, MAX_PHOTO_BYTES } from '@/lib/hall-entry'
import { siteUrl } from '@/lib/seo'

export const dynamic = 'force-dynamic'

const json = (status: number, body: unknown) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const DAY = 24 * 60 * 60 * 1000

/**
 * A parent sends a build for the Hall of Fame. Saved as "Waiting": the photo stays private until
 * the owner approves it. The photo is decoded and written anew, which proves it is an image and
 * drops its hidden data (GPS position, phone, time).
 */
export async function POST(request: Request) {
  const length = Number(request.headers.get('content-length') || 0)
  if (!length) return json(411, { code: 'bad_request' })
  if (length > MAX_PHOTO_BYTES + 32 * 1024) return json(413, { code: 'photo_size' })
  const ip = clientIp(request.headers)
  // Per visitor, and a daily ceiling for everyone so a script cannot fill the disk.
  if (!rateLimit(`hall:${ip}`, 8, 60 * 60 * 1000) || !rateLimit('hall:all', 200, DAY)) return json(429, { code: 'rate_limited' })

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return json(400, { code: 'bad_request' })
  }
  const str = (k: string) => {
    const v = form.get(k)
    return typeof v === 'string' ? v : ''
  }

  const file = form.get('photo')
  const photoGiven = file instanceof File && file.size > 0
  const parsed = hallEntrySchema.safeParse({
    childName: str('childName'),
    age: str('age') || undefined,
    diplomaTitle: str('diplomaTitle'),
    buildTitle: str('buildTitle'),
    kit: str('kit') || null,
    contactMethod: str('contactMethod'),
    contact: str('contact'),
    consent: str('consent'),
    consentSocial: str('consentSocial'),
    locale: str('locale'),
  })
  if (!parsed.success || !photoGiven) {
    const fields: Record<string, string> = photoGiven ? {} : { photo: 'photo' }
    for (const i of parsed.error?.issues ?? []) fields[String(i.path[0])] ??= i.message
    return json(400, { code: 'validation', fields })
  }
  const token = str('formToken')
  const check = checkFormToken(token)
  if (str('website') || (check !== 'ok' && check !== 'expired')) return json(400, { code: 'spam' })
  if (check === 'expired' || isTokenUsed(token)) return json(400, { code: 'expired' })

  let photo: Buffer
  try {
    const input = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 80_000_000 })
    const { format } = await input.metadata()
    if (!format || !['jpeg', 'png', 'webp'].includes(format)) throw new Error('format')
    photo = await input.rotate().resize(2000, 2000, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 85 }).toBuffer()
  } catch {
    return json(400, { code: 'validation', fields: { photo: 'photo' } })
  }

  const payload = await getPayload({ config })
  const d = parsed.data
  let photoId: number | null = null
  try {
    const kit = d.kit
      ? await payload.find({ collection: 'kits', where: { and: [{ id: { equals: d.kit } }, { _status: { equals: 'published' } }] }, depth: 0, limit: 1 })
      : null
    const saved = await payload.create({
      collection: 'build-photos',
      data: {},
      file: { data: photo, mimetype: 'image/webp', name: 'photo.webp', size: photo.length },
    })
    photoId = saved.id
    await payload.create({
      collection: 'build-entries',
      data: {
        photo: saved.id,
        childName: d.childName,
        age: d.age,
        diplomaTitle: d.diplomaTitle,
        buildTitle: d.buildTitle || null,
        kit: kit?.docs[0]?.id ?? null,
        contactMethod: d.contactMethod,
        contact: d.contact,
        consentConfirmed: true,
        consentSocial: d.consentSocial,
        consentAt: new Date().toISOString(),
        locale: d.locale,
        status: 'waiting',
      },
    })
  } catch (err) {
    if (photoId) await payload.delete({ collection: 'build-photos', id: photoId }).catch(() => undefined)
    payload.logger.error({ msg: 'hall of fame entry could not be saved', err: (err as Error).message })
    return json(500, { code: 'server' })
  }
  markTokenUsed(token)

  // Saved. The email is a convenience and carries nothing about the child.
  const to = await notifyRecipient(payload)
  if (to) {
    await payload
      .sendEmail({
        to,
        subject: 'Нова градба за Салата на славните / New build for the Hall of Fame',
        text: `Погледнете ја и одобрете ја во админ / Review it in the admin:\n${siteUrl()}/admin/collections/build-entries`,
      })
      .catch((err: Error) => payload.logger.error({ msg: 'hall of fame email failed (entry is saved)', err: err.message }))
  }
  return json(200, { ok: true })
}
