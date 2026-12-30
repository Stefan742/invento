import config from '@payload-config'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { getPayload } from 'payload'

import { MedalIcon } from '@/components/brand/MedalIcon'
import { SklopiHead } from '@/components/brand/SklopiLogo'
import { ShareDiploma } from '@/components/hall/ShareDiploma'
import { Section } from '@/components/sections/Section'
import { buttonClass, ButtonLink } from '@/components/ui'
import type { Locale } from '@/i18n/routing'
import { MEDAL_LABELS } from '@/lib/hall'
import { getEntryByToken } from '@/lib/hall-server'

type Props = { params: Promise<{ locale: Locale; token: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'diploma' })
  // Private, unguessable link: never indexed, never sent as a referrer.
  return { title: t('metaTitle'), robots: { index: false, follow: false }, referrer: 'no-referrer' }
}

/** The private page a parent gets: congratulations and the PDF. Works only while approved. */
export default async function DiplomaPage({ params }: Props) {
  const { locale, token } = await params
  setRequestLocale(locale)
  const entry = await getEntryByToken(await getPayload({ config }), token, locale)
  if (!entry) notFound()
  const t = await getTranslations({ locale, namespace: 'diploma' })
  const pdf = `/api/diploma/${token}`

  return (
    <main id="main">
      <Section world="orange" anchor="diploma" labelledBy="diploma-title" className="min-h-[80dvh]">
        <div className="container-x flex flex-col items-center py-16 text-center sm:py-24">
          {entry.medal ? <MedalIcon medal={entry.medal} className="h-40 w-auto" /> : <SklopiHead className="h-36 w-auto" />}
          <h1 id="diploma-title" className="display mt-6 max-w-full text-[clamp(2.75rem,11vw,7rem)] leading-none break-words">
            {t('title', { name: entry.childName.toLocaleUpperCase(locale) })}
          </h1>
          {entry.medal ? <p className="mt-4 text-2xl font-bold">{MEDAL_LABELS[entry.medal][locale]}</p> : null}
          <p className="mt-4 text-xl font-medium">{t('text')}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href={`${pdf}?download`} download className={buttonClass('navy', 'text-lg')}>
              {t('download')}
            </a>
            <a href={pdf} className={buttonClass('paper', 'text-lg')}>
              {t('open')}
            </a>
          </div>
          <p className="mt-4 text-sm font-medium">{t('print')}</p>
          <ShareDiploma src={`${pdf}/picture`} />
          <ButtonLink href="/hall-of-fame" variant="outline" className="mt-10">
            {t('hall')}
          </ButtonLink>
        </div>
      </Section>
    </main>
  )
}
