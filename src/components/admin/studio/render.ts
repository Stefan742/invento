/**
 * Turns template SVG into downloads in the browser: PNG via a canvas, MP4 (H.264) via WebCodecs
 * and Mediabunny, frame by frame with exact timestamps (not screen recording).
 * The brand fonts are embedded in every SVG, because an SVG drawn as an image cannot load fonts.
 */
import { BufferTarget, CanvasSource, canEncodeVideo, Mp4OutputFormat, Output, Quality } from 'mediabunny'

const FONT_FILES = [
  { family: 'Fira Sans Extra Condensed', weight: '800', file: 'fira-800-cyrillic', range: CYRILLIC() },
  { family: 'Fira Sans Extra Condensed', weight: '800', file: 'fira-800-latin', range: LATIN() },
  { family: 'Onest', weight: '400 800', file: 'onest-500-cyrillic', range: CYRILLIC() },
  { family: 'Onest', weight: '400 800', file: 'onest-500-latin', range: LATIN() },
]

function CYRILLIC() {
  return 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116'
}
function LATIN() {
  return 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'
}

let fontCss = ''

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = reject
    r.readAsDataURL(blob)
  })

/** Loads the fonts once: registers them for the page (preview, measuring) and builds the embedded CSS. */
export async function loadFonts(): Promise<void> {
  if (fontCss) return
  const parts: string[] = []
  for (const f of FONT_FILES) {
    const blob = await (await fetch(`/studio/fonts/${f.file}.woff2`)).blob()
    const url = await toDataUrl(blob)
    parts.push(`@font-face{font-family:'${f.family}';font-weight:${f.weight};font-style:normal;src:url(${url}) format('woff2');unicode-range:${f.range};}`)
    const face = new FontFace(f.family, `url(${url}) format('woff2')`, { weight: f.weight, unicodeRange: f.range })
    document.fonts.add(await face.load())
  }
  fontCss = parts.join('')
}

let measureCtx: CanvasRenderingContext2D | null = null
export function measure(text: string, font: string): number {
  measureCtx ??= document.createElement('canvas').getContext('2d')
  if (!measureCtx) return text.length * 20
  measureCtx.font = font
  return measureCtx.measureText(text).width
}

/** A complete SVG document for a template body. */
export function svgDoc(body: string, w: number, h: number, withFonts = true): string {
  const style = withFonts && fontCss ? `<style>${fontCss}</style>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${style}${body}</svg>`
}

async function drawSvg(ctx: CanvasRenderingContext2D, body: string, w: number, h: number, transparent: boolean) {
  const blob = new Blob([svgDoc(body, w, h)], { type: 'image/svg+xml' })
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    ctx.clearRect(0, 0, w, h)
    if (!transparent) {
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(0, 0, w, h)
    }
    ctx.drawImage(img, 0, 0, w, h)
  } finally {
    URL.revokeObjectURL(url)
  }
}

function save(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}

/** Downloads one PNG per SVG body (a carousel or a set gets numbered files). */
export async function downloadPngs(bodies: string[], w: number, h: number, baseName: string, transparent = false) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')
  for (let i = 0; i < bodies.length; i++) {
    await drawSvg(ctx, bodies[i], w, h, transparent)
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'))
    if (!blob) throw new Error('Could not create the PNG')
    save(blob, bodies.length > 1 ? `${baseName}-${i + 1}.png` : `${baseName}.png`)
    if (bodies.length > 1) await new Promise((r) => setTimeout(r, 350)) // browsers drop rapid downloads
  }
}

const FPS = 30

/** Can this browser make the MP4? (Chrome and Edge can; older Safari and Firefox may not.) */
export async function canMakeVideo(w: number, h: number): Promise<boolean> {
  try {
    return typeof VideoEncoder !== 'undefined' && (await canEncodeVideo('avc', { width: w, height: h, frameRate: FPS, quality: new Quality({ bitrate: 6_000_000 }) }))
  } catch {
    return false
  }
}

/** Renders every frame and writes an H.264 MP4. `onProgress` gets 0..1. */
export async function downloadMp4(frame: (t: number) => string, duration: number, w: number, h: number, name: string, onProgress: (p: number) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() })
  const source = new CanvasSource(canvas, { codec: 'avc', quality: new Quality({ bitrate: 6_000_000 }) })
  output.addVideoTrack(source, { frameRate: FPS })
  await output.start()
  const frames = Math.round(duration * FPS)
  for (let i = 0; i < frames; i++) {
    await drawSvg(ctx, frame(i / FPS), w, h, false)
    await source.add(i / FPS, 1 / FPS)
    onProgress((i + 1) / frames)
  }
  source.close()
  await output.finalize()
  const buffer = output.target.buffer
  if (!buffer) throw new Error('The video could not be created')
  save(new Blob([buffer], { type: 'video/mp4' }), `${name}.mp4`)
}
