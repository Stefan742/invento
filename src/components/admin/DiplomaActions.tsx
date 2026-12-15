'use client'

import { useDocumentInfo, useForm, useFormModified } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

import { orderLocale, viberChatLink } from '@/lib/confirm'
import { diplomaPath, renderDiplomaMessage } from '@/lib/hall'
import type { BuildEntry } from '@/payload-types'

import { copyText } from './copy-text'

const btn = (kind: 'primary' | 'secondary') => `btn btn--style-${kind} btn--size-medium`

/**
 * Top of a kid's build: shows the message with the private diploma link and sends it. "Send
 * diploma on Viber" copies the message and opens a chat with the parent: paste and send.
 */
export function DiplomaActions() {
  const { id } = useDocumentInfo()
  const { getData } = useForm()
  const modified = useFormModified()
  const [template, setTemplate] = useState<string | null>(null)
  const [note, setNote] = useState('')

  // getData() returns the saved values once the form has no unsaved changes.
  const entry = getData() as Partial<BuildEntry>
  const locale = orderLocale({ locale: entry.locale })

  useEffect(() => {
    let live = true
    fetch(`/api/globals/site-settings?locale=${locale}&fallback-locale=none&depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => live && setTemplate((s?.diplomaMessage as string) ?? ''))
      .catch(() => live && setTemplate(''))
    return () => {
      live = false
    }
  }, [locale])

  if (!id) return null
  const ready = !modified && entry.status === 'approved' && Boolean(entry.diplomaToken)
  // template is null until the browser has loaded it, so `window` is never touched on the server
  const link = ready && template !== null ? `${window.location.origin}${diplomaPath(locale, entry.diplomaToken!)}` : ''
  const message =
    ready && template !== null ? renderDiplomaMessage(template, { name: entry.childName ?? '', medal: entry.medal, link, locale }) : ''
  const viber = entry.contactMethod === 'viber' ? viberChatLink(entry.contact) : null
  const mail =
    entry.contactMethod === 'email' && message
      ? `mailto:${entry.contact}?subject=${encodeURIComponent(locale === 'mk' ? 'Диплома од SKLOPI' : 'Diploma from SKLOPI')}&body=${encodeURIComponent(message)}`
      : null
  const flash = (text: string) => {
    setNote(text)
    window.setTimeout(() => setNote(''), 8000)
  }

  return (
    <div style={{ margin: '0 0 1.5rem', padding: '1rem', border: '1px solid var(--theme-elevation-150)', borderRadius: 8 }}>
      <strong>Diploma / Диплома</strong>
      {!ready ? (
        <p style={{ margin: '0.5rem 0 0' }}>
          {modified
            ? 'Save your changes first, then send the diploma. / Прво зачувајте, па пратете ја дипломата.'
            : 'Set the status to Approved and save. Then the diploma is ready to send. / Одберете „Одобрена“ и зачувајте.'}
        </p>
      ) : (
        <>
          <textarea
            readOnly
            aria-label="Message / Порака"
            value={message}
            rows={5}
            style={{ width: '100%', margin: '0.75rem 0', padding: '0.5rem', borderRadius: 4, fontFamily: 'inherit', resize: 'vertical' }}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
            {viber ? (
              <button
                type="button"
                className={btn('primary')}
                style={{ margin: 0 }}
                disabled={!message}
                onClick={async () => {
                  await copyText(message)
                  flash('Message copied. Paste it in the Viber chat that opened and send, then tick “Diploma sent”. / Пораката е копирана: залепете ја во Viber и испратете.')
                  window.location.href = viber
                }}
              >
                Send diploma on Viber / Испрати на Viber
              </button>
            ) : null}
            {mail ? (
              <a className={btn('primary')} style={{ margin: 0 }} href={mail}>
                Send by email / Испрати по е-пошта
              </a>
            ) : null}
            <button
              type="button"
              className={btn('secondary')}
              style={{ margin: 0 }}
              disabled={!message}
              onClick={async () => {
                await copyText(message)
                flash('Message copied. / Пораката е копирана.')
              }}
            >
              Copy / Копирај
            </button>
            <a className={btn('secondary')} style={{ margin: 0 }} href={`/api/diploma/${entry.diplomaToken}`} target="_blank" rel="noreferrer">
              See the diploma / Види ја
            </a>
          </div>
        </>
      )}
      <p role="status" aria-live="polite" style={{ margin: '0.75rem 0 0', fontSize: 13, opacity: 0.85, minHeight: '1.2em' }}>
        {note || 'Edit the message in Site settings → Hall of Fame. / Текстот се менува во Site settings → Hall of Fame.'}
      </p>
    </div>
  )
}
