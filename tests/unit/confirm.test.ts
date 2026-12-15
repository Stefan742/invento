import { describe, expect, it } from 'vitest'

import { amountToPay, DEFAULT_ORDER_MESSAGES, instagramProfile, intlPhone, orderPath, renderOrderMessage, stageForStatus, viberChatLink } from '@/lib/confirm'

describe('order messages', () => {
  it('turns stored numbers into international ones', () => {
    expect(intlPhone('+38970123456')).toBe('+38970123456')
    expect(intlPhone('070 123 456')).toBe('+38970123456')
    expect(intlPhone('0038970123456')).toBe('+38970123456')
    expect(intlPhone('')).toBeNull()
    expect(viberChatLink('+38970123456')).toBe('viber://chat?number=%2B38970123456')
    expect(viberChatLink(null)).toBeNull()
  })

  it('picks the message for the order status', () => {
    expect(stageForStatus('new')).toBe('confirmed')
    expect(stageForStatus('confirmed')).toBe('confirmed')
    expect(stageForStatus('shipped')).toBe('shipped')
    expect(stageForStatus('cancelled')).toBeNull()
  })

  const order = {
    ref: 'SKL-0012',
    customerName: 'Ана Петровска',
    city: 'Скопје',
    address: 'Партизанска 1',
    total: 1200,
    locale: 'mk',
    link: 'https://x.mk/mk/order/abc',
    items: [{ titleSnapshot: 'Мини катапулта', quantity: 2 }],
  }

  it('fills the placeholders', () => {
    const t = renderOrderMessage(DEFAULT_ORDER_MESSAGES.mk.confirmed, order)
    expect(t).toContain('Здраво Ана!')
    expect(t).toContain('SKL-0012 е прифатена')
    expect(t).toContain('• Мини катапулта × 2')
    expect(t).toContain('Плаќате при достава: 1.200 ден.\nСледете ја нарачката тука: https://x.mk/mk/order/abc\nВи благодариме!')
    expect(renderOrderMessage(DEFAULT_ORDER_MESSAGES.mk.shipped, order)).toContain('на пат до Скопје, Партизанска 1.')
  })

  it('states, never asks, and never invents a price', () => {
    for (const locale of ['mk', 'en'] as const)
      for (const text of Object.values(DEFAULT_ORDER_MESSAGES[locale])) expect(text).not.toContain('?')
    const t = renderOrderMessage(DEFAULT_ORDER_MESSAGES.en.confirmed, { ...order, locale: 'en', total: null })
    expect(t).toContain('You pay on delivery: the agreed amount.')
    expect(t).not.toMatch(/MKD/)
  })

  it('leaves the whole link line out when the order has no page', () => {
    const t = renderOrderMessage(DEFAULT_ORDER_MESSAGES.mk.confirmed, { ...order, link: null })
    expect(t).not.toMatch(/Следете|\{link\}/)
    expect(t).toContain('ден.\nВи благодариме!')
    expect(orderPath('en', 'abc')).toBe('/en/order/abc')
  })

  it('says what to pay, with the delivery price as soon as it is known', () => {
    expect(amountToPay({ subtotal: 1100 }, 'mk')).toBe('1.100 ден + достава')
    expect(amountToPay({ subtotal: 1100, shippingFee: 150 }, 'mk')).toBe('1.250 ден')
    expect(amountToPay({ subtotal: 1100, shippingFee: 0 }, 'en')).toBe('1,100 MKD')
    expect(amountToPay({ subtotal: null, total: null }, 'mk')).toBeNull()
  })

  it('links to the Instagram profile', () => {
    expect(instagramProfile('ana.petrova')).toBe('https://www.instagram.com/ana.petrova/')
    expect(instagramProfile(null)).toBeNull()
  })

  it('reads well without a name and keeps unknown placeholders', () => {
    expect(renderOrderMessage('Здраво {name}! {ref} {other}', { ref: 'SKL-1' })).toBe('Здраво! SKL-1 {other}')
  })
})
