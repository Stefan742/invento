import { describe, expect, it } from 'vitest'

import * as lib from '@/lib/availability'
import { getStockBar, splitDuration, type StockInfo } from '@/lib/availability'

// Every kit here has a price unless the test is about not having one.
const priced = (k: StockInfo): StockInfo => ({ priceMKD: 1000, ...k })
const getAvailability = (k: StockInfo, now?: number) => lib.getAvailability(priced(k), now)
const countdownTarget = (k: StockInfo, now?: number) => lib.countdownTarget(priced(k), now)
const isOrderable = (k: StockInfo, open: boolean) => lib.isOrderable(priced(k), open)

describe('getAvailability', () => {
  it('is coming_soon when flagged, whatever the stock', () => {
    expect(getAvailability({ comingSoon: true, stockTotal: 10, stockRemaining: 5 })).toBe('coming_soon')
    expect(getAvailability({ comingSoon: true, stockTotal: 10, stockRemaining: 0 })).toBe('coming_soon')
  })

  it('is coming_soon without a price, also after the release date', () => {
    expect(lib.getAvailability({})).toBe('coming_soon')
    expect(lib.getAvailability({ priceMKD: null, stockTotal: 5, stockRemaining: 5 })).toBe('coming_soon')
    expect(lib.getAvailability({ priceMKD: null, comingSoon: true, releaseDate: '2020-01-01T00:00:00.000Z' })).toBe('coming_soon')
    expect(lib.getAvailability({ priceMKD: 0 })).toBe('available')
  })

  it('is sold_out when stock is tracked and nothing remains', () => {
    expect(getAvailability({ stockTotal: 20, stockRemaining: 0 })).toBe('sold_out')
    expect(getAvailability({ stockTotal: 20, stockRemaining: -1 })).toBe('sold_out')
    expect(getAvailability({ stockTotal: 20, stockRemaining: null })).toBe('sold_out')
  })

  it('is available when stock remains', () => {
    expect(getAvailability({ stockTotal: 20, stockRemaining: 1 })).toBe('available')
  })

  it('treats kits without stockTotal as available (no stock tracking)', () => {
    expect(getAvailability({})).toBe('available')
    expect(getAvailability({ stockTotal: null, stockRemaining: 0 })).toBe('available')
  })
})

describe('getStockBar', () => {
  it('returns null without stockTotal', () => {
    expect(getStockBar({})).toBeNull()
    expect(getStockBar({ stockTotal: 0 })).toBeNull()
  })

  it('clamps remaining into 0..total', () => {
    expect(getStockBar({ stockTotal: 20, stockRemaining: 14 })).toEqual({ remaining: 14, total: 20, ratio: 0.7 })
    expect(getStockBar({ stockTotal: 20, stockRemaining: 99 })?.remaining).toBe(20)
    expect(getStockBar({ stockTotal: 20, stockRemaining: -3 })?.remaining).toBe(0)
  })
})

describe('isOrderable', () => {
  it('requires orders open and the kit available', () => {
    expect(isOrderable({}, true)).toBe(true)
    expect(isOrderable({}, false)).toBe(false)
    expect(isOrderable({ comingSoon: true }, true)).toBe(false)
    expect(isOrderable({ stockTotal: 5, stockRemaining: 0 }, true)).toBe(false)
  })
})

describe('release date and countdown', () => {
  const at = Date.parse('2026-12-20T09:00:00.000Z')
  const releaseDate = '2026-12-20T09:00:00.000Z'

  it('opens a coming-soon kit by itself at its release date, not a moment earlier', () => {
    expect(getAvailability({ comingSoon: true, releaseDate }, at - 1)).toBe('coming_soon')
    expect(getAvailability({ comingSoon: true, releaseDate }, at)).toBe('available')
    expect(getAvailability({ comingSoon: true, releaseDate, stockTotal: 5, stockRemaining: 0 }, at)).toBe('sold_out')
    expect(getAvailability({ comingSoon: true, releaseDate: null }, at)).toBe('coming_soon')
    expect(getAvailability({ comingSoon: true, releaseDate: 'not a date' }, at)).toBe('coming_soon')
  })

  it('counts down to the release, or to the next batch when sold out', () => {
    expect(countdownTarget({ comingSoon: true, releaseDate }, at - 1000)).toBe(releaseDate)
    expect(countdownTarget({ comingSoon: true, nextDropDate: releaseDate }, at - 1000)).toBeNull()
    const soldOut = { stockTotal: 5, stockRemaining: 0, nextDropDate: releaseDate }
    expect(countdownTarget(soldOut, at - 1000)).toBe(releaseDate)
    expect(countdownTarget(soldOut, at)).toBeNull()
    expect(getAvailability(soldOut, at + 1000)).toBe('sold_out') // a batch still needs its stock
    expect(countdownTarget({ releaseDate }, at - 1000)).toBeNull() // not ticked: an ordinary kit
  })

  it('splits the time left', () => {
    expect(splitDuration(12 * 86400 + 5 * 3600 + 43 * 60 + 10)).toEqual({ days: 12, hours: 5, minutes: 43, seconds: 10 })
    expect(splitDuration(-5)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 })
  })
})
