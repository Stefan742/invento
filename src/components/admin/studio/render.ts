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

async function drawSvg(ctx: CanvasRenderingContext2D, body: string, w: number, h: number, transparent: boolean, scale = 1) {
  const doc = svgDoc(body, w, h).replace(`width="${w}" height="${h}"`, `width="${w * scale}" height="${h * scale}"`)
  const blob = new Blob([doc], { type: 'image/svg+xml' })
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    ctx.clearRect(0, 0, w * scale, h * scale)
    if (!transparent) {
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(0, 0, w * scale, h * scale)
    }
    ctx.drawImage(img, 0, 0, w * scale, h * scale)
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

/* ---------- print: an A4 sheet -------------------------------------------------------------------- */

const A4 = { w: 210, h: 297 }
const PT = 72 / 25.4 // millimetres to PDF points

/** How many pieces fit on A4 (turned upright), and where. */
export function sheetLayout(mm: number, ratio: number) {
  const [w, h] = [mm * ratio, mm] // turned 90°
  const cols = Math.floor((A4.w - 8) / w)
  const rows = Math.floor((A4.h - 10) / h)
  const [x0, y0] = [(A4.w - cols * w) / 2, (A4.h - rows * h) / 2]
  return { w, h, x0, y0, cols, rows, at: Array.from({ length: cols * rows }, (_, i) => ({ x: x0 + (i % cols) * w, y: y0 + Math.floor(i / cols) * h })) }
}

/**
 * A one-page A4 PDF with the picture repeated and thin cutting marks in the margins. Written by hand:
 * one JPEG used several times is all it holds, so it needs no PDF library.
 */
export function sheetPdf(jpeg: Uint8Array, px: { w: number; h: number }, mm: number): Uint8Array {
  const s = sheetLayout(mm, px.h / px.w)
  const n = (v: number) => (v * PT).toFixed(3)
  // PDF counts from the bottom left. The picture is turned 90°, so its long side runs up the page.
  const draw = s.at.map(({ x, y }) => `q 0 ${n(s.h)} ${n(-s.w)} 0 ${n(x + s.w)} ${n(A4.h - y - s.h)} cm /Im Do Q`).join('\n')
  const xs = Array.from({ length: s.cols + 1 }, (_, i) => s.x0 + i * s.w)
  const ys = Array.from({ length: s.rows + 1 }, (_, i) => A4.h - s.y0 - i * s.h)
  const line = (a: number, b: number, c: number, d: number) => `${n(a)} ${n(b)} m ${n(c)} ${n(d)} l S`
  const [bottom, top, right] = [A4.h - s.y0 - s.rows * s.h, A4.h - s.y0, s.x0 + s.cols * s.w]
  const marks = [
    ...xs.flatMap((x) => [line(x, top + 1, x, top + 4), line(x, bottom - 4, x, bottom - 1)]),
    ...ys.flatMap((y) => [line(s.x0 - 4, y, s.x0 - 1, y), line(right + 1, y, right + 4, y)]),
  ].join('\n')
  const content = `${draw}\n0.4 w 0.4 G\n${marks}`
  const enc = new TextEncoder()
  const chunks: Uint8Array[] = []
  const offsets: number[] = []
  let length = 0
  const put = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? enc.encode(part) : part
    chunks.push(bytes)
    length += bytes.length
  }
  const object = (body: string, stream?: Uint8Array | string) => {
    offsets.push(length)
    put(`${offsets.length} 0 obj\n${body}\n`)
    if (stream !== undefined) {
      put('stream\n')
      put(stream)
      put('\nendstream\n')
    }
    put('endobj\n')
  }
  put('%PDF-1.4\n')
  object('<< /Type /Catalog /Pages 2 0 R >>')
  object('<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
  object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(A4.w)} ${n(A4.h)}] /Resources << /XObject << /Im 4 0 R >> >> /Contents 5 0 R >>`)
  object(`<< /Type /XObject /Subtype /Image /Width ${px.w} /Height ${px.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg)
  object(`<< /Length ${enc.encode(content).length} >>`, content)
  const start = length
  put(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`)
  const out = new Uint8Array(length)
  let at = 0
  for (const c of chunks) {
    out.set(c, at)
    at += c.length
  }
  return out
}

/** Downloads the A4 sheet. The picture is drawn at about 600 dots per inch, sharp enough for the code. */
export async function downloadSheet(body: string, w: number, h: number, mm: number, name: string) {
  const scale = Math.ceil(((mm / 25.4) * 600) / w)
  const canvas = document.createElement('canvas')
  canvas.width = w * scale
  canvas.height = h * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')
  await drawSvg(ctx, body, w, h, false, scale)
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.96))
  if (!blob) throw new Error('Could not create the picture')
  const pdf = sheetPdf(new Uint8Array(await blob.arrayBuffer()), { w: canvas.width, h: canvas.height }, mm)
  save(new Blob([pdf as BlobPart], { type: 'application/pdf' }), `${name}-A4.pdf`)
}
