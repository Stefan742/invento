'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useEffect, useSyncExternalStore } from 'react'

import { splitDuration } from '@/lib/availability'

/** The current second, shared by all countdowns on the page; null while rendering on the server. */
const subscribe = (tick: () => void) => {
  const id = window.setInterval(tick, 1000)
  return () => window.clearInterval(id)
}
const nowSecond = () => Math.floor(Date.now() / 1000)
const onServer = () => null

/**
 * Days, hours, minutes and seconds until `target`. At zero it asks the server for the page again:
 * the server decides whether the kit is open, never the visitor's clock. The exact date stands next
 * to it as text, so the tiles are hidden from screen readers and without JavaScript.
 */
export function Countdown({ target }: { target: string }) {
  const t = useTranslations('countdown')
  const router = useRouter()
  const now = useSyncExternalStore<number | null>(subscribe, nowSecond, onServer)
  const left = now === null ? null : Math.max(0, Math.ceil(Date.parse(target) / 1000) - now)
  const done = left === 0

  useEffect(() => {
    if (!done) return
    let timer = 0
    let tries = 0
    const ask = () => {
      router.refresh()
      tries += 1
      if (tries < 10) timer = window.setTimeout(ask, 6000) // the visitor's clock may run ahead
    }
    // Spread out, so everyone waiting does not ask in the same second.
    timer = window.setTimeout(ask, 500 + Math.random() * 2500)
    return () => window.clearTimeout(timer)
  }, [done, router])

  if (done) {
    return (
      <p role="status" className="display text-yellow py-3 text-center text-3xl">
        {t('now')}
      </p>
    )
  }

  const parts = left === null ? null : splitDuration(left)
  return (
    <div aria-hidden="true" data-countdown className="flex gap-2 noscript:hidden">
      {(['days', 'hours', 'minutes', 'seconds'] as const).map((unit) => (
        // The ticking seconds are left out for people who asked for less motion.
        <div key={unit} className={`min-w-0 flex-1 text-center ${unit === 'seconds' ? 'motion-reduce:hidden' : ''}`}>
          <span className="bg-paper text-navy display block rounded-xl py-1.5 text-[2rem] leading-none tabular-nums">
            {parts ? String(parts[unit]).padStart(2, '0') : '––'}
          </span>
          <span className="text-paper mt-1 block text-xs font-bold">{t(unit, { n: parts?.[unit] ?? 0 })}</span>
        </div>
      ))}
    </div>
  )
}
