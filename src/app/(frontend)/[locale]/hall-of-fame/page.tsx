import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { MedalIcon } from '@/components/brand/MedalIcon'
import { Lightbox, type LightboxPhoto } from '@/components/gallery/Lightbox'
import { BuildForm } from '@/components/hall/BuildForm'
import { PageHeader } from '@/components/layout/PageHeader'
import { Section } from '@/components/sections/Section'
import { buttonClass } from '@/components/ui'
import type { Locale } from '@/i18n/routing'
import { issueFormToken } from '@/lib/antispam'
import { getKits, getSiteSettings } from '@/lib/data'
import { arrangeHall, MEDAL_LABELS, monthLabel } from '@/lib/hall'
import { getHallEntries, type HallEntry } from '@/lib/hall-server'
import { buildMetadata } from '@/lib/seo'

type Props = { params: Promise<{ locale: Locale }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'hall' })
  const tn = await getTranslations({ locale, namespace: 'nav' })
  return buildMetadata({ locale, path: '/hall-of-fame', title: tn('hall'), description: t('intro') })
}

/** Approved builds from families: Build of the month, medal winners, everyone; then the form. */
export default async function HallOfFamePage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const [t, tc, entries, kits, settings] = await Promise.all([
    getTranslations({ locale, namespace: 'hall' }),
    getTranslations({ locale, namespace: 'common' }),
    getHallEntries(locale),
    getKits(locale),
    getSiteSettings(locale),
  ])
  const { winner, medals, others } = arrangeHall(entries)
  const open = settings.hallOpen !== false

  const labels = {
    close: tc('close'),
    previous: tc('previous'),
    next: tc('next'),
    open: t.raw('open') as string,
    placeholder: tc('placeholder'),
  }
  const who = (e: HallEntry) => t('builtBy', { name: e.name, age: e.age })
  const what = (e: HallEntry) => [e.title, e.kit].filter(Boolean).join(' · ')
  const photo = (e: HallEntry, large = false): LightboxPhoto => {
    const alt = t('photoAlt', { name: e.name })
    return {
      id: String(e.id),
      src: e.photo.src,
      width: e.photo.width,
      height: e.photo.height,
      alt: e.title ? `${e.title}. ${alt}` : alt,
      thumbSrc: large ? e.photo.src : e.photo.thumb,
      thumbWidth: large ? e.photo.width : e.photo.thumbSize,
      thumbHeight: large ? e.photo.height : e.photo.thumbSize,
      caption: e.title || e.kit,
      credit: who(e),
      unoptimized: true,
    }
  }
  const grid = (list: HallEntry[]) => (
    <Lightbox
      photos={list.map((e) => photo(e))}
      labels={labels}
      listClassName="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4"
      itemExtras={list.map((e) => (
        <div key={e.id} className="mt-4">
          {e.medal ? (
            <p className="bg-yellow border-navy relative -mt-9 mb-3 inline-flex max-w-full items-center gap-2 rounded-2xl border-[3px] py-1 pr-3 pl-2 text-sm leading-tight font-bold">
              <MedalIcon medal={e.medal} className="h-8 w-auto shrink-0" />
              {MEDAL_LABELS[e.medal][locale]}
            </p>
          ) : null}
          <p className="display text-2xl break-words">{who(e)}</p>
          {e.month ? (
            <p className="mt-1 font-bold">
              {t('month')}, {monthLabel(e.month, locale)}
            </p>
          ) : null}
          {what(e) ? <p className="mt-1 font-medium break-words">{what(e)}</p> : null}
        </div>
      ))}
    />
  )

  return (
    <main id="main">
      <PageHeader title={t('title')} intro={t('intro')} world="yellow" art="rocket">
        {open ? (
          <a href="#send" className={buttonClass('orange', 'mt-7 text-lg')}>
            {t('send')}
          </a>
        ) : null}
      </PageHeader>

      {winner ? (
        <Section world="navy" anchor="hall-winner" labelledBy="winner-title" gears={false}>
          <div className="container-x grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-2">
            <Lightbox photos={[photo(winner, true)]} labels={labels} listClassName="mx-auto w-full max-w-xl" />
            <div>
              <h2 id="winner-title" className="display text-yellow text-5xl sm:text-7xl">
                {t('month')}
              </h2>
              <p className="mt-2 text-xl font-bold">{monthLabel(winner.month!, locale)}</p>
              <div className="mt-6 flex items-center gap-5">
                {winner.medal ? <MedalIcon medal={winner.medal} className="h-28 w-auto shrink-0" /> : null}
                <div className="min-w-0">
                  <p className="display text-4xl break-words">{who(winner)}</p>
                  {what(winner) ? <p className="mt-1 text-lg break-words">{what(winner)}</p> : null}
                  {winner.medal ? <p className="mt-1 text-lg font-bold">{MEDAL_LABELS[winner.medal][locale]}</p> : null}
                </div>
              </div>
            </div>
          </div>
        </Section>
      ) : null}

      {entries.length && !medals.length && !others.length ? null : (
        <section className="bg-paper text-navy">
          <div className="container-x space-y-16 py-16 sm:py-20">
            {entries.length ? null : <p className="text-xl font-semibold">{t('empty')}</p>}
            {medals.length ? (
              <div>
                <h2 className="display mb-8 text-5xl">{t('medals')}</h2>
                {grid(medals)}
              </div>
            ) : null}
            {others.length ? (
              <div>
                <h2 className="display mb-8 text-5xl">{t('all')}</h2>
                {grid(others)}
              </div>
            ) : null}
          </div>
        </section>
      )}

      <Section world="teal" id="send" anchor="hall-send" labelledBy="send-title" gears={false} className="scroll-mt-20">
        <div className="container-x py-16 sm:py-20">
          <h2 id="send-title" className="display text-5xl break-words sm:text-7xl">
            {t('form.title')}
          </h2>
          {open ? (
            <>
              <p className="mt-3 mb-8 text-lg font-medium">{t('form.lead')}</p>
              <BuildForm formToken={issueFormToken()} kits={kits.map((k) => ({ id: k.id, title: k.title }))} />
            </>
          ) : (
            <p className="mt-4 text-xl font-semibold">{t('closed')}</p>
          )}
        </div>
      </Section>
    </main>
  )
}
