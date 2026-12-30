'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

import { buttonClass } from '../ui'

const FILE = 'sklopi-diploma.png'

/**
 * The picture a parent can share. On phones the button opens the phone's own share menu (Instagram,
 * Viber…); where a browser cannot share pictures it downloads it. Nothing is posted by the site.
 */
export function ShareDiploma({ src }: { src: string }) {
  const t = useTranslations('diploma.share')
  // Fetched ahead of the tap: phones only open the share menu right after a tap, not after a download.
  const [file, setFile] = useState<File | null>(null)
  const canShare = Boolean(file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] }))

  useEffect(() => {
    let live = true
    fetch(src)
      .then((r) => (r.ok ? r.blob() : null))
      .then((b) => {
        if (live && b) setFile(new File([b], FILE, { type: 'image/png' }))
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [src])

  return (
    <section
      aria-labelledby="share-title"
      className="bg-paper border-navy mt-10 flex w-full max-w-md items-center gap-5 rounded-3xl border-[3px] p-4 text-left shadow-[5px_5px_0_0_var(--color-navy)] sm:p-5"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- private picture: must not enter the image optimizer's cache */}
      <img src={src} alt={t('alt')} width={1080} height={1920} className="border-navy h-auto w-28 shrink-0 rounded-xl border-[3px] sm:w-32" />
      <div className="min-w-0">
        <h2 id="share-title" className="text-lg leading-snug font-bold">
          {t('title')}
        </h2>
        <a
          href={src}
          download={FILE}
          className={buttonClass('yellow', 'mt-4')}
          onClick={(e) => {
            if (!canShare || !file) return // a plain download link
            e.preventDefault()
            navigator.share({ files: [file] }).catch((err: Error) => {
              // Closing the menu is not a problem; anything else falls back to the download.
              if (err.name !== 'AbortError') window.location.assign(src)
            })
          }}
        >
          {canShare ? t('button') : t('save')}
        </a>
      </div>
    </section>
  )
}
