/**
 * The diploma as a bold card, for pictures people share. The printed diploma (src/lib/diploma.ts) is
 * a separate, detailed A4 page; this one repeats what makes it recognisable: corner circles, dotted
 * border, orange shadow, yellow name sticker, medal.
 *
 * Drawn once for two places: the Instagram studio writes real text, the server writes outlines
 * (it has no fonts). The `Pen` is that difference.
 */
import { circle, logo, NAVY, NAVY2, nextId, ORANGE, PAPER, robot, TEAL, YELLOW } from '@/components/admin/studio/art'
import { gearPath } from '@/components/illustrations/shapes'
import { DIPLOMA_TITLE_LABELS, MEDAL_LABELS, type DiplomaTitle, type Medal } from '@/lib/hall'

import { partsToSvg } from './logo-art'
import { MEDAL_BOX, medalParts } from './medal-art'

type Look = { x?: number; y?: number; size: number; fill?: string; font?: 'display' | 'body'; weight?: number }
export type Pen = {
  /** Text centred on x, with y as its baseline. */
  text: (s: string, o: Look) => string
  /** Width of display text. */
  width: (s: string, size: number) => number
}
export type ShareData = { locale: 'mk' | 'en'; name: string; title: DiplomaTitle; medal: Medal | null; winner: boolean }

const WORDS = {
  mk: { bravo: 'БРАВО,', diploma: 'ДИПЛОМА', to: 'се доделува на', as: 'со звањето', month: 'Градба на месецот', line: 'Дрвени комплети за градење' },
  en: { bravo: 'WELL DONE,', diploma: 'DIPLOMA', to: 'awarded to', as: 'with the title of', month: 'Build of the month', line: 'Wooden build-it-yourself kits' },
} as const

const fit = (pen: Pen, s: string, limit: number, max: number) => {
  const w = pen.width(s, max)
  return w <= limit ? max : Math.floor((max * limit) / w)
}
const label = (pen: Pen, s: string, x: number, y: number, size: number, fill: string, max: number) => {
  const k = fit(pen, s, max - 44, size)
  const w = pen.width(s, k) + 44
  return `<rect x="${(x - w / 2).toFixed(1)}" y="${y - 30}" width="${w.toFixed(1)}" height="60" rx="30" fill="${fill}" stroke="${NAVY}" stroke-width="6"/>${pen.text(s, { x, y: y + k * 0.33, size: k })}`
}

export const SHARE_CARD = { w: 860, h: 960 } as const

/** The card itself, 860 × 960 with its top left corner at (0, 0). */
export function shareCard(pen: Pen, d: ShareData): string {
  const t = WORDS[d.locale]
  const { w: W, h: H } = SHARE_CARD
  const id = nextId('sc')
  const size = fit(pen, d.name, 560, 158)
  const nw = Math.max(420, pen.width(d.name, size) + 120)
  const title = DIPLOMA_TITLE_LABELS[d.title][d.locale].toLocaleUpperCase(d.locale)
  const k = 172 / MEDAL_BOX.h
  // Medal winners get the medal; everyone else the same two gears as on the printed diploma.
  const right = d.medal
    ? `<g transform="translate(${(722 - (MEDAL_BOX.w * k) / 2).toFixed(1)} 702) scale(${k.toFixed(4)})">${partsToSvg(medalParts(d.medal))}</g>${label(pen, MEDAL_LABELS[d.medal][d.locale], 716, 896, 42, PAPER, 262)}`
    : ([[690, 836, 74, 10, YELLOW], [782, 742, 46, 8, TEAL]] as const)
        .map(([x, y, r, n, fill]) => `<path d="${gearPath(x, y, r, r * 0.76, n)}" fill="${fill}" stroke="${NAVY}" stroke-width="8" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="${r * 0.3}" fill="${PAPER}" stroke="${NAVY}" stroke-width="7"/>`)
        .join('')
  return `<rect x="22" y="22" width="${W}" height="${H}" rx="46" fill="${ORANGE}"/><rect x="-7" y="-7" width="${W + 14}" height="${H + 14}" rx="52" fill="${NAVY}"/>
    <defs><clipPath id="${id}"><rect width="${W}" height="${H}" rx="46"/></clipPath></defs>
    <g clip-path="url(#${id})"><rect width="${W}" height="${H}" fill="${PAPER}"/>${circle(20, 10, 200, YELLOW)}${circle(W - 10, 0, 150, TEAL)}${circle(W - 20, H - 10, 250, ORANGE)}${circle(0, H, 185, TEAL)}</g>
    <rect x="30" y="30" width="${W - 60}" height="${H - 60}" rx="28" fill="none" stroke="${NAVY}" stroke-width="6" stroke-dasharray="0.1 18" stroke-linecap="round"/>
    ${logo(430 - 125, 62, 250, NAVY)}
    ${pen.text(t.diploma, { x: 437, y: 293, size: 176, fill: ORANGE })}${pen.text(t.diploma, { x: 430, y: 286, size: 176 })}
    ${pen.text(t.to, { x: 430, y: 342, size: 36, font: 'body' })}
    <g transform="rotate(-1.5 430 450)"><rect x="${(430 - nw / 2 + 12).toFixed(1)}" y="384" width="${nw.toFixed(1)}" height="164" rx="38" fill="${NAVY}"/><rect x="${(430 - nw / 2).toFixed(1)}" y="372" width="${nw.toFixed(1)}" height="164" rx="38" fill="${YELLOW}" stroke="${NAVY}" stroke-width="8"/>${pen.text(d.name, { x: 430, y: 452 + size * 0.32, size })}</g>
    ${pen.text(t.as, { x: 430, y: 598, size: 36, font: 'body' })}
    ${pen.text(title, { x: 430, y: 690, size: fit(pen, title, 660, 100) })}
    ${d.winner ? label(pen, t.month, 414, 880, 40, ORANGE, 340) : ''}
    ${robot({ cx: 142, cy: 820, w: 190, eyes: 'happy', mouth: 'smile', edge: false })}${right}`
}

const CONFETTI: [number, number, number, string][] = [
  [110, 500, 30, ORANGE], [960, 480, 60, YELLOW], [1010, 640, 15, ORANGE], [50, 760, 80, PAPER], [1035, 900, -25, TEAL],
  [50, 1230, -30, YELLOW], [1030, 1290, 45, PAPER], [540, 470, 10, PAPER],
]

/** The whole 1080 × 1920 picture a parent shares. */
export function sharePicture(pen: Pen, d: ShareData): string {
  const t = WORDS[d.locale]
  const name = `${d.name.toLocaleUpperCase(d.locale)}!`
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2
    const p = (q: number) => `${(540 + 1700 * Math.cos(q)).toFixed(0)} ${(960 + 1700 * Math.sin(q)).toFixed(0)}`
    return `<path d="M540 960 L${p(a - 0.1)} L${p(a + 0.1)} Z" fill="${NAVY2}"/>`
  }).join('')
  const bits = CONFETTI.map(([x, y, r, fill]) => `<rect x="${x - 15}" y="${y - 8}" width="30" height="16" rx="5" fill="${fill}" stroke="${NAVY}" stroke-width="4" transform="rotate(${r} ${x} ${y})"/>`).join('')
  // One big line; a long name gets a line of its own.
  const one = `${t.bravo} ${name}`
  const size = fit(pen, one, 960, 230)
  const second = fit(pen, name, 960, 190)
  const head = size >= 130
    ? pen.text(one, { x: 540, y: 390, size, fill: YELLOW })
    : pen.text(t.bravo, { x: 540, y: 245, size: 140, fill: PAPER }) + pen.text(name, { x: 540, y: 300 + second * 0.78, size: second, fill: YELLOW })
  return `<rect width="1080" height="1920" fill="${NAVY}"/>${rays}${bits}${head}
    <g transform="translate(97 530) rotate(-3 430 480) scale(1.03)">${shareCard(pen, d)}</g>
    ${logo(540 - 215, 1605, 430, PAPER)}${pen.text(t.line, { x: 540, y: 1795, size: 42, font: 'body', weight: 700, fill: PAPER })}`
}
