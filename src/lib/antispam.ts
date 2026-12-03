import 'server-only'

import { createHmac, timingSafeEqual } from 'crypto'

/**
 * Signed form token: proves the form was rendered by us, and lets the server enforce a
 * minimum time-to-submit (bots submit instantly) without trusting the client clock.
 */
const MIN_MS = 3_000
const MAX_MS = 6 * 60 * 60 * 1000

function sign(ts: string) {
  return createHmac('sha256', process.env.PAYLOAD_SECRET || 'dev').update(`order-form:${ts}`).digest('base64url')
}

export function issueFormToken(now = Date.now()): string {
  const ts = String(now)
  return `${ts}.${sign(ts)}`
}

export type TokenCheck = 'ok' | 'invalid' | 'too_fast' | 'expired'

export function checkFormToken(token: string, now = Date.now(), minMs = MIN_MS): TokenCheck {
  const [ts, sig] = token.split('.')
  if (!ts || !sig || !/^\d+$/.test(ts)) return 'invalid'
  const expected = Buffer.from(sign(ts))
  const given = Buffer.from(sig)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return 'invalid'
  const age = now - Number(ts)
  if (age < minMs) return 'too_fast'
  if (age > MAX_MS) return 'expired'
  return 'ok'
}

/**
 * Fixed-window per-key rate limiter (in memory, per server instance).
 * Enough for a single small server; see DECISIONS.md for the multi-instance note.
 */
const buckets = new Map<string, { count: number; resetAt: number }>()

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const b = buckets.get(key)
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k)
    }
    return true
  }
  b.count += 1
  return b.count <= limit
}

/**
 * Single-use form tokens: a token that has created an order (or sent a message) cannot be
 * replayed. Marked only after success, so a visitor can fix a validation error and resend.
 * In memory per server instance, like the rate limiter; entries expire with the token.
 */
const usedTokens = new Map<string, number>()

export function isTokenUsed(token: string, now = Date.now()): boolean {
  const until = usedTokens.get(token)
  return until !== undefined && until > now
}

export function markTokenUsed(token: string, now = Date.now()): void {
  usedTokens.set(token, now + MAX_MS)
  if (usedTokens.size > 5000) {
    for (const [k, until] of usedTokens) if (until <= now) usedTokens.delete(k)
  }
}

type Env = Record<string, string | undefined>

/**
 * The visitor's IP, read only from what the hosting proxy itself adds. A visitor can put any
 * value in X-Forwarded-For; proxies APPEND the real address, so the trustworthy entry is
 * counted from the right.
 *
 * - `CLIENT_IP_HEADER`: a header the host sets and overwrites, e.g. `cf-connecting-ip`
 *   (Cloudflare), `do-connecting-ip` (DigitalOcean), `x-vercel-forwarded-for` (Vercel).
 * - otherwise X-Forwarded-For, `TRUSTED_PROXY_HOPS` entries from the right (default 1: one
 *   proxy in front of the app, e.g. Railway).
 */
export function clientIp(headers: Headers, env: Env = process.env): string {
  const pick = (v: string) => v.trim().slice(0, 64) || 'unknown'
  const custom = env.CLIENT_IP_HEADER?.trim().toLowerCase()
  if (custom) {
    const v = headers.get(custom)
    if (v) return pick(v.split(',')[0])
  }
  const xff = headers.get('x-forwarded-for')
  if (xff) {
    const hops = xff.split(',').map((s) => s.trim()).filter(Boolean)
    const n = Math.max(1, Number(env.TRUSTED_PROXY_HOPS) || 1)
    if (hops.length) return pick(hops[Math.max(0, hops.length - n)])
  }
  return pick(headers.get('x-real-ip') || 'unknown')
}

/** Optional Cloudflare Turnstile verification; skipped when no secret is configured. */
export async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) return true
  if (!token) return false
  try {
    const body = new URLSearchParams({ secret, response: token, remoteip: ip })
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body })
    const data = (await res.json()) as { success?: boolean }
    return data.success === true
  } catch {
    return false
  }
}
