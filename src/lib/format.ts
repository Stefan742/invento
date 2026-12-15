import type { Locale } from '@/i18n/routing'

const intlLocale = (locale: Locale) => (locale === 'mk' ? 'mk-MK' : 'en-GB')

/** 1.100 in Macedonian. Some browsers do not know mk-MK and would write 1,100, so German, which groups the same way. */
export function formatPrice(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'mk' ? 'de-DE' : 'en-GB', { maximumFractionDigits: 0 }).format(value)
}

export function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Skopje',
  }).format(new Date(iso))
}

/** Date with the time, or only the date when the time is midnight (nobody chose an hour). */
export function formatMoment(iso: string, locale: Locale): string {
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Skopje' }).format(new Date(iso))
  return time === '00:00' ? formatDate(iso, locale) : `${formatDate(iso, locale)}, ${time}`
}

/** Only show a next-drop date that is today or in the future. */
export function isUpcoming(iso: string | null | undefined, now: Date = new Date()): boolean {
  if (!iso) return false
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return false
  const startOfToday = new Date(now)
  startOfToday.setHours(0, 0, 0, 0)
  return d.getTime() >= startOfToday.getTime()
}
