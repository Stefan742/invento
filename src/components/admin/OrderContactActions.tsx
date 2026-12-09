'use client'

import { useForm, useFormFields } from '@payloadcms/ui'
import { useState } from 'react'

import { confirmationText, intlPhone, viberChatLink, type ConfirmableOrder } from '@/lib/confirm'

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  }
}

/**
 * Shown at the top of an order: confirm it with the customer in two clicks, without typing their
 * number. "Confirm on Viber" copies a ready message in the customer's language and opens a Viber
 * chat with them; paste and send.
 */
export function OrderContactActions() {
  const phone = useFormFields(([fields]) => fields.phone?.value as string | undefined)
  const { getData } = useForm()
  const [done, setDone] = useState<'' | 'viber' | 'copy'>('')
  const viber = viberChatLink(phone)
  const intl = intlPhone(phone)
  if (!intl) return null

  const message = () => confirmationText(getData() as ConfirmableOrder)
  const flash = (what: 'viber' | 'copy') => {
    setDone(what)
    window.setTimeout(() => setDone(''), 6000)
  }

  return (
    <div style={{ margin: '0 0 1.5rem', padding: '1rem', border: '1px solid var(--theme-elevation-150)', borderRadius: 8 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        {viber ? (
          <button
            type="button"
            className="btn btn--style-primary btn--size-medium"
            style={{ margin: 0 }}
            onClick={async () => {
              await copy(message())
              flash('viber')
              window.location.href = viber
            }}
          >
            Confirm on Viber / Потврди на Viber
          </button>
        ) : null}
        <button
          type="button"
          className="btn btn--style-secondary btn--size-medium"
          style={{ margin: 0 }}
          onClick={async () => {
            await copy(message())
            flash('copy')
          }}
        >
          Copy message / Копирај порака
        </button>
        <a className="btn btn--style-secondary btn--size-medium" style={{ margin: 0 }} href={`tel:${intl}`}>
          Call / Повикај
        </a>
      </div>
      <p role="status" aria-live="polite" style={{ margin: '0.75rem 0 0', fontSize: 13, opacity: 0.85 }}>
        {done === 'viber'
          ? 'Message copied. In the Viber chat that opened, paste it and send. / Пораката е копирана: залепете ја во Viber и испратете.'
          : done === 'copy'
            ? 'Message copied. / Пораката е копирана.'
            : 'Opens a Viber chat with the customer and copies a confirmation message in their language. / Отвора Viber разговор со купувачот и копира порака за потврда.'}
      </p>
    </div>
  )
}
