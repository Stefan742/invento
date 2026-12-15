import type { Payload } from 'payload'

import type { Order } from '@/payload-types'

import { amountToPay } from './confirm'
import { formatPrice } from './format'
import { siteUrl } from './seo'

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

function lines(order: Order) {
  return (order.items ?? []).map((i) => {
    const price = typeof i.priceSnapshot === 'number' ? ` · ${formatPrice(i.priceSnapshot, 'mk')} ден.` : ''
    return `${i.titleSnapshot} × ${i.quantity}${price}`
  })
}

const html = (paragraphs: string[]) =>
  `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#0D1B2A">${paragraphs
    .map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`)
    .join('')}</div>`

/** Where order and contact notifications go: ORDER_NOTIFY_EMAIL, else the email in Site settings. */
export async function notifyRecipient(payload: Payload): Promise<string | null> {
  if (process.env.ORDER_NOTIFY_EMAIL) return process.env.ORDER_NOTIFY_EMAIL
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  return settings.email || null
}

/** Owner notification for every new order. Contains personal data: goes only to the owner. */
export async function sendOwnerNotification(payload: Payload, order: Order) {
  const to = await notifyRecipient(payload)
  if (!to) {
    payload.logger.warn({ msg: 'no notification email (ORDER_NOTIFY_EMAIL / Site settings email): owner notification skipped', ref: order.ref })
    return
  }
  const body = [
    `Нова нарачка / New order: ${order.ref}`,
    lines(order).join('\n'),
    `Вкупно / Total: ${amountToPay(order, 'mk') ?? '?'}`,
    [
      `Име / Name: ${order.customerName}`,
      `Телефон / Phone: ${order.phone}`,
      `Град / City: ${order.city}`,
      `Адреса / Address: ${order.address}`,
      `Контакт / Contact via: ${order.preferredContact}${order.instagram ? ` @${order.instagram}` : ''}`,
      `Јазик / Language: ${order.locale}`,
    ]
      .filter(Boolean)
      .join('\n'),
    order.notes ? `Забелешка / Notes:\n${order.notes}` : '',
    `Admin: ${siteUrl()}/admin/collections/orders/${order.id}`,
  ].filter(Boolean)
  await payload.sendEmail({
    to,
    subject: `Нова нарачка ${order.ref} / New order`,
    text: body.join('\n\n'),
    html: html(body),
  })
}
