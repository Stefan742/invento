import 'server-only'

import { readFileSync } from 'fs'
import path from 'path'

import { create, type Font } from 'fontkit'
import PDFDocument from 'pdfkit'

import { glyphs, NAVY, ORANGE, PAPER, robotHead, WORDMARK, type Part } from '@/components/brand/logo-art'
import { MEDAL_BOX, medalParts } from '@/components/brand/medal-art'
import { gearPath } from '@/components/illustrations/shapes'

import type { Locale } from './confirm'
import { formatDate } from './format'
import { DIPLOMA_TITLE_LABELS, MEDAL_LABELS, monthKey, monthLabel, type DiplomaTitle, type Medal } from './hall'

const YELLOW = '#FFD166'
const TEAL = '#00B4DB'

/* ---------- text: drawn as outlines from the site's own fonts (no fonts needed on the server) ------- */

const load = (name: string) => create(readFileSync(path.join(process.cwd(), 'public', 'studio', 'fonts', `${name}.woff2`)))
let fonts: { display: Font[]; body: Font[] } | null = null
function getFonts() {
  fonts ??= {
    display: [load('fira-800-cyrillic'), load('fira-800-latin'), load('fira-800-latin-ext')],
    body: [load('onest-500-cyrillic'), load('onest-500-latin'), load('onest-500-latin-ext')],
  }
  return fonts
}

type Run = { font: Font; text: string }

/** Splits text by which font file has each letter. Letters none has lose their accent, or are left out. */
function runs(text: string, chain: Font[]): Run[] {
  const out: Run[] = []
  const put = (ch: string) => {
    const font = chain.find((f) => f.hasGlyphForCodePoint(ch.codePointAt(0)!))
    if (!font) return false
    const last = out[out.length - 1]
    if (last?.font === font) last.text += ch
    else out.push({ font, text: ch })
    return true
  }
  for (const ch of text.normalize('NFC')) if (!put(ch)) put(ch.normalize('NFD')[0])
  return out
}

const width = (text: string, chain: Font[], size: number) =>
  runs(text, chain).reduce((w, r) => w + (r.font.layout(r.text).advanceWidth * size) / r.font.unitsPerEm, 0)

type Doc = InstanceType<typeof PDFDocument>

/** Centred on x; y is the baseline. */
function centred(doc: Doc, text: string, chain: Font[], size: number, x: number, y: number, color: string) {
  let pen = x - width(text, chain, size) / 2
  for (const r of runs(text, chain)) {
    const k = size / r.font.unitsPerEm
    const { glyphs: gs, positions } = r.font.layout(r.text)
    gs.forEach((g, i) => {
      const d = g.path.toSVG()
      if (d) doc.save().transform(k, 0, 0, -k, pen + positions[i].xOffset * k, y - positions[i].yOffset * k).path(d).fill(color).restore()
      pen += positions[i].xAdvance * k
    })
  }
}

function fit(text: string, chain: Font[], max: number, limit: number) {
  const w = width(text, chain, max)
  return w <= limit ? max : (max * limit) / w
}

function wrap(text: string, chain: Font[], size: number, limit: number) {
  const lines: string[] = []
  for (const word of text.split(/\s+/)) {
    const last = lines[lines.length - 1]
    if (last !== undefined && width(`${last} ${word}`, chain, size) <= limit) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines
}

/* ---------- logo, robot and medal art ---------------------------------------------------------------- */

function drawParts(doc: Doc, parts: Part[]) {
  for (const [tag, a, children] of parts) {
    const n = (k: string) => Number(a[k] ?? 0)
    if (tag === 'defs') continue
    if (tag === 'g') {
      doc.save()
      // The only clip in the logo art: the robot's head.
      if (a['clip-path']) doc.roundedRect(699, 332, 189, 174, 18).clip()
      drawParts(doc, children ?? [])
      doc.restore()
      continue
    }
    if (tag === 'path') doc.path(String(a.d))
    else if (tag === 'rect') doc.roundedRect(n('x'), n('y'), n('width'), n('height'), Math.min(n('rx'), n('width') / 2, n('height') / 2))
    else if (tag === 'circle') doc.circle(n('cx'), n('cy'), n('r'))
    else if (tag === 'line') doc.moveTo(n('x1'), n('y1')).lineTo(n('x2'), n('y2'))
    const fill = a.fill && a.fill !== 'none' ? String(a.fill) : null
    const stroke = a.stroke && a.stroke !== 'none' ? String(a.stroke) : null
    if (stroke) doc.lineWidth(n('stroke-width') || 1).lineJoin(a['stroke-linejoin'] === 'round' ? 'round' : 'miter')
    const rule = a['fill-rule'] === 'evenodd' ? 'even-odd' : 'non-zero'
    if (fill && stroke) doc.fillAndStroke(fill, stroke, rule)
    else if (fill) doc.fill(fill, rule)
    else if (stroke) doc.stroke(stroke)
  }
}

/** Places art drawn in its own coordinates: its box (bx, by, bw) becomes `w` wide at (x, y). */
function place(doc: Doc, parts: Part[], bx: number, by: number, bw: number, x: number, y: number, w: number) {
  const k = w / bw
  doc.save().translate(x, y).scale(k).translate(-bx, -by)
  drawParts(doc, parts)
  doc.restore()
}

/* ---------- the diploma -------------------------------------------------------------------------------- */

export type DiplomaData = {
  locale: Locale
  name: string
  title: DiplomaTitle
  build: string | null
  medal: Medal | null
  /** winnerMonth as stored, when it was Build of the month */
  month: string | null
  date: string
}

const WORDS = {
  mk: {
    diploma: 'ДИПЛОМА',
    to: 'се доделува на',
    as: 'со звањето',
    done: 'за успешно склопена градба',
    doneAny: 'за успешно склопена SKLOPI градба',
    month: 'Градба на месецот',
    signed: 'Склопи, главен робот',
    quote: (s: string) => `„${s}“`,
  },
  en: {
    diploma: 'DIPLOMA',
    to: 'awarded to',
    as: 'with the title of',
    done: 'for successfully building',
    doneAny: 'for successfully building a SKLOPI kit',
    month: 'Build of the month',
    signed: 'Sklopi, chief robot',
    quote: (s: string) => `“${s}”`,
  },
} as const

/** A4 landscape, vector art only: prints sharp and stays small enough to send on Viber. */
export function diplomaPdf(d: DiplomaData): Promise<Buffer> {
  const { display, body } = getFonts()
  const t = WORDS[d.locale]
  const W = 841.89
  const H = 595.28
  const cx = W / 2
  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margin: 0,
    font: null as unknown as string, // no built-in font: all text is outlines
    lang: d.locale === 'mk' ? 'mk-MK' : 'en-GB',
    displayTitle: true,
    info: { Title: `SKLOPI ${t.diploma}: ${d.name}`, Author: 'SKLOPI' },
  } as PDFKit.PDFDocumentOptions)
  const chunks: Buffer[] = []
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (c: Buffer) => chunks.push(c))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)
  })

  // Navy frame, paper sheet, two soft corner circles and a dotted line
  doc.rect(0, 0, W, H).fill(NAVY)
  doc.save().roundedRect(20, 20, W - 40, H - 40, 26).clip()
  doc.rect(0, 0, W, H).fill(PAPER)
  doc.circle(40, 40, 170).fill(YELLOW)
  doc.circle(W - 30, 30, 120).fill(TEAL)
  doc.circle(W - 40, H - 30, 190).fill(ORANGE)
  doc.circle(30, H - 20, 130).fill(TEAL)
  doc.restore()
  doc.save().roundedRect(36, 36, W - 72, H - 72, 18).lineWidth(2.5).dash(0.1, { space: 9 }).lineCap('round').stroke(NAVY).restore()

  const logoW = 168
  place(doc, glyphs(NAVY, 'dpl').flatMap((g) => g.parts), WORDMARK.x, WORDMARK.y, WORDMARK.w, cx - logoW / 2, 46, logoW)

  const big = 96
  centred(doc, t.diploma, display, big, cx + 4, 192, ORANGE)
  centred(doc, t.diploma, display, big, cx, 188, NAVY)
  centred(doc, t.to, body, 17, cx, 222, NAVY)

  // The name on a yellow sticker
  const size = fit(d.name, display, 66, 470)
  const nameW = Math.max(width(d.name, display, size) + 76, 240)
  doc.save().rotate(-1.5, { origin: [cx, 278] })
  doc.roundedRect(cx - nameW / 2 + 6, 238 + 6, nameW, 82, 20).fill(NAVY)
  doc.roundedRect(cx - nameW / 2, 238, nameW, 82, 20).lineWidth(4).fillAndStroke(YELLOW, NAVY)
  centred(doc, d.name, display, size, cx, 279 + size * 0.34, NAVY)
  doc.restore()

  centred(doc, t.as, body, 15, cx, 352, NAVY)
  centred(doc, DIPLOMA_TITLE_LABELS[d.title][d.locale].toLocaleUpperCase(d.locale), display, 42, cx, 391, NAVY)
  const line = d.build ? `${t.done} ${t.quote(d.build)}` : t.doneAny
  const lines = wrap(line, body, 16, 420)
  lines.slice(0, 2).forEach((l, i) => centred(doc, l, body, 16, cx, 420 + i * 22, NAVY))

  const month = monthKey(d.month)
  if (month) {
    const label = `${t.month}: ${monthLabel(month, d.locale)}`
    const w = width(label, display, 20) + 40
    doc.roundedRect(cx - w / 2, 458, w, 34, 17).lineWidth(3).fillAndStroke(ORANGE, NAVY)
    centred(doc, label, display, 20, cx, 482, NAVY)
  }
  centred(doc, formatDate(d.date, d.locale), body, 14, cx, 524, NAVY)
  centred(doc, t.signed, display, 19, cx, 547, NAVY)

  // Склопи on the left; the medal, or two gears, on the right
  place(doc, robotHead(NAVY, 'dpl-r'), 657, 240, 273, 74, 356, 150)
  if (d.medal) {
    const w = 118
    const x = W - 92 - w
    place(doc, medalParts(d.medal), 0, 0, MEDAL_BOX.w, x, 340, w)
    const label = MEDAL_LABELS[d.medal][d.locale]
    const ls = fit(label, display, 24, 160)
    const pw = width(label, display, ls) + 28
    doc.roundedRect(x + w / 2 - pw / 2, 486, pw, 36, 18).lineWidth(3).fillAndStroke(PAPER, NAVY)
    centred(doc, label, display, ls, x + w / 2, 504 + ls * 0.34, NAVY)
  } else {
    for (const [x, y, r, teeth, color] of [[694, 452, 56, 10, YELLOW], [764, 384, 34, 8, TEAL]] as const) {
      doc.path(gearPath(x, y, r, r * 0.76, teeth)).lineWidth(5).lineJoin('round').fillAndStroke(color, NAVY)
      doc.circle(x, y, r * 0.3).lineWidth(4).fillAndStroke(PAPER, NAVY)
    }
  }

  doc.end()
  return done
}
