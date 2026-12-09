/**
 * Helpers for confirming an order with the customer from the admin (Viber / phone).
 * Client-safe: no server imports.
 */

type Locale = 'mk' | 'en'

export type ConfirmableOrder = {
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

const price = (n: number, locale: Locale) =>
  `${new Intl.NumberFormat(locale === 'mk' ? 'mk-MK' : 'en-GB', { maximumFractionDigits: 0 }).format(n)} ${locale === 'mk' ? 'ден.' : 'MKD'}`

/**
 * A ready-to-send confirmation message in the customer's language. It states only what the order
 * holds (no invented delivery times or prices).
 */
export function confirmationText(o: ConfirmableOrder): string {
  const locale: Locale = o.locale === 'en' ? 'en' : 'mk'
  const first = (o.customerName ?? '').trim().split(/\s+/)[0] || ''
  const lines = (o.items ?? [])
    .filter((i) => i?.titleSnapshot)
    .map((i) => `• ${i.titleSnapshot} × ${i.quantity ?? 1}`)
  const place = [o.city, o.address].map((s) => (s ?? '').trim()).filter(Boolean).join(', ')
  if (locale === 'en') {
    return [
      `Hi${first ? ` ${first}` : ''}! We received your SKLOPI order ${o.ref ?? ''}:`,
      ...lines,
      typeof o.total === 'number' ? `Total: ${price(o.total, 'en')}` : 'We will confirm the price here.',
      `${place ? `Delivery to: ${place}. ` : ''}Payment on delivery.`,
      'Shall we confirm your order?',
    ].join('\n')
  }
  return [
    `Здраво${first ? ` ${first}` : ''}! Ја примивме вашата нарачка ${o.ref ?? ''} од SKLOPI:`,
    ...lines,
    typeof o.total === 'number' ? `Вкупно: ${price(o.total, 'mk')}` : 'Цената ќе ја потврдиме тука.',
    `${place ? `Достава на: ${place}. ` : ''}Плаќање при достава.`,
    'Да ја потврдиме нарачката?',
  ].join('\n')
}
