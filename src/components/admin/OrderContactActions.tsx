'use client'

import { useForm, useFormFields } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

import {
  instagramProfile,
  MESSAGE_STAGES,
  orderLocale,
  orderPath,
  renderOrderMessage,
  STAGE_LABELS,
  stageForStatus,
  viberChatLink,
  type MessageOrder,
  type MessageStage,
} from '@/lib/confirm'

import { copyText } from './copy-text'

type Templates = Partial<Record<MessageStage, string | null>>

/**
 * Shown at the top of an order. Picks the message that fits the order's status (Site settings →
 * Order messages, in the customer's language), shows it, and the send button copies it and opens the
 * chat the customer chose (Viber, or their Instagram profile): paste and send.
 */
export function OrderContactActions() {
  const phone = useFormFields(([fields]) => fields.phone?.value as string | undefined)
  const status = useFormFields(([fields]) => fields.status?.value as string | undefined)
  const locale = useFormFields(([fields]) => orderLocale({ locale: fields.locale?.value as string | undefined }))
  const channel = useFormFields(([fields]) => fields.preferredContact?.value as string | undefined)
  const username = useFormFields(([fields]) => fields.instagram?.value as string | undefined)
  // Read so the message below follows a delivery price while it is being typed.
  const fee = useFormFields(([fields]) => fields.shippingFee?.value as number | null | undefined)
  const { getData } = useForm()
  const [templates, setTemplates] = useState<Templates | null>(null)
  const [failed, setFailed] = useState(false)
  const [picked, setPicked] = useState<MessageStage | null>(null)
  const [note, setNote] = useState('')

  useEffect(() => {
    let live = true
    fetch(`/api/globals/site-settings?locale=${locale}&fallback-locale=none&depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((s) => live && setTemplates((s?.orderMessages ?? {}) as Templates))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [locale])

  const viber = viberChatLink(phone)
  const instagram = instagramProfile(username)
  if (!viber && !instagram) return null
  const onInstagram = channel === 'instagram' && Boolean(instagram)
  const stage = picked ?? stageForStatus(status)
  const template = stage && templates ? templates[stage]?.trim() : ''
  const order = getData() as MessageOrder & { publicToken?: string | null }
  // `template` is only there once the browser has loaded it, so `window` is never touched on the server.
  const message = template
    ? renderOrderMessage(template, {
        ...order,
        shippingFee: fee,
        link: order.publicToken ? window.location.origin + orderPath(locale, order.publicToken) : null,
      })
    : ''
  const flash = (text: string) => {
    setNote(text)
    window.setTimeout(() => setNote(''), 6000)
  }

  return (
    <div style={{ margin: '0 0 1.5rem', padding: '1rem', border: '1px solid var(--theme-elevation-150)', borderRadius: 8 }}>
      <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
        <strong>Message / Порака:</strong>
        <select
          value={stage ?? ''}
          onChange={(e) => setPicked((e.target.value || null) as MessageStage | null)}
          style={{ padding: '0.35rem 0.5rem', borderRadius: 4 }}
        >
          <option value="">—</option>
          {MESSAGE_STAGES.map((s) => (
            <option key={s} value={s}>
              {STAGE_LABELS[s]}
            </option>
          ))}
        </select>
        <span style={{ fontSize: 13, opacity: 0.75 }}>
          {locale === 'en' ? 'Customer ordered in English' : 'Купувачот нарача на македонски'}
        </span>
      </label>

      {failed ? (
        <p style={{ margin: '0 0 0.75rem' }}>Could not load the messages. Reload the page. / Пораките не се вчитаа.</p>
      ) : stage && templates && !template ? (
        <p style={{ margin: '0 0 0.75rem' }}>
          No message for this stage yet: add one in Site settings → Orders → Order messages. / Нема порака за оваа фаза.
        </p>
      ) : message ? (
        <textarea
          readOnly
          value={message}
          rows={Math.min(8, message.split('\n').length + 1)}
          style={{ width: '100%', marginBottom: '0.75rem', padding: '0.5rem', borderRadius: 4, fontFamily: 'inherit', resize: 'vertical' }}
        />
      ) : null}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        {onInstagram ? (
          <button
            type="button"
            className="btn btn--style-primary btn--size-medium"
            style={{ margin: 0 }}
            disabled={!message}
            onClick={async () => {
              await copyText(message)
              flash(`Message copied. On @${username}'s profile press Message, paste it and send. / Пораката е копирана: на профилот притиснете Message, залепете и испратете.`)
              window.open(instagram!, '_blank', 'noopener')
            }}
          >
            Send on Instagram / Испрати на Instagram
          </button>
        ) : null}
        {viber ? (
          <button
            type="button"
            className={`btn btn--style-${onInstagram ? 'secondary' : 'primary'} btn--size-medium`}
            style={{ margin: 0 }}
            disabled={!message}
            onClick={async () => {
              await copyText(message)
              flash('Message copied. In the Viber chat that opened, paste it and send. / Пораката е копирана: залепете ја во Viber и испратете.')
              window.location.href = viber
            }}
          >
            Send on Viber / Испрати на Viber
          </button>
        ) : null}
        <button
          type="button"
          className="btn btn--style-secondary btn--size-medium"
          style={{ margin: 0 }}
          disabled={!message}
          onClick={async () => {
            await copyText(message)
            flash('Message copied. / Пораката е копирана.')
          }}
        >
          Copy / Копирај
        </button>
      </div>
      {stage === 'confirmed' && typeof fee !== 'number' ? (
        <p style={{ margin: '0.75rem 0 0' }}>
          No delivery price on this order, so the message says “+ delivery”. Type it below in “Delivery price”. / Нема цена за достава: внесете ја подолу во „Достава“.
        </p>
      ) : null}
      <p role="status" aria-live="polite" style={{ margin: '0.75rem 0 0', fontSize: 13, opacity: 0.85 }}>
        {note ||
          'The message follows the order status. Set it to Accepted, save, then send. Edit the wording in Site settings → Orders. / Пораката ја следи состојбата на нарачката.'}
      </p>
    </div>
  )
}
