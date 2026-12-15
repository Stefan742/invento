/**
 * Messages to the customer about their order (sent by the owner on Viber from the admin).
 * The wording lives in Admin → Site settings → Order messages, per stage and language; these are
 * the starting texts. The customer sends an order, the owner accepts it and writes; the customer never has to confirm.
 * Client-safe: no server imports.
 */

import { formatPrice } from './format'

export type Locale = 'mk' | 'en'
export const MESSAGE_STAGES = ['confirmed', 'in_production', 'shipped', 'delivered'] as const
export type MessageStage = (typeof MESSAGE_STAGES)[number]

export const STAGE_LABELS: Record<MessageStage, string> = {
  confirmed: 'Accepted / Прифатена',
  in_production: 'In production / Во изработка',
  shipped: 'Shipped / Испратена',
  delivered: 'Delivered / Доставена',
}

/** Which message fits an order's status (a new order gets the "accepted" one). */
export function stageForStatus(status: string | null | undefined): MessageStage | null {
  if (status === 'new' || status === 'confirmed') return 'confirmed'
  if (status === 'in_production' || status === 'shipped' || status === 'delivered') return status
  return null // cancelled
}

export const PLACEHOLDERS = '{name} {ref} {items} {total} {address} {link}'

/** Starting texts. No delivery times or other promises: the owner adds those in their own words. */
export const DEFAULT_ORDER_MESSAGES: Record<Locale, Record<MessageStage, string>> = {
  mk: {
    confirmed: 'Здраво {name}! Вашата нарачка {ref} е прифатена и ја подготвуваме:\n{items}\nПлаќате при достава: {total}.\nСледете ја нарачката тука: {link}\nВи благодариме!',
    in_production: 'Здраво {name}! Вашата нарачка {ref} е во изработка. Ќе ви пишеме кога ќе ја испратиме.',
    shipped: 'Здраво {name}! Вашата пратка {ref} е на пат до {address}. Плаќате при достава: {total}.',
    delivered: 'Ви благодариме за нарачката {ref}, {name}! Уживајте во градењето.',
  },
  en: {
    confirmed: "Hi {name}! Your order {ref} is accepted and we're preparing it:\n{items}\nYou pay on delivery: {total}.\nFollow your order here: {link}\nThank you!",
    in_production: "Hi {name}! Your order {ref} is being made. We'll message you when it ships.",
    shipped: 'Hi {name}! Your parcel {ref} is on its way to {address}. You pay on delivery: {total}.',
    delivered: 'Thank you for your order {ref}, {name}! Enjoy building.',
  },
}

export type MessageOrder = {
  /** The customer's private order page; see orderPath. */
  link?: string | null
  ref?: string | null
  customerName?: string | null
  city?: string | null
  address?: string | null
  subtotal?: number | null
  shippingFee?: number | null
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
  `${formatPrice(n, locale)} ${locale === 'mk' ? 'ден' : 'MKD'}`

/**
 * What the customer pays. Falls back to the parts, so a delivery price typed into the order counts
 * before saving; without one it says "1.100 ден. + достава". Null only when a box has no price.
 */
export function amountToPay(o: MessageOrder, locale: Locale): string | null {
  const fee = typeof o.shippingFee === 'number' ? o.shippingFee : null
  if (typeof o.subtotal === 'number') {
    return fee !== null ? money(o.subtotal + fee, locale) : `${money(o.subtotal, locale)} + ${locale === 'mk' ? 'достава' : 'delivery'}`
  }
  return typeof o.total === 'number' ? money(o.total, locale) : null
}

/** Opens the customer's Instagram profile, where "Message" starts the chat. */
export const instagramProfile = (username: string | null | undefined) =>
  username ? `https://www.instagram.com/${encodeURIComponent(username)}/` : null

/** The customer's private page: what they ordered and where the order is now. */
export const orderPath = (locale: Locale, token: string) => `/${locale}/order/${token}`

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
    total: amountToPay(o, locale) ?? (locale === 'mk' ? 'договорениот износ' : 'the agreed amount'),
    link: o.link ?? '',
    address: [o.city, o.address].map((s) => (s ?? '').trim()).filter(Boolean).join(', '),
  }
  // An order typed in by hand has no page: leave the whole line about the link out.
  const text = o.link ? template : template.split('\n').filter((line) => !line.includes('{link}')).join('\n')
  return text
    .replace(/\{(name|ref|items|total|address|link)\}/g, (_, k: string) => values[k])
    .replace(/[ \t]+([!,.?])/g, '$1') // "Здраво !" when there is no name
    .trim()
}
