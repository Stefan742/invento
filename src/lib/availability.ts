export type Availability = 'available' | 'sold_out' | 'coming_soon'

export type StockInfo = {
  comingSoon?: boolean | null
  /** Nobody orders without knowing the price: a kit without one counts as coming soon. */
  priceMKD?: number | null
  /** Ordering opens by itself at this moment (only used while comingSoon is ticked). */
  releaseDate?: string | null
  nextDropDate?: string | null
  stockTotal?: number | null
  stockRemaining?: number | null
}

const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)

/**
 * Derived availability (docs/03):
 * - `coming_soon` if comingSoon, until its release date (if one is set) has passed
 * - `coming_soon` as long as there is no price
 * - `sold_out` if stockTotal is set and stockRemaining <= 0 (missing remaining counts as 0)
 * - otherwise `available` (kits without stockTotal are available with no stock bar)
 */
export function getAvailability(kit: StockInfo, now: number = Date.now()): Availability {
  if (kit.comingSoon && !(kit.releaseDate && Date.parse(kit.releaseDate) <= now)) return 'coming_soon'
  if (!isNum(kit.priceMKD)) return 'coming_soon'
  if (isNum(kit.stockTotal)) {
    const remaining = isNum(kit.stockRemaining) ? kit.stockRemaining : 0
    if (remaining <= 0) return 'sold_out'
  }
  return 'available'
}

/**
 * The future moment a card counts down to, or null: the release of a coming-soon kit, or the next
 * batch of a sold-out one (only a release opens ordering by itself; a batch needs its new stock).
 */
export function countdownTarget(kit: StockInfo, now: number = Date.now()): string | null {
  const state = getAvailability(kit, now)
  const iso = state === 'coming_soon' ? kit.releaseDate : state === 'sold_out' ? kit.nextDropDate : null
  return iso && Date.parse(iso) > now ? iso : null
}

/** Stock bar data, or null when the kit does not track stock. */
export function getStockBar(kit: StockInfo): { remaining: number; total: number; ratio: number } | null {
  if (!isNum(kit.stockTotal) || kit.stockTotal <= 0) return null
  const remaining = Math.max(0, Math.min(kit.stockTotal, isNum(kit.stockRemaining) ? kit.stockRemaining : 0))
  return { remaining, total: kit.stockTotal, ratio: remaining / kit.stockTotal }
}

export const isOrderable = (kit: StockInfo, ordersOpen: boolean) =>
  ordersOpen && getAvailability(kit) === 'available'

/** Seconds as whole days, hours, minutes and seconds. */
export function splitDuration(seconds: number) {
  const s = Math.max(0, Math.floor(seconds))
  return { days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 }
}
