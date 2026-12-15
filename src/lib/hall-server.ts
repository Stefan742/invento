import 'server-only'

import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { getPayload, type Payload } from 'payload'

import type { CacheTag } from '@/hooks/revalidate'
import type { Locale } from '@/i18n/routing'
import type { BuildEntry, BuildPhoto } from '@/payload-types'

import { monthKey, type Medal } from './hall'
import { toRelative } from './media'

/** Everything the public page gets about a build. The parent's contact is never read here. */
export type HallEntry = {
  id: number
  name: string
  age: number
  title: string | null
  kit: string | null
  medal: Medal | null
  month: string | null
  approvedAt: string
  photo: { src: string; width: number; height: number; thumb: string; thumbSize: number }
}

const tags: CacheTag[] = ['build-entries', 'kits']

export const getHallEntries = unstable_cache(
  async (locale: Locale): Promise<HallEntry[]> => {
    const payload = await getPayload({ config })
    const res = await payload.find({
      collection: 'build-entries',
      locale,
      fallbackLocale: locale === 'mk' ? 'en' : 'mk',
      where: { and: [{ status: { equals: 'approved' } }, { consentConfirmed: { equals: true } }] },
      select: { childName: true, age: true, buildTitle: true, kit: true, medal: true, winnerMonth: true, approvedAt: true, photo: true },
      depth: 1,
      limit: 300,
      sort: '-approvedAt',
    })
    return res.docs.flatMap((d): HallEntry[] => {
      const p = d.photo as BuildPhoto | number | null
      if (!p || typeof p !== 'object' || !p.url) return []
      return [
        {
          id: d.id,
          name: d.childName,
          age: d.age,
          title: d.buildTitle || null,
          kit: d.kit && typeof d.kit === 'object' ? d.kit.title : null,
          medal: d.medal ?? null,
          month: monthKey(d.winnerMonth),
          approvedAt: d.approvedAt ?? '',
          photo: {
            src: toRelative(p.url),
            width: p.width || 1200,
            height: p.height || 1200,
            thumb: toRelative(p.sizes?.card?.url || p.url),
            thumbSize: p.sizes?.card?.width || 800,
          },
        },
      ]
    })
  },
  ['hall-entries'],
  { tags, revalidate: 3600 },
)

/** The entry behind a private diploma link; only once approved. */
export async function getEntryByToken(payload: Payload, token: string, locale: Locale): Promise<BuildEntry | null> {
  if (!/^[A-Za-z0-9_-]{32}$/.test(token)) return null
  const res = await payload.find({
    collection: 'build-entries',
    locale,
    fallbackLocale: locale === 'mk' ? 'en' : 'mk',
    where: { and: [{ diplomaToken: { equals: token } }, { status: { equals: 'approved' } }] },
    depth: 1,
    limit: 1,
  })
  return res.docs[0] ?? null
}
