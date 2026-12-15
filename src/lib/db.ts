import { sql } from '@payloadcms/db-postgres'
import type { Payload, PayloadRequest } from 'payload'

type Executor = { execute: (q: ReturnType<typeof sql>) => Promise<{ rows: Record<string, unknown>[] }> }

/** The Drizzle handle for the request's open transaction (same lookup Payload's adapter uses). */
export async function txFor(payload: Payload, req: Partial<PayloadRequest>): Promise<Executor> {
  const adapter = payload.db as unknown as { drizzle: Executor; sessions?: Record<string, { db: Executor }> }
  const id = req.transactionID ? await req.transactionID : undefined
  return (id && adapter.sessions?.[String(id)]?.db) || adapter.drizzle
}

/**
 * Lock a kit row until the transaction ends, so two simultaneous orders (or an order and a
 * cancellation) cannot read the same stock value. Returns false if the kit does not exist.
 */
export async function lockKit(payload: Payload, req: Partial<PayloadRequest>, kitId: number): Promise<boolean> {
  const tx = await txFor(payload, req)
  const res = await tx.execute(sql`select id from kits where id = ${kitId} for update`)
  return res.rows.length > 0
}

/**
 * Next order number from a PostgreSQL sequence: atomic and never reused (gaps are fine).
 * The sequence is created by migration in production. In development Payload's schema push
 * can drop it (it is not part of Payload's schema), and a recreated sequence would restart at 1.
 * So every call makes sure it exists and has caught up with the highest number already used;
 * the unique index on `ref` remains the final guard.
 */
export async function nextOrderNumber(payload: Payload, req: Partial<PayloadRequest>): Promise<number> {
  const tx = await txFor(payload, req)
  await tx.execute(sql`create sequence if not exists order_ref_seq start 1`)
  await tx.execute(sql`
    select setval(
      'order_ref_seq',
      greatest(
        (select last_value from order_ref_seq),
        (select coalesce(max(nullif(regexp_replace(ref, '[^0-9]', '', 'g'), '')::bigint), 0) from orders),
        1
      )
    )`)
  const res = await tx.execute(sql`select nextval('order_ref_seq') as n`)
  return Number(res.rows[0].n)
}

/**
 * Saves a kit's stock. Payload checks the whole kit in the language of the request, so a kit named
 * in only one language could not be ordered (or an order cancelled) in the other. This saves it in
 * a language that has a name, and puts the request's language back.
 */
export async function saveStock(payload: Payload, req: PayloadRequest, kitId: number, stockRemaining: number) {
  const before = req.locale
  try {
    const kit = await payload.findByID({ collection: 'kits', id: kitId, locale: 'all', depth: 0, draft: false, req })
    const title = kit.title as unknown as Partial<Record<'mk' | 'en', string>> | null
    await payload.update({ collection: 'kits', id: kitId, data: { stockRemaining }, locale: title?.mk || !title?.en ? 'mk' : 'en', req })
  } finally {
    req.locale = before
  }
}
