'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'

import { AGE_MAX, AGE_MIN } from '@/lib/hall'

const input =
  'border-navy bg-white text-navy w-full rounded-xl border-[3px] px-4 py-3 text-base outline-none focus-visible:shadow-[0_0_0_4px_var(--color-orange)]'
const button =
  'bg-orange text-navy border-navy inline-flex min-h-12 items-center justify-center rounded-full border-[3px] px-8 font-bold shadow-[4px_4px_0_0_var(--color-navy)] disabled:opacity-60'

const MAX_BYTES = 8 * 1024 * 1024

/**
 * Shrinks a phone photo before sending: faster on mobile data, and the hidden GPS position never
 * leaves the phone. If the browser cannot do it, the original goes and the server does the same.
 */
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * k)
    canvas.height = Math.round(bmp.height * k)
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    bmp.close()
    return (await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.88))) ?? file
  } catch {
    return file
  }
}

type Errors = Record<string, string>

/** "Send your build": filled in by a parent. The entry waits for the owner's approval. */
export function BuildForm({ formToken, kits }: { formToken: string; kits: { id: number; title: string }[] }) {
  const t = useTranslations('hall.form')
  const te = useTranslations('order.errors')
  const locale = useLocale()
  const uid = useId()
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null)
  const [method, setMethod] = useState<'viber' | 'email'>('viber')
  const doneRef = useRef<HTMLHeadingElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    const url = photo?.url
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [photo])
  useEffect(() => {
    if (state === 'sent') doneRef.current?.focus()
  }, [state])

  const message = (code: string) =>
    t.has(`errors.${code}` as never) ? t(`errors.${code}` as never) : te.has(code as never) ? te(code as never) : te('server')
  const focusField = (name: string) => formRef.current?.querySelector<HTMLElement>(`[name="${name}"]`)?.focus()

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    data.delete('photo')
    setError(null)
    setErrors({})
    if (!photo) {
      setErrors({ photo: 'photo' })
      focusField('photo')
      return
    }
    setState('sending')
    try {
      const blob = await shrink(photo.file)
      if (blob.size > MAX_BYTES) {
        setErrors({ photo: 'photo_size' })
        setState('idle')
        return
      }
      data.set('photo', blob, 'photo')
      data.set('formToken', formToken)
      data.set('locale', locale)
      const res = await fetch('/api/hall-entry', { method: 'POST', body: data })
      if (res.ok) {
        setState('sent')
        return
      }
      const body = (await res.json().catch(() => ({ code: 'server' }))) as { code: string; fields?: Errors }
      if (body.code === 'validation' && body.fields) {
        setErrors(body.fields)
        focusField(Object.keys(body.fields)[0])
      } else if (body.code === 'photo_size') setErrors({ photo: 'photo_size' })
      else setError(message(body.code))
    } catch {
      setError(te('network'))
    }
    setState('idle')
  }

  if (state === 'sent') {
    return (
      <div className="bg-paper border-navy max-w-2xl rounded-2xl border-[3px] p-6 shadow-[6px_6px_0_0_var(--color-navy)] sm:p-8">
        <h3 ref={doneRef} tabIndex={-1} className="display text-4xl outline-none">
          {t('sentTitle')}
        </h3>
        <p className="mt-3 text-lg font-medium">{t('sent')}</p>
        {/* A form token works once, so a second build needs a fresh page. */}
        <button type="button" onClick={() => window.location.reload()} className={`${button} mt-6`}>
          {t('another')}
        </button>
      </div>
    )
  }

  const errorId = (name: string) => `${uid}-${name}-err`
  const invalid = (name: string, hint?: string) => ({
    'aria-invalid': errors[name] ? (true as const) : undefined,
    'aria-describedby': [hint, errors[name] ? errorId(name) : null].filter(Boolean).join(' ') || undefined,
  })
  const fieldError = (name: string) =>
    errors[name] ? (
      <p id={errorId(name)} className="mt-1 text-sm font-bold text-[#B3261E]">
        {message(errors[name])}
      </p>
    ) : null
  const label = (id: string, text: string) => (
    <label htmlFor={`${uid}-${id}`} className="mb-1.5 block font-bold">
      {text}
    </label>
  )
  const radio = (name: string, value: string, text: string, rest: object) => (
    <label
      key={value}
      className="border-navy has-checked:bg-yellow flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border-[3px] bg-white px-4 font-semibold has-focus-visible:shadow-[0_0_0_4px_var(--color-orange)]"
    >
      <input type="radio" name={name} value={value} className="accent-navy h-5 w-5" {...rest} />
      {text}
    </label>
  )
  const check = (name: string, text: string, required = false) => (
    <div>
      <label className="flex cursor-pointer items-start gap-3 font-medium">
        <input type="checkbox" name={name} required={required} className="accent-navy mt-0.5 h-6 w-6 shrink-0" {...invalid(name)} />
        <span>{text}</span>
      </label>
      {fieldError(name)}
    </div>
  )

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className="bg-paper border-navy relative max-w-2xl space-y-6 rounded-2xl border-[3px] p-5 shadow-[6px_6px_0_0_var(--color-navy)] sm:p-8"
    >
      <div>
        {label('photo', t('photo'))}
        <p id={`${uid}-photo-hint`} className="mb-2 text-sm">
          {t('photoHint')}
        </p>
        <div className="flex flex-wrap items-center gap-4">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- local preview, not a site image
            <img src={photo.url} alt="" className="border-navy h-28 w-28 rounded-xl border-[3px] object-cover" />
          ) : null}
          <div className="relative">
            <input
              id={`${uid}-photo`}
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (!file) return
                setPhoto({ file, url: URL.createObjectURL(file) })
                setErrors((x) => ({ ...x, photo: '' }))
              }}
              {...invalid('photo', `${uid}-photo-hint`)}
            />
            <span
              aria-hidden="true"
              className="bg-yellow border-navy inline-flex min-h-12 items-center rounded-full border-[3px] px-6 font-bold peer-focus-visible:shadow-[0_0_0_4px_var(--color-orange)]"
            >
              {photo ? t('change') : t('choose')}
            </span>
          </div>
        </div>
        {fieldError('photo')}
      </div>

      <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
        <div>
          {label('childName', t('childName'))}
          <input
            id={`${uid}-childName`}
            name="childName"
            type="text"
            required
            maxLength={30}
            autoComplete="off"
            className={input}
            {...invalid('childName', `${uid}-name-hint`)}
          />
          <p id={`${uid}-name-hint`} className="mt-1 text-sm">
            {t('childNameHint')}
          </p>
          {fieldError('childName')}
        </div>
        <div>
          {label('age', t('age'))}
          <input id={`${uid}-age`} name="age" type="number" inputMode="numeric" required min={AGE_MIN} max={AGE_MAX} className={input} {...invalid('age')} />
          {fieldError('age')}
        </div>
      </div>

      {/* Macedonian has two forms; the English diploma says "Little Engineer" for everyone. */}
      {locale === 'mk' ? (
        <fieldset>
          <legend className="mb-1.5 font-bold">{t('diplomaTitle')}</legend>
          <div className="flex flex-wrap gap-3">
            {radio('diplomaTitle', 'mal', t('mal'), { required: true })}
            {radio('diplomaTitle', 'mala', t('mala'), { required: true })}
          </div>
        </fieldset>
      ) : null}

      <div className="grid items-end gap-5 sm:grid-cols-2">
        <div>
          {label('kit', t('kit'))}
          <select id={`${uid}-kit`} name="kit" className={input} defaultValue="">
            <option value="">{t('kitNone')}</option>
            {kits.map((k) => (
              <option key={k.id} value={k.id}>
                {k.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          {label('buildTitle', t('buildTitle'))}
          <input id={`${uid}-buildTitle`} name="buildTitle" type="text" maxLength={60} autoComplete="off" className={input} />
        </div>
      </div>

      <div>
        <fieldset>
          <legend className="mb-1.5 font-bold">{t('contactMethod')}</legend>
          <div className="flex flex-wrap gap-3">
            {(['viber', 'email'] as const).map((m) => radio('contactMethod', m, t(m), { checked: method === m, onChange: () => setMethod(m) }))}
          </div>
        </fieldset>
        <div className="mt-4">
          {label('contact', method === 'viber' ? t('phone') : t('emailLabel'))}
          <input
            key={method}
            id={`${uid}-contact`}
            name="contact"
            type={method === 'viber' ? 'tel' : 'email'}
            autoComplete={method === 'viber' ? 'tel' : 'email'}
            required
            maxLength={160}
            className={input}
            {...invalid('contact')}
          />
          {fieldError('contact')}
        </div>
      </div>

      <div className="space-y-4">
        {check('consent', t('consent'), true)}
        {check('consentSocial', t('consentSocial'))}
      </div>

      <div aria-hidden="true" className="absolute left-[-10000px] h-px w-px overflow-hidden">
        <label htmlFor={`${uid}-website`}>website</label>
        <input id={`${uid}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {error ? (
        <p className="bg-navy text-paper rounded-xl p-4 font-bold" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={state === 'sending'} className={button}>
        {state === 'sending' ? t('sending') : t('submit')}
      </button>
      <p className="text-sm">{t('privacy')}</p>
    </form>
  )
}
