import type { Payload, PayloadRequest } from 'payload'

import { DEFAULT_ORDER_MESSAGES, MESSAGE_STAGES, type Locale } from './confirm'

/** The thank-you note the seed used before 2026-12-10 ("we'll message you to confirm"). */
const OLD_SUCCESS_NOTES: Record<Locale, string> = {
  mk: 'Ви благодариме! Ќе ви пишеме на Viber за да ја потврдиме нарачката и доставата. [Сопственикот: прилагодете го текстот.]',
  en: "Thank you! We'll message you on Viber to confirm your order and delivery. [Owner: adjust this text.]",
}
const NEW_SUCCESS_NOTES: Record<Locale, string> = {
  mk: 'Нарачката е примена. Ќе ви пишеме на Viber кога ќе ја подготвиме и кога ќе тргне. Плаќате при достава.',
  en: "Your order is in. We'll message you on Viber when it's ready and on its way. You pay on delivery.",
}

/**
 * Fills the order messages that are still empty with the starting texts, and replaces the old
 * seeded thank-you note only if the owner never changed it. Never overwrites the owner's words.
 * `req` keeps the work inside a migration's transaction.
 */
export async function fillOrderMessageDefaults(payload: Payload, req?: PayloadRequest) {
  const changed: string[] = []
  for (const locale of ['mk', 'en'] as const) {
    const s = await payload.findGlobal({ slug: 'site-settings', locale, fallbackLocale: false, depth: 0, req })
    const current = (s.orderMessages ?? {}) as Partial<Record<(typeof MESSAGE_STAGES)[number], string | null>>
    const orderMessages = Object.fromEntries(
      MESSAGE_STAGES.map((stage) => [stage, current[stage]?.trim() ? current[stage] : DEFAULT_ORDER_MESSAGES[locale][stage]]),
    )
    const data: Record<string, unknown> = { orderMessages }
    if (s.orderSuccessNote === OLD_SUCCESS_NOTES[locale]) data.orderSuccessNote = NEW_SUCCESS_NOTES[locale]
    await payload.updateGlobal({ slug: 'site-settings', locale, data, depth: 0, req, context: { disableRevalidate: true } })
    changed.push(locale)
  }
  return changed
}
