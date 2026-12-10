import { describe, expect, it } from 'vitest'

import { DEFAULT_ORDER_MESSAGES, intlPhone, renderOrderMessage, stageForStatus, viberChatLink } from '@/lib/confirm'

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
    ref: 'INV-0012',
    customerName: 'Ана Петровска',
    city: 'Скопје',
    address: 'Партизанска 1',
    total: 1200,
    locale: 'mk',
    items: [{ titleSnapshot: 'Мини катапулта', quantity: 2 }],
  }

  it('fills the placeholders', () => {
    const t = renderOrderMessage(DEFAULT_ORDER_MESSAGES.mk.confirmed, order)
    expect(t).toContain('Здраво Ана!')
    expect(t).toContain('INV-0012 е примена')
    expect(t).toContain('• Мини катапулта × 2')
    expect(t).toMatch(/Плаќате 1.?200 ден\. при достава/)
    expect(renderOrderMessage(DEFAULT_ORDER_MESSAGES.mk.shipped, order)).toContain('на пат до Скопје, Партизанска 1.')
  })

  it('states, never asks, and never invents a price', () => {
    for (const locale of ['mk', 'en'] as const)
      for (const text of Object.values(DEFAULT_ORDER_MESSAGES[locale])) expect(text).not.toContain('?')
    const t = renderOrderMessage(DEFAULT_ORDER_MESSAGES.en.confirmed, { ...order, locale: 'en', total: null })
    expect(t).toContain('You pay the agreed amount on delivery.')
    expect(t).not.toMatch(/MKD/)
  })

  it('reads well without a name and keeps unknown placeholders', () => {
    expect(renderOrderMessage('Здраво {name}! {ref} {other}', { ref: 'INV-1' })).toBe('Здраво! INV-1 {other}')
  })
})
