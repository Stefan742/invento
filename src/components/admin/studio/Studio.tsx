'use client'

import { createElement, type ComponentType, useCallback, useEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

import { Bolt, Box, Bulb, Catapult, Gear, Marble, Nut, Peg, Rocket, Spring, Wrench } from '@/components/illustrations/shapes'

import { canMakeVideo, downloadMp4, downloadPngs, downloadSheet, loadFonts, measure, svgDoc } from './render'
import { DEFAULT_BIO, GROUP_LABELS, HASHTAGS, HIGHLIGHT_NAMES, TEMPLATES, type Build, type Ctx, type Kit, type Template } from './templates'

export type StudioKit = Omit<Kit, 'photo'> & { photoUrl: string | null }
export type StudioBuild = Omit<Build, 'photo'> & { photoUrl: string | null }

type Saved = {
  values?: Record<string, Record<string, string>>
  captions?: Record<string, string>
  bio?: string
}

/* ---------- site illustrations as SVG strings (rendered once, in the browser) ------------------ */

function markupOf<P extends object>(Cmp: ComponentType<P>, props: P): string {
  const div = document.createElement('div')
  const root = createRoot(div)
  flushSync(() => root.render(createElement(Cmp, props)))
  const html = div.innerHTML
  root.unmount()
  return html
    .replaceAll('var(--ink, #0D1B2A)', '#0D1B2A')
    .replace(/ (class|aria-hidden|focusable|style)="[^"]*"/g, '')
    .replace(/ data-[a-z-]+(="[^"]*")?/g, '')
}

function buildIllustrations(): Record<string, string> {
  const out: Record<string, string> = {
    'box-open': markupOf(Box, { open: true }),
    'box-closed': markupOf(Box, { open: false }),
    gear: markupOf(Gear, {}),
    bulb: markupOf(Bulb, {}),
    rocket: markupOf(Rocket, {}),
    catapult: markupOf(Catapult, {}),
    marble: markupOf(Marble, {}),
    wrench: markupOf(Wrench, {}),
    bolt: markupOf(Bolt, {}),
    nut: markupOf(Nut, {}),
    spring: markupOf(Spring, {}),
    peg: markupOf(Peg, {}),
  }
  for (let i = 0; i <= 20; i++) out[`box-${i}`] = markupOf(Box, { progress: i / 20 })
  return out
}

/* ---------- small UI pieces --------------------------------------------------------------------- */

const box: React.CSSProperties = { border: '1px solid var(--theme-elevation-150)', borderRadius: 8, padding: '1rem', background: 'var(--theme-elevation-0)' }
const input: React.CSSProperties = { width: '100%', padding: '0.5rem 0.6rem', borderRadius: 4, border: '1px solid var(--theme-elevation-250)', background: 'var(--theme-input-bg, var(--theme-elevation-0))', color: 'inherit', font: 'inherit' }
const btn = (): React.CSSProperties => ({ margin: 0 })

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  }
}

/** Loads a picture into the page as a data URL, because an SVG drawn as an image cannot fetch one. */
async function withPhoto<T extends { photoUrl: string | null }>(item: T): Promise<T & { photo: string | null }> {
  if (!item.photoUrl) return { ...item, photo: null }
  try {
    const res = await fetch(item.photoUrl, { credentials: 'include' })
    if (!res.ok) return { ...item, photo: null }
    const blob = await res.blob()
    const photo = await new Promise<string>((resolve, reject) => {
      const r = new FileReader()
      r.onload = () => resolve(String(r.result))
      r.onerror = reject
      r.readAsDataURL(blob)
    })
    return { ...item, photo }
  } catch {
    return { ...item, photo: null }
  }
}

/* ---------- the studio ------------------------------------------------------------------------- */

export function Studio({ kits: rawKits, builds: rawBuilds, today, site, handle, saved: initial }: { kits: StudioKit[]; builds: StudioBuild[]; today: number; site: string; handle: string | null; saved: Saved }) {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [illustrations, setIllustrations] = useState<Record<string, string>>({})
  const [kits, setKits] = useState<Kit[]>(rawKits.map((k) => ({ ...k, photo: null })))
  const [builds, setBuilds] = useState<Build[]>(rawBuilds.map((b) => ({ ...b, photo: null })))
  const [selected, setSelected] = useState<string>(TEMPLATES[0].id)
  const [saved, setSaved] = useState<Saved>(initial ?? {})
  const [dirty, setDirty] = useState(false)
  const [status, setStatus] = useState('')
  const [slide, setSlide] = useState(0)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [busy, setBusy] = useState<string>('')

  // Fonts, illustrations and kit photos, once.
  useEffect(() => {
    let live = true
    ;(async () => {
      try {
        await loadFonts()
        const built = buildIllustrations()
        const [withPhotos, buildPhotos] = await Promise.all([Promise.all(rawKits.map(withPhoto)), Promise.all(rawBuilds.map(withPhoto))])
        if (!live) return
        setIllustrations(built)
        setKits(withPhotos)
        setBuilds(buildPhotos)
        setReady(true)
      } catch (e) {
        if (live) setError(`Could not load the studio: ${(e as Error).message}`)
      }
    })()
    return () => {
      live = false
    }
  }, [rawKits, rawBuilds])

  const isProfile = selected === 'profile'
  const tpl = TEMPLATES.find((t) => t.id === selected) ?? TEMPLATES[0]

  const values = useMemo(() => {
    const v: Record<string, string> = {}
    for (const f of tpl.fields) v[f.key] = saved.values?.[tpl.id]?.[f.key] ?? f.default
    return v
  }, [tpl, saved])

  const ctx = useCallback(
    (v: Record<string, string>): Ctx => ({
      v,
      kits,
      builds,
      today,
      site,
      handle,
      measure,
      illus: (name, x, y, w, h, rotate = 0) => {
        const m = illustrations[name]
        if (!m) return ''
        const placed = m.replace('<svg', `<svg x="${x}" y="${y}" width="${w}" height="${h}" overflow="visible"`)
        return rotate ? `<g transform="rotate(${rotate} ${x + w / 2} ${y + h / 2})">${placed}</g>` : placed
      },
    }),
    [kits, builds, today, site, handle, illustrations],
  )

  const bodies = useMemo<string[]>(() => {
    if (!ready || isProfile) return []
    try {
      if (tpl.frame) return [tpl.frame(ctx(values), time)]
      const out = tpl.render?.(ctx(values)) ?? ''
      return Array.isArray(out) ? out : [out]
    } catch (e) {
      return [`<text x="40" y="120" font-size="40">Error: ${(e as Error).message.replace(/</g, '')}</text>`]
    }
  }, [ready, isProfile, tpl, ctx, values, time])

  // Reel preview playback.
  useEffect(() => {
    if (!playing || !tpl.duration) return
    let raf = 0
    const start = performance.now() - time * 1000
    const tick = (now: number) => {
      const t = (now - start) / 1000
      if (t >= (tpl.duration ?? 0)) {
        setTime(tpl.duration ?? 0)
        setPlaying(false)
        return
      }
      setTime(t)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart only when play starts
  }, [playing, tpl.id])

  const choose = (id: string) => {
    setSelected(id)
    setSlide(0)
    setPlaying(false)
    const t = TEMPLATES.find((x) => x.id === id)
    setTime(t?.duration ? t.duration - 0.01 : 0)
  }

  const setValue = (key: string, value: string) => {
    setSaved((s) => ({ ...s, values: { ...s.values, [tpl.id]: { ...values, [key]: value } } }))
    setDirty(true)
  }
  const caption = saved.captions?.[tpl.id] ?? tpl.caption
  const setCaption = (value: string) => {
    setSaved((s) => ({ ...s, captions: { ...s.captions, [tpl.id]: value } }))
    setDirty(true)
  }
  const resetTemplate = () => {
    setSaved((s) => {
      const nextValues = { ...s.values }
      const nextCaptions = { ...s.captions }
      delete nextValues[tpl.id]
      delete nextCaptions[tpl.id]
      return { ...s, values: nextValues, captions: nextCaptions }
    })
    setDirty(true)
  }

  const save = async () => {
    setStatus('Saving… / Се зачувува…')
    try {
      const res = await fetch('/api/globals/instagram-studio', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: saved }),
      })
      if (!res.ok) throw new Error(String(res.status))
      setDirty(false)
      setStatus('Saved. / Зачувано.')
    } catch (e) {
      setStatus(`Not saved (${(e as Error).message}). / Не е зачувано.`)
    }
  }

  const download = async () => {
    setBusy('png')
    setStatus('')
    try {
      await downloadPngs(bodies.length > 1 ? bodies : [bodies[0]], tpl.w, tpl.h, tpl.id, tpl.transparent)
    } catch (e) {
      setStatus(`Download failed: ${(e as Error).message}`)
    }
    setBusy('')
  }
  const downloadSlide = async () => {
    setBusy('png')
    try {
      await downloadPngs([bodies[slide]], tpl.w, tpl.h, `${tpl.id}-${slide + 1}`, tpl.transparent)
    } catch (e) {
      setStatus(`Download failed: ${(e as Error).message}`)
    }
    setBusy('')
  }
  const downloadA4 = async () => {
    if (!tpl.mm) return
    setBusy('pdf')
    setStatus('')
    try {
      await downloadSheet(bodies[0], tpl.w, tpl.h, tpl.mm, tpl.id)
      setStatus('PDF downloaded. / PDF е преземен.')
    } catch (e) {
      setStatus(`Download failed: ${(e as Error).message}`)
    }
    setBusy('')
  }
  const note = tpl.note?.(ctx(values))
  const downloadCover = async () => {
    if (!tpl.frame || !tpl.duration) return
    setBusy('png')
    try {
      await downloadPngs([tpl.frame(ctx(values), tpl.duration - 0.01)], tpl.w, tpl.h, `${tpl.id}-cover`)
    } catch (e) {
      setStatus(`Download failed: ${(e as Error).message}`)
    }
    setBusy('')
  }
  const downloadVideo = async () => {
    if (!tpl.frame || !tpl.duration) return
    setPlaying(false)
    if (!(await canMakeVideo(tpl.w, tpl.h))) {
      setStatus('This browser cannot make MP4 videos. Use Chrome or Edge on a computer. / Користете Chrome или Edge.')
      return
    }
    setBusy('mp4')
    const c = ctx(values)
    try {
      await downloadMp4((t) => tpl.frame!(c, t), tpl.duration, tpl.w, tpl.h, tpl.id, (p) => setStatus(`Making the video… ${Math.round(p * 100)}% / Се прави видеото…`))
      setStatus('Video downloaded. / Видеото е преземено.')
    } catch (e) {
      setStatus(`Video failed: ${(e as Error).message}`)
    }
    setBusy('')
  }

  if (error) return <p>{error}</p>

  const groups = (Object.keys(GROUP_LABELS) as Template['group'][]).map((g) => ({ g, items: TEMPLATES.filter((t) => t.group === g) }))
  const shown = bodies[Math.min(slide, Math.max(0, bodies.length - 1))]
  const previewWidth = tpl.h > 1400 ? 360 : 440

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'flex-start', marginBottom: '3rem' }}>
      <style>{'.studio-preview svg{width:100%;height:auto;display:block;border-radius:10px} .studio-list button{all:unset;cursor:pointer;display:block;width:100%;padding:0.35rem 0.6rem;border-radius:6px;box-sizing:border-box} .studio-list button[aria-current="true"]{background:var(--theme-elevation-150);font-weight:600} .studio-list button:hover{background:var(--theme-elevation-100)} .studio-check{background-image:linear-gradient(45deg,#ccc 25%,transparent 25%),linear-gradient(-45deg,#ccc 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#ccc 75%),linear-gradient(-45deg,transparent 75%,#ccc 75%);background-size:20px 20px;background-position:0 0,0 10px,10px -10px,-10px 0}'}</style>

      {/* template list */}
      <nav className="studio-list" aria-label="Templates" style={{ ...box, width: 250, flex: '0 0 auto' }}>
        <button type="button" aria-current={isProfile} onClick={() => choose('profile')}>
          👤 Profile: bio and hashtags / Профил
        </button>
        {groups.map(({ g, items }) => (
          <div key={g} style={{ marginTop: '0.9rem' }}>
            <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.6, margin: '0 0 0.3rem 0.6rem' }}>{GROUP_LABELS[g]}</div>
            {items.map((t) => (
              <button key={t.id} type="button" aria-current={t.id === selected} onClick={() => choose(t.id)}>
                {t.name}
              </button>
            ))}
          </div>
        ))}
      </nav>

      {isProfile ? (
        <section style={{ ...box, flex: '1 1 420px', maxWidth: 640 }}>
          <h2 style={{ marginTop: 0 }}>Bio / Био</h2>
          <textarea
            style={{ ...input, minHeight: 140 }}
            value={saved.bio ?? DEFAULT_BIO}
            onChange={(e) => {
              setSaved((s) => ({ ...s, bio: e.target.value }))
              setDirty(true)
            }}
          />
          <p style={{ fontSize: 13, opacity: 0.75 }}>{(saved.bio ?? DEFAULT_BIO).length} / 150 characters (Instagram limit)</p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn--style-secondary btn--size-medium" style={btn()} onClick={() => copyText(saved.bio ?? DEFAULT_BIO).then(() => setStatus('Bio copied. / Копирано.'))}>
              Copy bio / Копирај
            </button>
            <button type="button" className="btn btn--style-primary btn--size-medium" style={btn()} disabled={!dirty} onClick={save}>
              Save / Зачувај
            </button>
          </div>
          <h2>Hashtags</h2>
          <p style={{ wordBreak: 'break-word' }}>{HASHTAGS}</p>
          <button type="button" className="btn btn--style-secondary btn--size-medium" style={btn()} onClick={() => copyText(HASHTAGS).then(() => setStatus('Hashtags copied. / Копирано.'))}>
            Copy hashtags / Копирај
          </button>
          <h2>Highlights</h2>
          <p>
            Covers for: {HIGHLIGHT_NAMES.join(', ')}. Find them under Highlights in the list. / Кориците се под Highlights.
          </p>
          <p role="status" aria-live="polite">{status}</p>
        </section>
      ) : (
        <>
          {/* preview */}
          <section style={{ flex: `0 0 ${previewWidth}px`, maxWidth: '100%' }}>
            <div
              className={`studio-preview${tpl.transparent ? ' studio-check' : ''}`}
              style={{ width: previewWidth, maxWidth: '100%', boxShadow: '0 6px 24px rgba(0,0,0,0.25)', borderRadius: 10 }}
              dangerouslySetInnerHTML={{ __html: ready && shown ? svgDoc(shown, tpl.w, tpl.h, false) : '' }}
            />
            {!ready ? <p>Loading… / Се вчитува…</p> : null}
            {bodies.length > 1 ? (
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
                {bodies.map((_, i) => (
                  <button key={i} type="button" className={`btn btn--size-small ${i === slide ? 'btn--style-primary' : 'btn--style-secondary'}`} style={btn()} onClick={() => setSlide(i)}>
                    {tpl.group === 'highlight' ? HIGHLIGHT_NAMES[i] : i + 1}
                  </button>
                ))}
              </div>
            ) : null}
            {tpl.duration ? (
              <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', marginTop: '0.75rem' }}>
                <button
                  type="button"
                  className="btn btn--style-secondary btn--size-small"
                  style={btn()}
                  onClick={() => {
                    if (!playing && time >= (tpl.duration ?? 0) - 0.05) setTime(0)
                    setPlaying((p) => !p)
                  }}
                >
                  {playing ? 'Pause' : 'Play'}
                </button>
                <input type="range" min={0} max={tpl.duration} step={0.01} value={time} onChange={(e) => { setPlaying(false); setTime(Number(e.target.value)) }} style={{ flex: 1 }} aria-label="Time" />
                <span style={{ fontVariantNumeric: 'tabular-nums', fontSize: 13 }}>{time.toFixed(1)} s</span>
              </div>
            ) : null}
          </section>

          {/* fields */}
          <section style={{ ...box, flex: '1 1 320px', maxWidth: 440 }}>
            <h2 style={{ marginTop: 0 }}>{tpl.name}</h2>
            <p style={{ fontSize: 13, opacity: 0.7, marginTop: '-0.5rem' }}>
              {tpl.w}×{tpl.h}
              {tpl.mm ? ` · ${tpl.mm} × ${Math.round((tpl.mm * tpl.h) / tpl.w)} mm` : ''}
              {tpl.duration ? ` · ${tpl.duration} s` : ''}
              {tpl.transparent ? ' · transparent / провидно' : ''}
            </p>
            {tpl.fields.map((f) => (
              <label key={f.key} style={{ display: 'block', marginBottom: '0.85rem' }}>
                <span style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{f.label}</span>
                {f.type === 'textarea' ? (
                  <textarea style={{ ...input, minHeight: 70 }} value={values[f.key]} onChange={(e) => setValue(f.key, e.target.value)} />
                ) : f.type === 'kit' ? (
                  <select style={input} value={values[f.key] || String(kits[0]?.id ?? '')} onChange={(e) => setValue(f.key, e.target.value)}>
                    {kits.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.title}
                      </option>
                    ))}
                  </select>
                ) : f.type === 'build' ? (
                  builds.length ? (
                    <select style={input} value={values[f.key]} onChange={(e) => setValue(f.key, e.target.value)}>
                      <option value="">Newest / Најнова</option>
                      {builds.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}, {b.age}
                          {b.title || b.kit ? ` · ${b.title || b.kit}` : ''}
                          {b.month ? ` · 🏆 ${b.month}` : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span style={{ display: 'block', fontSize: 13 }}>No builds with consent for Instagram yet. / Сè уште нема градби со согласност за Instagram.</span>
                  )
                ) : f.type === 'theme' || f.type === 'select' ? (
                  <select style={input} value={values[f.key]} onChange={(e) => setValue(f.key, e.target.value)}>
                    {f.options?.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input style={input} value={values[f.key]} onChange={(e) => setValue(f.key, e.target.value)} />
                )}
                {f.help ? <span style={{ display: 'block', fontSize: 12, opacity: 0.7, marginTop: 3 }}>{f.help}</span> : null}
              </label>
            ))}

            {tpl.caption || saved.captions?.[tpl.id] ? (
              <label style={{ display: 'block', marginBottom: '0.85rem' }}>
                <span style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Caption / Опис</span>
                <textarea style={{ ...input, minHeight: 140 }} value={caption} onChange={(e) => setCaption(e.target.value)} />
              </label>
            ) : null}

            {note ? (
              <p role="note" style={{ margin: '0 0 0.85rem', padding: '0.6rem 0.75rem', borderRadius: 6, fontSize: 13, overflowWrap: 'anywhere', border: `1px solid ${note.warn ? 'var(--theme-warning-500, #d97706)' : 'var(--theme-elevation-150)'}`, background: note.warn ? 'var(--theme-warning-100, #fff4e0)' : 'transparent' }}>
                {note.warn ? '⚠️ ' : ''}
                {note.text}
              </p>
            ) : null}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
              {tpl.mm ? (
                <button type="button" className="btn btn--style-primary btn--size-medium" style={btn()} disabled={!ready || !!busy} onClick={downloadA4}>
                  A4 PDF for printing / PDF за печат
                </button>
              ) : null}
              {tpl.duration ? (
                <>
                  <button type="button" className="btn btn--style-primary btn--size-medium" style={btn()} disabled={!ready || !!busy} onClick={downloadVideo}>
                    Download MP4 / Преземи видео
                  </button>
                  <button type="button" className="btn btn--style-secondary btn--size-medium" style={btn()} disabled={!ready || !!busy} onClick={downloadCover}>
                    Cover PNG / Корица
                  </button>
                </>
              ) : (
                <>
                  <button type="button" className="btn btn--style-primary btn--size-medium" style={btn()} disabled={!ready || !!busy} onClick={download}>
                    {bodies.length > 1 ? `Download all ${bodies.length} PNG / Преземи ги сите` : 'Download PNG / Преземи'}
                  </button>
                  {bodies.length > 1 ? (
                    <button type="button" className="btn btn--style-secondary btn--size-medium" style={btn()} disabled={!ready || !!busy} onClick={downloadSlide}>
                      This one / Само оваа
                    </button>
                  ) : null}
                </>
              )}
              {caption ? (
                <button type="button" className="btn btn--style-secondary btn--size-medium" style={btn()} onClick={() => copyText(caption).then(() => setStatus('Caption copied. / Описот е копиран.'))}>
                  Copy caption / Копирај опис
                </button>
              ) : null}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '0.6rem' }}>
              <button type="button" className="btn btn--style-primary btn--size-medium" style={btn()} disabled={!dirty} onClick={save}>
                Save texts / Зачувај
              </button>
              <button type="button" className="btn btn--style-secondary btn--size-medium" style={btn()} onClick={resetTemplate}>
                Reset to default / Почетни текстови
              </button>
            </div>
            <p role="status" aria-live="polite" style={{ fontSize: 13, minHeight: '1.2em' }}>
              {status || (dirty ? 'Unsaved changes. / Незачувани промени.' : '')}
            </p>
          </section>
        </>
      )}
    </div>
  )
}
