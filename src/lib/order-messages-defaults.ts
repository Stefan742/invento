import type { Locale } from './confirm'

/** The thank-you note the seed used before 2026-12-10 ("we'll message you to confirm"). */
export const OLD_SUCCESS_NOTES: Record<Locale, string> = {
  mk: 'Ви благодариме! Ќе ви пишеме на Viber за да ја потврдиме нарачката и доставата. [Сопственикот: прилагодете го текстот.]',
  en: "Thank you! We'll message you on Viber to confirm your order and delivery. [Owner: adjust this text.]",
}
/** What replaced it, only where the owner never changed the old text (migration order_messages). */
export const NEW_SUCCESS_NOTES: Record<Locale, string> = {
  mk: 'Нарачката е примена. Ќе ви пишеме на Viber кога ќе ја подготвиме и кога ќе тргне. Плаќате при достава.',
  en: "Your order is in. We'll message you on Viber when it's ready and on its way. You pay on delivery.",
}
