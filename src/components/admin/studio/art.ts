/**
 * SVG drawing helpers for the Instagram studio templates. Everything returns SVG markup strings in
 * a 1080-wide coordinate space, so the same string is previewed inline and exported as PNG/MP4.
 * Client-safe (no react-dom/server).
 */
import { gearPath } from '@/components/illustrations/shapes'
import { glyphs, NAVY, ORANGE, PAPER, partsToSvg, WOOD, WOOD_DARK, WOOD_SHADE } from '@/components/brand/logo-art'

export { NAVY, ORANGE, PAPER, WOOD }
export const YELLOW = '#FFD166'
export const TEAL = '#00B4DB'
export const NAVY2 = '#1E3550'
export const DISPLAY = "'Fira Sans Extra Condensed', 'Arial Narrow', sans-serif"
export const BODY = "'Onest', system-ui, sans-serif"

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
let uid = 0
export const nextId = (p: string) => `${p}${++uid}`

/* ---------- text ---------------------------------------------------------------------------- */

export type Measure = (text: string, font: string) => number

type TextOpts = {
  x?: number
  y?: number
  size: number
  fill?: string
  font?: 'display' | 'body'
  weight?: number
  anchor?: 'start' | 'middle' | 'end'
  outline?: number // navy outline, fraction of size
  shadow?: number // hard shadow offset, fraction of size
  shadowColor?: string
  opacity?: number
  spacing?: number
}

export function text(s: string, o: TextOpts): string {
  const { x = 0, y = 0, size, fill = NAVY, anchor = 'start', outline = 0, shadow = 0, shadowColor = NAVY } = o
  const fam = o.font === 'body' ? BODY : DISPLAY
  const weight = o.weight ?? (o.font === 'body' ? 500 : 800)
  const common = `x="${x}" y="${y}" font-family="${fam}" font-weight="${weight}" font-size="${size}" text-anchor="${anchor}" letter-spacing="${o.spacing ?? 0}"${o.opacity !== undefined ? ` opacity="${o.opacity}"` : ''}`
  const sw = outline * size
  const stroke = (c: string) => (sw ? ` stroke="${c}" stroke-width="${sw}" stroke-linejoin="round" paint-order="stroke"` : '')
  let out = ''
  if (shadow) out += `<text ${common} transform="translate(${shadow * size} ${shadow * size})" fill="${shadowColor}"${stroke(shadowColor)}>${esc(s)}</text>`
  out += `<text ${common} fill="${fill}"${stroke(NAVY)}>${esc(s)}</text>`
  return out
}

/** Word-wraps text to a width (measured with the real font) and keeps the owner's line breaks. */
export function wrap(s: string, maxWidth: number, size: number, measure: Measure, font: 'display' | 'body' = 'display', weight?: number): string[] {
  const css = `${weight ?? (font === 'body' ? 500 : 800)} ${size}px ${font === 'body' ? BODY : DISPLAY}`
  const lines: string[] = []
  for (const para of s.split('\n')) {
    const words = para.split(/\s+/).filter(Boolean)
    if (!words.length) {
      lines.push('')
      continue
    }
    let line = ''
    for (const w of words) {
      const test = line ? `${line} ${w}` : w
      if (line && measure(test, css) > maxWidth) {
        lines.push(line)
        line = w
      } else line = test
    }
    lines.push(line)
  }
  return lines
}

/** A wrapped block of text. `y` is the first baseline. Returns the markup and the last baseline. */
export function para(
  s: string,
  o: TextOpts & { maxWidth: number; lineHeight?: number; measure: Measure; maxLines?: number },
): { svg: string; bottom: number; lines: number } {
  let lines = wrap(s, o.maxWidth, o.size, o.measure, o.font, o.weight)
  if (o.maxLines && lines.length > o.maxLines) {
    lines = lines.slice(0, o.maxLines)
    lines[lines.length - 1] = `${lines[lines.length - 1].replace(/[\s.,;:]+$/, '')}…`
  }
  const lh = (o.lineHeight ?? 1.15) * o.size
  const y0 = o.y ?? 0
  const svg = lines.map((l, i) => text(l, { ...o, y: y0 + i * lh })).join('')
  return { svg, bottom: y0 + (lines.length - 1) * lh, lines: lines.length }
}

/** Largest font size (≤ max) at which every line fits the width. */
export function fitSize(s: string, maxWidth: number, max: number, measure: Measure, min = 24): number {
  let size = max
  const lines = s.split('\n')
  while (size > min && lines.some((l) => measure(l, `800 ${size}px ${DISPLAY}`) > maxWidth)) size -= 4
  return size
}

/* ---------- shapes -------------------------------------------------------------------------- */

export function starPoints(cx: number, cy: number, ro: number, ri: number, n = 5, rot = -90) {
  const pts: string[] = []
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? ri : ro
    const a = ((rot + (i * 180) / n) * Math.PI) / 180
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`)
  }
  return pts.join(' ')
}

export function heartPath(x: number, y: number, s: number) {
  return `M ${x} ${y + 0.55 * s} C ${x - 0.95 * s} ${y - 0.1 * s} ${x - 0.6 * s} ${y - 0.95 * s} ${x} ${y - 0.4 * s} C ${x + 0.6 * s} ${y - 0.95 * s} ${x + 0.95 * s} ${y - 0.1 * s} ${x} ${y + 0.55 * s} Z`
}

export const heart = (cx: number, cy: number, s: number, fill = ORANGE) =>
  `<path d="${heartPath(cx, cy, s)}" fill="${fill}" stroke="${NAVY}" stroke-width="${s * 0.16}" stroke-linejoin="round"/>`

export function sparkle(cx: number, cy: number, s: number, fill = YELLOW) {
  const d = `M ${cx} ${cy - s} Q ${cx + s * 0.18} ${cy - s * 0.18} ${cx + s} ${cy} Q ${cx + s * 0.18} ${cy + s * 0.18} ${cx} ${cy + s} Q ${cx - s * 0.18} ${cy + s * 0.18} ${cx - s} ${cy} Q ${cx - s * 0.18} ${cy - s * 0.18} ${cx} ${cy - s} Z`
  return `<path d="${d}" fill="${fill}" stroke="${NAVY}" stroke-width="${s * 0.16}" stroke-linejoin="round"/>`
}

export function gear(cx: number, cy: number, r: number, fill: string, stroke = NAVY, teeth = 8, rotate = 0) {
  return `<g transform="rotate(${rotate} ${cx} ${cy})"><path d="${gearPath(cx, cy, r, r * 0.76, teeth)}" fill="${fill}" stroke="${stroke}" stroke-width="${r * 0.14}" stroke-linejoin="round"/><circle cx="${cx}" cy="${cy}" r="${r * 0.3}" fill="${PAPER}" stroke="${stroke}" stroke-width="${r * 0.12}"/></g>`
}

export const circle = (cx: number, cy: number, r: number, fill: string, opacity = 1) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`

/** A rounded "sticker" card with the site's hard navy shadow. */
export function card(x: number, y: number, w: number, h: number, fill: string, o: { r?: number; shadow?: string; stroke?: number } = {}) {
  const r = o.r ?? 36
  const sw = o.stroke ?? 8
  return `<rect x="${x + 14}" y="${y + 14}" width="${w}" height="${h}" rx="${r}" fill="${o.shadow ?? NAVY}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${NAVY}" stroke-width="${sw}"/>`
}

/** A pill label. */
export function pill(label: string, cx: number, cy: number, o: { size?: number; fill?: string; color?: string; measure: Measure; rotate?: number }) {
  const size = o.size ?? 44
  const w = o.measure(label, `800 ${size}px ${DISPLAY}`) + size * 1.4
  const h = size * 1.55
  const body = `${card(cx - w / 2, cy - h / 2, w, h, o.fill ?? YELLOW, { r: h / 2, stroke: 6 })}${text(label, { x: cx, y: cy + size * 0.36, size, anchor: 'middle', fill: o.color ?? NAVY })}`
  return o.rotate ? `<g transform="rotate(${o.rotate} ${cx} ${cy})">${body}</g>` : body
}

/* ---------- Склопи and the logo ---------------------------------------------------------------- */

export type Eyes = 'pill' | 'happy' | 'wink' | 'heart' | 'star' | 'wide'
export type Mouth = 'o' | 'smile' | 'grin' | 'laugh'

/** Склопи's head. (cx, cy) is the middle between antenna ball and chin; w is the width across the ears. */
export function robot(o: { cx: number; cy: number; w: number; eyes?: Eyes; mouth?: Mouth; tilt?: number; ink?: string; glow?: number; edge?: boolean }) {
  const { eyes = 'pill', mouth = 'o', tilt = 0, ink = NAVY, glow = 0 } = o
  const k = o.w / 249
  const clip = nextId('head')
  const head = `x="699" y="332" width="189" height="174" rx="18"`
  const L = 744.5
  const R = 842.5
  const n = (d: string, sw = 11) => `<path d="${d}" fill="none" stroke="${NAVY}" stroke-width="${sw}" stroke-linecap="round"/>`
  const eye = (x: number, kind: Eyes) =>
    kind === 'pill'
      ? `<rect x="${x - 11.5}" y="383" width="23" height="50" rx="11.5" fill="${NAVY}"/>`
      : kind === 'happy'
        ? n(`M ${x - 14} 418 Q ${x} 390 ${x + 14} 418`)
        : kind === 'heart'
          ? `<path d="${heartPath(x, 406, 26)}" fill="${ORANGE}" stroke="${NAVY}" stroke-width="5" stroke-linejoin="round"/>`
          : kind === 'star'
            ? `<polygon points="${starPoints(x, 408, 26, 11)}" fill="${YELLOW}" stroke="${NAVY}" stroke-width="5" stroke-linejoin="round"/>`
            : kind === 'wide'
              ? `<circle cx="${x}" cy="404" r="19" fill="${PAPER}" stroke="${NAVY}" stroke-width="7"/><circle cx="${x}" cy="406" r="7" fill="${NAVY}"/>`
              : ''
  const eyesSvg = eyes === 'wink' ? eye(L, 'pill') + n(`M ${R - 14} 418 Q ${R} 390 ${R + 14} 418`) : eye(L, eyes) + eye(R, eyes)
  const tongue = `<path d="M 781 459 Q 793.5 449 806 459 Q 793.5 471 781 459 Z" fill="${ORANGE}"/>`
  const mouthSvg =
    mouth === 'o'
      ? `<circle cx="793.5" cy="445.5" r="21.5" fill="${WOOD_DARK}" stroke="${NAVY}" stroke-width="8"/>`
      : mouth === 'smile'
        ? `<path d="M 766 436 Q 793.5 482 821 436 Z" fill="${NAVY}" stroke="${NAVY}" stroke-width="7" stroke-linejoin="round"/>${tongue}`
        : mouth === 'laugh'
          ? `<path d="M 762 432 H 825 Q 825 486 793.5 486 Q 762 486 762 432 Z" fill="${NAVY}" stroke="${NAVY}" stroke-width="7" stroke-linejoin="round"/><path d="M 776 470 Q 793.5 455 811 470 Q 793.5 482 776 470 Z" fill="${ORANGE}"/>`
          : n('M 772 440 Q 793.5 462 815 440', 9)
  const rays = glow
    ? [0, 40, 80, 100, 140, 180]
        .map((a) => {
          const r = ((a + 180) * Math.PI) / 180
          return `<path d="M ${793.5 + Math.cos(r) * 34} ${276.5 + Math.sin(r) * 34} L ${793.5 + Math.cos(r) * (34 + 26 * glow)} ${276.5 + Math.sin(r) * (34 + 26 * glow)}" stroke="${YELLOW}" stroke-width="8" stroke-linecap="round" opacity="${Math.min(1, glow)}"/>`
        })
        .join('')
    : ''
  // White sticker edge behind the head, so Склопи reads on every background (navy included).
  const edge = `<g fill="${PAPER}" stroke="${PAPER}" stroke-width="34" stroke-linejoin="round">
    <rect x="673" y="386" width="44" height="66" rx="8"/><rect x="870" y="386" width="44" height="66" rx="8"/>
    <line x1="793.5" y1="334" x2="793.5" y2="294"/><circle cx="793.5" cy="276.5" r="20.5"/><rect ${head}/></g>`
  return `<g transform="translate(${o.cx} ${o.cy}) rotate(${tilt}) scale(${k}) translate(-793.5 -383)">
    <defs><clipPath id="${clip}"><rect ${head}/></clipPath></defs>
    ${o.edge === false ? '' : edge}
    <rect x="673" y="386" width="44" height="66" rx="8" fill="${WOOD_DARK}" stroke="${ink}" stroke-width="8"/>
    <rect x="870" y="386" width="44" height="66" rx="8" fill="${WOOD_DARK}" stroke="${ink}" stroke-width="8"/>
    <line x1="793.5" y1="334" x2="793.5" y2="294" stroke="${ink}" stroke-width="9"/>
    ${rays}<circle cx="793.5" cy="276.5" r="20.5" fill="${glow ? YELLOW : ORANGE}" stroke="${ink}" stroke-width="8"/>
    <rect ${head} fill="${WOOD}"/>
    <g clip-path="url(#${clip})"><rect x="690" y="494" width="210" height="20" fill="${WOOD_SHADE}"/></g>
    <rect ${head} fill="none" stroke="${ink}" stroke-width="8"/>
    ${eyesSvg}${mouthSvg}
  </g>`
}

/** The SKLOPI wordmark, `width` wide, top-left at (x, y). Letters in `ink`. */
export function logo(x: number, y: number, width: number, ink = PAPER, idPrefix = nextId('logo')) {
  const s = width / 972
  return `<g transform="translate(${x} ${y}) scale(${s}) translate(-186 -246)">${partsToSvg(glyphs(ink, idPrefix).flatMap((g) => g.parts))}</g>`
}
export const LOGO_RATIO = 274 / 972

/** One letter of the wordmark (for animated reveals): index 0..5, drawn in wordmark coordinates. */
export function logoLetter(i: number, ink = PAPER, idPrefix = nextId('ll')) {
  return partsToSvg(glyphs(ink, idPrefix)[i].parts)
}

/* ---------- backgrounds ---------------------------------------------------------------------- */

export function bg(w: number, h: number, color: string, deco: 'circles' | 'dots' | 'none' = 'circles') {
  const tint = color === NAVY ? NAVY2 : color === PAPER ? '#E4E2DC' : '#000'
  const op = color === NAVY || color === PAPER ? 1 : 0.08
  let out = `<rect width="${w}" height="${h}" fill="${color}"/>`
  if (deco === 'circles')
    out += circle(w * 0.08, h * 0.12, w * 0.32, tint, op) + circle(w * 0.95, h * 0.9, w * 0.45, tint, op) + circle(w * 0.88, h * 0.08, w * 0.12, tint, op)
  if (deco === 'dots') {
    let dots = ''
    for (let yy = 40; yy < h; yy += 60) for (let xx = 40; xx < w; xx += 60) dots += `<circle cx="${xx}" cy="${yy}" r="4" fill="${tint}" opacity="${op}"/>`
    out += dots
  }
  return out
}

/** Text colour that is allowed on a background (orange/teal/yellow text only on navy). */
export const inkOn = (bgColor: string) => (bgColor === NAVY ? PAPER : NAVY)
export const accentOn = (bgColor: string) => (bgColor === NAVY ? YELLOW : NAVY)

export const THEMES: Record<string, string> = { navy: NAVY, orange: ORANGE, yellow: YELLOW, teal: TEAL, paper: PAPER }
export const THEME_OPTIONS = [
  { value: 'navy', label: 'Navy / Темно сина' },
  { value: 'orange', label: 'Orange / Портокалова' },
  { value: 'yellow', label: 'Yellow / Жолта' },
  { value: 'teal', label: 'Teal / Тиркизна' },
  { value: 'paper', label: 'Light / Светла' },
]

/* ---------- easing (reels) ------------------------------------------------------------------- */

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
export const prog = (t: number, start: number, dur: number) => clamp01((t - start) / dur)
export const easeOut = (p: number) => 1 - Math.pow(1 - p, 3)
export const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2)
export const backOut = (p: number) => {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2)
}
