import { describe, expect, it } from 'vitest'

import { confirmationText, intlPhone, viberChatLink } from '@/lib/confirm'

describe('order confirmation helpers', () => {
  it('turns stored numbers into international ones', () => {
    expect(intlPhone('+38970123456')).toBe('+38970123456')
    expect(intlPhone('070 123 456')).toBe('+38970123456')
    expect(intlPhone('0038970123456')).toBe('+38970123456')
    expect(intlPhone('')).toBeNull()
    expect(viberChatLink('+38970123456')).toBe('viber://chat?number=%2B38970123456')
    expect(viberChatLink(null)).toBeNull()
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

  it('writes a Macedonian message with the order details', () => {
    const t = confirmationText(order)
    expect(t).toContain('Здраво Ана!')
    expect(t).toContain('INV-0012')
    expect(t).toContain('• Мини катапулта × 2')
    expect(t).toMatch(/Вкупно: 1.?200 ден\./)
    expect(t).toContain('Достава на: Скопје, Партизанска 1.')
    expect(t).toContain('Плаќање при достава.')
  })

  it('writes English for English orders and never invents a price', () => {
    const t = confirmationText({ ...order, locale: 'en', total: null, items: [{ titleSnapshot: 'Mini catapult', quantity: 1 }] })
    expect(t).toContain('Hi Ана!')
    expect(t).toContain('• Mini catapult × 1')
    expect(t).toContain('We will confirm the price here.')
    expect(t).not.toMatch(/MKD/)
  })
})
