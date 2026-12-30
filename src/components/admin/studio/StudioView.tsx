import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import type { AdminViewServerProps } from 'payload'

import { isAdminUser } from '@/access'
import { monthKey } from '@/lib/hall'
import { siteUrl } from '@/lib/seo'
import type { BuildPhoto, Media } from '@/payload-types'

import { Studio, type StudioBuild, type StudioKit } from './Studio'

const now = () => Date.now()

/** Admin → Instagram studio (/admin/studio). Admins only. */
export async function StudioView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  const payload = req.payload
  const isAdmin = isAdminUser(req.user as Parameters<typeof isAdminUser>[0])

  const content = !req.user ? (
    <p>Please log in. / Најавете се.</p>
  ) : !isAdmin ? (
    <p>Only admins can use the studio. / Само за администратори.</p>
  ) : (
    await (async () => {
      const [kits, settings, saved, entries] = await Promise.all([
        payload.find({
          collection: 'kits',
          locale: 'mk',
          fallbackLocale: 'en',
          depth: 1,
          limit: 50,
          where: { _status: { equals: 'published' } },
          sort: 'sortOrder',
          req,
        }),
        payload.findGlobal({ slug: 'site-settings', locale: 'mk', depth: 0, req }),
        payload.findGlobal({ slug: 'instagram-studio', depth: 0, req }),
        // Only builds the parent allowed on Instagram and Facebook. The contact is never read.
        payload.find({
          collection: 'build-entries',
          locale: 'mk',
          fallbackLocale: 'en',
          depth: 1,
          limit: 24,
          where: { and: [{ status: { equals: 'approved' } }, { consentConfirmed: { equals: true } }, { consentSocial: { equals: true } }] },
          select: { childName: true, age: true, diplomaTitle: true, buildTitle: true, kit: true, medal: true, winnerMonth: true, photo: true },
          sort: '-approvedAt',
          req,
        }),
      ])
      const studioKits: StudioKit[] = kits.docs.map((k) => {
        const img = typeof k.heroImage === 'object' ? (k.heroImage as Media | null) : null
        const photoUrl = img?.sizes?.hero?.url || img?.sizes?.card?.url || img?.url || null
        return {
          id: k.id,
          title: k.title ?? '',
          price: k.priceMKD ?? null,
          stockRemaining: k.stockRemaining ?? null,
          stockTotal: k.stockTotal ?? null,
          ageMin: k.ageMin ?? null,
          ageMax: k.ageMax ?? null,
          buildTimeMinutes: k.buildTimeMinutes ?? null,
          shortDescription: k.shortDescription ?? '',
          releaseDate: k.comingSoon ? (k.releaseDate ?? null) : null,
          photoUrl,
        }
      })
      const studioBuilds: StudioBuild[] = entries.docs.map((e) => ({
        id: e.id,
        name: e.childName,
        age: e.age,
        girl: e.diplomaTitle === 'mala',
        title: e.buildTitle ?? '',
        kit: e.kit && typeof e.kit === 'object' ? (e.kit.title ?? '') : '',
        medal: e.medal ?? null,
        month: monthKey(e.winnerMonth),
        photoUrl: typeof e.photo === 'object' ? ((e.photo as BuildPhoto | null)?.url ?? null) : null,
      }))
      const handle = settings.instagramHandle?.replace(/^@/, '').trim() || null
      return <Studio kits={studioKits} builds={studioBuilds} today={now()} site={siteUrl()} handle={handle} saved={(saved.texts ?? {}) as Record<string, unknown>} />
    })()
  )

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={initPageResult.locale}
      params={params}
      payload={payload}
      permissions={initPageResult.permissions}
      searchParams={searchParams}
      user={req.user ?? undefined}
      visibleEntities={initPageResult.visibleEntities}
    >
      <Gutter>
        <h1 style={{ margin: '1.5rem 0 0.25rem' }}>Instagram studio</h1>
        <p style={{ margin: '0 0 1.5rem', opacity: 0.75 }}>
          Edit the texts, then download PNG (posts, stories) or MP4 (reels). / Изменете ги текстовите и преземете.
        </p>
        {content}
      </Gutter>
    </DefaultTemplate>
  )
}
