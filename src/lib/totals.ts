/**
 * Order totals, kept dependency-free: the cart drawer (on every page) imports this,
 * and must not pull in Zod or libphonenumber.
 */
export type PricedLine = { price: number | null | undefined; quantity: number }

/**
 * Totals with unknown parts: any empty line price makes subtotal and total null (such kits cannot be
 * ordered). An empty delivery price keeps the subtotal; the UI then says "… + delivery".
 */
export function computeTotals(lines: PricedLine[], shippingFee: number | null | undefined) {
  const known = lines.length > 0 && lines.every((l) => typeof l.price === 'number')
  const subtotal = known ? lines.reduce((sum, l) => sum + (l.price as number) * l.quantity, 0) : null
  const fee = typeof shippingFee === 'number' ? shippingFee : null
  const total = subtotal !== null && fee !== null ? subtotal + fee : null
  return { subtotal, shippingFee: fee, total }
}
