'use client'

import { useState } from 'react'

import { buttonClass } from '../ui'

/**
 * One tap for the customer: copies a text (order summary, "tell me when it's out") and opens a Viber chat with the shop, so the
 * owner gets the order in a chat that already exists and only has to reply.
 * (Viber chat links cannot pre-fill text, so the summary goes through the clipboard.)
 */
export function SendOnViber({
  href,
  text,
  label,
  srLabel,
  hint,
  className,
}: {
  href: string
  text: string
  label: string
  /** Extra words for screen readers, e.g. which kit a repeated button is about. */
  srLabel?: string
  hint: string
  className?: string
}) {
  const [sent, setSent] = useState(false)
  return (
    <>
      <a
        href={href}
        onClick={async (e) => {
          e.preventDefault()
          try {
            await navigator.clipboard.writeText(text)
          } catch {
            const ta = document.createElement('textarea')
            ta.value = text
            ta.setAttribute('readonly', '')
            ta.style.position = 'fixed'
            ta.style.opacity = '0'
            document.body.appendChild(ta)
            ta.select()
            document.execCommand('copy')
            ta.remove()
          }
          setSent(true)
          window.location.href = href
        }}
        className={buttonClass('orange', className)}
      >
        {label}
        {srLabel ? <span className="sr-only">{srLabel}</span> : null}
      </a>
      <span role="status" aria-live="polite" className={sent ? 'basis-full text-sm font-semibold' : 'sr-only'}>
        {sent ? hint : ''}
      </span>
    </>
  )
}
