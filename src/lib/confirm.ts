/**
 * Messages to the customer about their order (sent by the owner on Viber from the admin).
 * The wording lives in Admin → Site settings → Order messages, per stage and language; these are
 * the starting texts. They inform, they never ask: the order is final once placed.
 * Client-safe: no server imports.
 */

export type Locale = 'mk' | 'en'
export const MESSAGE_STAGES = ['confirmed', 'in_production', 'shipped', 'delivered'] as const
export type MessageStage = (typeof MESSAGE_STAGES)[number]

export const STAGE_LABELS: Record<MessageStage, string> = {
  confirmed: 'Confirmed / Потврдена',
  in_production: 'In production / Во изработка',
  shipped: 'Shipped / Испратена',
  delivered: 'Delivered / Доставена',
}

/** Which message fits an order's status (a new order gets the confirmation). */
export function stageForStatus(status: string | null | undefined): MessageStage | null {
  if (status === 'new' || status === 'confirmed') return 'confirmed'
  if (status === 'in_production' || status === 'shipped' || status === 'delivered') return status
  return null // cancelled
}

export const PLACEHOLDERS = '{name} {ref} {items} {total} {address}'

/** Starting texts. No delivery times or other promises: the owner adds those in their own words. */
export const DEFAULT_ORDER_MESSAGES: Record<Locale, Record<MessageStage, string>> = {
  mk: {
    confirmed: 'Здраво {name}! Вашата нарачка {ref} е примена и ја подготвуваме:\n{items}\nПлаќате {total} при достава. Ви благодариме!',
    in_production: 'Здраво {name}! Вашата нарачка {ref} е во изработка. Ќе ви пишеме кога ќе ја испратиме.',
    shipped: 'Здраво {name}! Вашата пратка {ref} е на пат до {address}. Плаќате {total} при достава.',
    delivered: 'Ви благодариме за нарачката {ref}, {name}! Уживајте во градењето.',
  },
  en: {
    confirmed: "Hi {name}! Your order {ref} is in and we're preparing it:\n{items}\nYou pay {total} on delivery. Thank you!",
    in_production: "Hi {name}! Your order {ref} is being made. We'll message you when it ships.",
    shipped: 'Hi {name}! Your parcel {ref} is on its way to {address}. You pay {total} on delivery.',
    delivered: 'Thank you for your order {ref}, {name}! Enjoy building.',
  },
}

export type MessageOrder = {
  ref?: string | null
  customerName?: string | null
  city?: string | null
  address?: string | null
  total?: number | null
  locale?: string | null
  items?: { titleSnapshot?: string | null; quantity?: number | null }[] | null
}

/** International number ("+389…") from what is stored, or null. */
export function intlPhone(phone: string | null | undefined): string | null {
  const digits = (phone ?? '').replace(/[^0-9+]/g, '')
  if (!digits) return null
  if (digits.startsWith('+')) return digits
  if (digits.startsWith('00')) return `+${digits.slice(2)}`
  if (digits.startsWith('0')) return `+389${digits.slice(1)}` // local Macedonian number
  return `+${digits}`
}

/** Opens a Viber chat with this number (the "+" must be encoded as %2B). */
export function viberChatLink(phone: string | null | undefined): string | null {
  const intl = intlPhone(phone)
  return intl ? `viber://chat?number=${encodeURIComponent(intl)}` : null
}

export const orderLocale = (o: { locale?: string | null }): Locale => (o.locale === 'en' ? 'en' : 'mk')

const money = (n: number, locale: Locale) =>
  `${new Intl.NumberFormat(locale === 'mk' ? 'mk-MK' : 'en-GB', { maximumFractionDigits: 0 }).format(n)} ${locale === 'mk' ? 'ден.' : 'MKD'}`

/** Fills a message template with the order's details. Unknown placeholders are left as they are. */
export function renderOrderMessage(template: string, o: MessageOrder): string {
  const locale = orderLocale(o)
  const values: Record<string, string> = {
    name: (o.customerName ?? '').trim().split(/\s+/)[0] || '',
    ref: o.ref ?? '',
    items: (o.items ?? [])
      .filter((i) => i?.titleSnapshot)
      .map((i) => `• ${i.titleSnapshot} × ${i.quantity ?? 1}`)
      .join('\n'),
    total:
      typeof o.total === 'number' ? money(o.total, locale) : locale === 'mk' ? 'договорениот износ' : 'the agreed amount',
    address: [o.city, o.address].map((s) => (s ?? '').trim()).filter(Boolean).join(', '),
  }
  return template
    .replace(/\{(name|ref|items|total|address)\}/g, (_, k: string) => values[k])
    .replace(/[ \t]+([!,.?])/g, '$1') // "Здраво !" when there is no name
    .trim()
}
