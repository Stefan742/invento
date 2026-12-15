/**
 * Hall of Fame (Сала на славните): medals, diploma wording and the Viber message.
 * Client-safe: no server imports.
 */
import type { Locale } from './confirm'

export const MEDALS = ['gold', 'silver', 'bronze', 'creative', 'neat', 'idea'] as const
export type Medal = (typeof MEDALS)[number]

export const MEDAL_LABELS: Record<Medal, Record<Locale, string>> = {
  gold: { mk: 'Златен медал', en: 'Gold medal' },
  silver: { mk: 'Сребрен медал', en: 'Silver medal' },
  bronze: { mk: 'Бронзен медал', en: 'Bronze medal' },
  creative: { mk: 'Најкреативна градба', en: 'Most creative build' },
  neat: { mk: 'Најуредна градба', en: 'Neatest build' },
  idea: { mk: 'Најдобра идеја', en: 'Best idea' },
}

/** What the diploma calls the child. The parent picks (Macedonian has two forms, English one). */
export const DIPLOMA_TITLES = ['mal', 'mala'] as const
export type DiplomaTitle = (typeof DIPLOMA_TITLES)[number]
export const DIPLOMA_TITLE_LABELS: Record<DiplomaTitle, Record<Locale, string>> = {
  mal: { mk: 'Мал инженер', en: 'Little Engineer' },
  mala: { mk: 'Мала инженерка', en: 'Little Engineer' },
}

export const ENTRY_STATUSES = ['waiting', 'approved', 'rejected'] as const

export const AGE_MIN = 3
export const AGE_MAX = 17

/** "2026-12" for the month a date falls in, in Macedonia (the admin month picker stores an instant). */
export function monthKey(iso: string | null | undefined): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Skopje', year: 'numeric', month: '2-digit' }).formatToParts(d)
  return `${parts.find((p) => p.type === 'year')!.value}-${parts.find((p) => p.type === 'month')!.value}`
}

/** "декември 2026" / "December 2026" */
export function monthLabel(key: string, locale: Locale): string {
  const [y, m] = key.split('-').map(Number)
  const name = new Intl.DateTimeFormat(locale === 'mk' ? 'mk-MK' : 'en-GB', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 15)))
  return `${name} ${y}`
}

export const DIPLOMA_PLACEHOLDERS = '{name} {medal} {link}'

/** Used while "Diploma message" in Site settings is empty. */
export const DEFAULT_DIPLOMA_MESSAGE: Record<Locale, string> = {
  mk: 'Здраво! Градбата на {name} е објавена во нашата Сала на славните. {medal}\nДипломата е тука: {link}\nБраво, {name}!',
  en: "Hello! {name}'s build is now in our Hall of Fame. {medal}\nThe diploma is here: {link}\nWell done, {name}!",
}

export function renderDiplomaMessage(
  template: string | null | undefined,
  o: { name: string; medal?: Medal | null; link: string; locale: Locale },
): string {
  const won = o.medal ? (o.locale === 'mk' ? `Освоено признание: ${MEDAL_LABELS[o.medal].mk}!` : `Award: ${MEDAL_LABELS[o.medal].en}!`) : ''
  const values: Record<string, string> = { name: o.name, medal: won, link: o.link }
  return (template?.trim() || DEFAULT_DIPLOMA_MESSAGE[o.locale])
    .replace(/\{(name|medal|link)\}/g, (_, k: string) => values[k])
    .replace(/[ \t]+$/gm, '')
    .trim()
}

export const diplomaPath = (locale: Locale, token: string) => `/${locale}/diploma/${token}`

/**
 * Latest Build of the month on top; then medal winners (gold first) and winners of earlier months,
 * who keep their title; then everyone else. Newest first within each.
 */
export function arrangeHall<T extends { id: number; medal: Medal | null; month: string | null; approvedAt: string }>(entries: T[]) {
  const winner = entries.filter((e) => e.month).sort((a, b) => b.month!.localeCompare(a.month!))[0] ?? null
  const rest = entries.filter((e) => e.id !== winner?.id).sort((a, b) => b.approvedAt.localeCompare(a.approvedAt))
  const rank = (e: T) => (e.medal ? MEDALS.indexOf(e.medal) : MEDALS.length)
  return {
    winner,
    medals: rest.filter((e) => e.medal || e.month).sort((a, b) => rank(a) - rank(b)),
    others: rest.filter((e) => !e.medal && !e.month),
  }
}
