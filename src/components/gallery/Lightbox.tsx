'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'

export type LightboxPhoto = {
  id: string
  src: string
  width: number
  height: number
  alt: string
  thumbSrc: string
  thumbWidth: number
  thumbHeight: number
  caption?: string | null
  credit?: string | null
  isPlaceholder?: boolean | null
  /** Served as is, never copied into the image optimizer's cache (family photos, so a removal is quick). */
  unoptimized?: boolean
}

type Labels = {
  close: string
  previous: string
  next: string
  open: string
  placeholder: string
  pause?: string
  play?: string
  /** "Photo {n} of {total}" */
  slide?: string
}

/** One photo per view, scrolled sideways. `controls` adds arrows and dots (carousel). */
export type Slider = { controls: boolean; autoplay: boolean; interval: number }

const reducedQuery = '(prefers-reduced-motion: reduce)'
function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(reducedQuery)
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    },
    () => window.matchMedia(reducedQuery).matches,
    () => false,
  )
}

/**
 * Accessible lightbox on the native <dialog> element: focus trap, Esc to close and
 * focus return come from the browser. Arrow keys move between photos.
 * Without JS each thumbnail is a plain link to the full image.
 */
export function Lightbox({
  photos,
  labels,
  variant = 'grid',
  listClassName,
  itemStyles,
  itemData,
  itemExtras,
  slider,
}: {
  photos: LightboxPhoto[]
  labels: Labels
  /** grid: plain square thumbs. taped: paper-framed, taped photos (home drift layout). */
  variant?: 'grid' | 'taped'
  listClassName?: string
  itemStyles?: CSSProperties[]
  /** Optional per-item drift speed (home gallery parallax, M4). */
  itemData?: string[]
  /** Shown under each photo (Hall of Fame: name, medal). */
  itemExtras?: ReactNode[]
  /** Kit page: one photo per view, optional arrows / dots and automatic advance. */
  slider?: Slider
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState<number | null>(null)

  const open = useCallback((i: number) => {
    setIndex(i)
    dialogRef.current?.showModal()
  }, [])
  const close = () => dialogRef.current?.close()
  const move = useCallback(
    (d: number) => setIndex((i) => (i === null ? i : (i + d + photos.length) % photos.length)),
    [photos.length],
  )

  useEffect(() => {
    const dlg = dialogRef.current
    if (!dlg) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') move(1)
      if (e.key === 'ArrowLeft') move(-1)
    }
    const onClose = () => setIndex(null)
    dlg.addEventListener('keydown', onKey)
    dlg.addEventListener('close', onClose)
    return () => {
      dlg.removeEventListener('keydown', onKey)
      dlg.removeEventListener('close', onClose)
    }
  }, [move])

  const current = index !== null ? photos[index] : null

  /* ---- slider: which photo is in view, arrows, dots, automatic advance ---- */
  const listRef = useRef<HTMLUListElement>(null)
  const [active, setActive] = useState(0)
  const activeRef = useRef(0)
  const [paused, setPaused] = useState(false) // the visitor pressed pause
  const [holding, setHolding] = useState(false) // pointer over it or keyboard focus inside
  const [inView, setInView] = useState(false)
  const reduced = useReducedMotion()
  const many = photos.length > 1

  const goTo = useCallback(
    (i: number) => {
      const list = listRef.current
      const item = list?.children[i] as HTMLElement | undefined
      const first = list?.children[0] as HTMLElement | undefined
      if (!list || !item || !first) return
      list.scrollTo({ left: item.offsetLeft - first.offsetLeft, behavior: reduced ? 'auto' : 'smooth' })
    },
    [reduced],
  )
  const onScroll = () => {
    const list = listRef.current
    if (!list) return
    const first = (list.children[0] as HTMLElement | undefined)?.offsetLeft ?? 0
    let best = 0
    for (let i = 0; i < list.children.length; i++) {
      const d = Math.abs((list.children[i] as HTMLElement).offsetLeft - first - list.scrollLeft)
      if (d < Math.abs((list.children[best] as HTMLElement).offsetLeft - first - list.scrollLeft)) best = i
    }
    activeRef.current = best
    setActive(best)
  }

  // Only advance while the gallery is on screen.
  useEffect(() => {
    const list = listRef.current
    if (!slider?.autoplay || !list) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.4 })
    io.observe(list)
    return () => io.disconnect()
  }, [slider?.autoplay])

  const autoplaying = Boolean(slider?.autoplay && many && !reduced)
  const running = autoplaying && !paused && !holding && inView && index === null
  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => goTo((activeRef.current + 1) % photos.length), Math.max(2, slider?.interval ?? 4) * 1000)
    return () => window.clearInterval(id)
  }, [running, goTo, photos.length, slider?.interval])

  const arrow = 'bg-paper text-navy border-navy grid h-12 w-12 place-items-center rounded-full border-[3px] text-xl font-black shadow-[3px_3px_0_0_var(--color-navy)] transition-transform hover:-translate-y-0.5'
  const list = (
    <ul
      ref={slider ? listRef : undefined}
      className={listClassName}
      onScroll={slider ? onScroll : undefined}
      onPointerEnter={slider ? () => setHolding(true) : undefined}
      onPointerLeave={slider ? () => setHolding(false) : undefined}
      onFocus={slider ? () => setHolding(true) : undefined}
      onBlur={slider ? () => setHolding(false) : undefined}
      onTouchStart={slider ? () => setHolding(true) : undefined}
      onTouchEnd={slider ? () => window.setTimeout(() => setHolding(false), 4000) : undefined}
      aria-roledescription={slider?.controls ? 'carousel' : undefined}
    >
        {photos.map((p, i) => (
          <li key={p.id} style={itemStyles?.[i]} data-drift={itemData?.[i]}>
            <a
              href={p.src}
              onClick={(e) => {
                e.preventDefault()
                open(i)
              }}
              aria-label={labels.open.replace('{title}', p.alt)}
              className="block"
            >
              {variant === 'taped' ? (
                <span className="tape bg-paper border-navy relative block rounded-md border-[3px] p-2 pb-8 shadow-[5px_5px_0_0_var(--color-navy)]">
                  <Image src={p.thumbSrc} alt={p.alt} width={p.thumbWidth} height={p.thumbHeight} unoptimized={p.unoptimized} sizes="(min-width: 1024px) 18rem, 45vw" className="aspect-square w-full rounded object-cover" />
                </span>
              ) : (
                <span className="border-navy block overflow-hidden rounded-2xl border-[3px] shadow-[5px_5px_0_0_var(--color-navy)]">
                  <Image src={p.thumbSrc} alt={p.alt} width={p.thumbWidth} height={p.thumbHeight} unoptimized={p.unoptimized} sizes="(min-width: 1024px) 25vw, 50vw" className="aspect-square w-full object-cover transition-transform duration-500 hover:scale-105" />
                </span>
              )}
            </a>
            {itemExtras?.[i]}
          </li>
        ))}
    </ul>
  )

  return (
    <>
      {slider && many ? (
        <div className="relative">
          <div className="relative">
            {list}
            {slider.controls ? (
              <>
                <button type="button" onClick={() => goTo((active - 1 + photos.length) % photos.length)} aria-label={labels.previous} className={`${arrow} absolute top-[calc(50%-0.75rem)] left-3 -translate-y-1/2`}>
                  <span aria-hidden="true">←</span>
                </button>
                <button type="button" onClick={() => goTo((active + 1) % photos.length)} aria-label={labels.next} className={`${arrow} absolute top-[calc(50%-0.75rem)] right-3 -translate-y-1/2`}>
                  <span aria-hidden="true">→</span>
                </button>
              </>
            ) : null}
          </div>
          <div className="mt-2 flex items-center justify-center gap-3">
            {slider.controls ? (
              <ol className="flex items-center gap-2" aria-label={labels.slide?.replace('{n}', String(active + 1)).replace('{total}', String(photos.length))}>
                {photos.map((p, i) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => goTo(i)}
                      aria-label={labels.slide?.replace('{n}', String(i + 1)).replace('{total}', String(photos.length)) ?? String(i + 1)}
                      aria-current={i === active ? 'true' : undefined}
                      className="grid h-8 w-8 place-items-center"
                    >
                      <span className={`border-navy block h-3.5 w-3.5 rounded-full border-[3px] transition-colors ${i === active ? 'bg-orange' : 'bg-transparent'}`} />
                    </button>
                  </li>
                ))}
              </ol>
            ) : null}
            {autoplaying ? (
              <button type="button" onClick={() => setPaused((v) => !v)} className="border-navy min-h-10 rounded-full border-[3px] px-4 text-sm font-bold" aria-pressed={paused}>
                {paused ? `▶ ${labels.play ?? 'Play'}` : `❚❚ ${labels.pause ?? 'Pause'}`}
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        list
      )}

      <dialog
        ref={dialogRef}
        aria-label={current?.alt}
        data-anim="pop"
        className="bg-navy/95 text-paper m-0 h-dvh max-h-none w-screen max-w-none p-0 backdrop:bg-black/70"
        onClick={(e) => {
          if (e.target === e.currentTarget) close()
        }}
      >
        {current ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 p-4 sm:p-10">
            <figure className="flex max-h-full flex-col items-center gap-3">
              <Image
                src={current.src}
                alt={current.alt}
                width={current.width}
                height={current.height}
                sizes="90vw"
                unoptimized={current.unoptimized}
                className="border-paper max-h-[75dvh] w-auto rounded-xl border-[3px] object-contain"
              />
              <figcaption className="text-center">
                {current.caption ? <span className="block font-semibold">{current.caption}</span> : null}
                {current.credit ? <span className="block opacity-80">{current.credit}</span> : null}
                {current.isPlaceholder ? (
                  <span className="bg-yellow text-navy mt-1 inline-block rounded px-2 text-xs font-black tracking-widest">
                    {labels.placeholder}
                  </span>
                ) : null}
              </figcaption>
            </figure>
            <div className="flex gap-3">
              {photos.length > 1 ? (
                <button type="button" onClick={() => move(-1)} className="border-paper min-h-12 rounded-full border-[3px] px-5 font-bold">
                  ← {labels.previous}
                </button>
              ) : null}
              <button type="button" onClick={close} autoFocus className="bg-orange text-navy border-navy min-h-12 rounded-full border-[3px] px-5 font-bold">
                {labels.close}
              </button>
              {photos.length > 1 ? (
                <button type="button" onClick={() => move(1)} className="border-paper min-h-12 rounded-full border-[3px] px-5 font-bold">
                  {labels.next} →
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  )
}
