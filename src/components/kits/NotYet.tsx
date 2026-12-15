import { getTranslations } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { countdownTarget, getAvailability } from '@/lib/availability'
import { contactLinks } from '@/lib/contact'
import { getSiteSettings } from '@/lib/data'
import { formatMoment } from '@/lib/format'
import type { Kit } from '@/payload-types'

import { Illustration } from '../illustrations/Illustration'
import { SendOnViber } from '../order/SendOnViber'
import { cx } from '../ui'
import { Countdown } from './Countdown'

/** Pieces shared by everything that shows a kit nobody can order right now (coming soon or sold out). */

export async function stateLabel(kit: Kit, locale: Locale) {
  const t = await getTranslations({ locale, namespace: 'common' })
  return getAvailability(kit) === 'sold_out' ? t('soldOut') : t('comingSoon')
}

/** The date as a sentence: "Out on …" / "Next batch: …"; without a date, only that a batch is coming. */
export async function notYetDate(kit: Kit, locale: Locale): Promise<string | null> {
  const t = await getTranslations({ locale, namespace: 'common' })
  const target = countdownTarget(kit)
  const soldOut = getAvailability(kit) === 'sold_out'
  if (target) {
    const date = formatMoment(target, locale)
    return soldOut ? t('nextDropDate', { date }) : t('releaseDate', { date })
  }
  return soldOut ? t('nextBatchSoon') : null
}

/** The closed SKLOPI box with a strip of tape across it: orange for "soon", paper for "sold out". */
export async function TapedBox({ kit, locale, className }: { kit: Kit; locale: Locale; className?: string }) {
  const soldOut = getAvailability(kit) === 'sold_out'
  return (
    <div className={cx('relative grid place-items-center overflow-hidden', className)}>
      <div aria-hidden="true" className="bg-navy-80 absolute aspect-square w-[84%] rounded-full" />
      <Illustration
        name="box-closed"
        className="relative w-[66%] [--ink:var(--color-navy)] transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-2"
      />
      <p
        className={cx(
          'display border-navy text-navy absolute inset-x-[-6%] top-[58%] rotate-[-5deg] border-y-[3px] py-1.5 text-center text-[2.1rem] leading-none',
          soldOut ? 'bg-paper' : 'bg-orange',
        )}
      >
        {await stateLabel(kit, locale)}
      </p>
    </div>
  )
}

/** "Tell me when it's out": copies a message about this kit and opens a Viber chat with the shop. */
export async function TellMe({ kit, locale, className }: { kit: Kit; locale: Locale; className?: string }) {
  const [t, settings] = await Promise.all([getTranslations({ locale, namespace: 'tellMe' }), getSiteSettings(locale)])
  const { viber } = contactLinks(settings)
  if (!viber) return null
  const kind = getAvailability(kit) === 'sold_out' ? 'again' : 'release'
  return (
    <SendOnViber
      href={viber}
      text={t(`${kind}Message`, { title: kit.title })}
      label={t(kind)}
      srLabel={`: ${kit.title}`}
      hint={t('hint')}
      className={className}
    />
  )
}

/** Kit page: the same state as on the card, as a navy panel with the countdown. */
export async function NotYetPanel({ kit, locale }: { kit: Kit; locale: Locale }) {
  const target = countdownTarget(kit)
  const date = await notYetDate(kit, locale)
  return (
    <div className="bg-navy text-paper space-y-4 rounded-2xl p-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p
          className={cx(
            'display text-navy rotate-[-2deg] rounded-md px-3 py-1 text-3xl leading-none',
            getAvailability(kit) === 'sold_out' ? 'bg-paper' : 'bg-orange',
          )}
        >
          {await stateLabel(kit, locale)}
        </p>
        {date ? <p className="font-semibold">{date}</p> : null}
      </div>
      {target ? (
        <div className="max-w-sm">
          <Countdown key={target} target={target} />
        </div>
      ) : null}
    </div>
  )
}
