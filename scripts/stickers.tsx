/**
 * Builds the SKLOPI text stickers (achievement badges, word stickers, packaging, Viber pack) as
 * SVG and renders them with headless Chrome, so the Macedonian text uses the site's own font
 * (Fira Sans Extra Condensed 800) and is always spelled exactly.
 *   pnpm stickers            → docs/brand/stickers/{svg,print,digital}/
 *
 * print/   transparent PNG, longest side 2400 px (8 cm at 760 dpi); the white edge is the cut line
 * digital/ 512×512 transparent PNG + WebP (Viber, WhatsApp, Instagram)
 * svg/     the source art (needs the two Google fonts installed to show the text)
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { chromium } from '@playwright/test'
import { createElement, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import sharp from 'sharp'

import { glyphs, NAVY, ORANGE, PAPER, partsToSvg, WOOD, WOOD_DARK, WOOD_SHADE } from '../src/components/brand/logo-art'
import { Box, Bulb, Catapult, Gear, gearPath, Marble, Rocket, Wrench } from '../src/components/illustrations/shapes'

const YELLOW = '#FFD166'
const TEAL = '#00B4DB'
const NAVY2 = '#1E3550'
const FONT = "'Fira Sans Extra Condensed', 'Arial Narrow', sans-serif"
const OUT = 'docs/brand/stickers'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
let uid = 0
const nextId = (p: string) => `${p}${++uid}`

/* ---------- building blocks ---------------------------------------------------------------- */

type TextOpts = {
  x?: number
  y?: number
  size: number
  fill?: string
  outline?: number // navy outline, as a fraction of the font size
  shadow?: number // hard shadow offset, as a fraction of the font size
  shadowColor?: string
  anchor?: 'start' | 'middle' | 'end'
  fit?: number // squeeze to this width if the estimate is wider
  rotate?: number
  spacing?: number
}

function text(s: string, o: TextOpts): string {
  const { x = 0, y = 0, size, fill = NAVY, outline = 0, shadow = 0, shadowColor = NAVY, anchor = 'middle' } = o
  const estimate = s.length * size * 0.52
  const fit = o.fit && estimate > o.fit ? ` textLength="${o.fit}" lengthAdjust="spacingAndGlyphs"` : ''
  const common = `x="${x}" y="${y}" font-family="${FONT}" font-weight="800" font-size="${size}" text-anchor="${anchor}" letter-spacing="${o.spacing ?? 0}"${fit}`
  const sw = outline * size
  const stroke = (c: string) => (sw ? ` stroke="${c}" stroke-width="${sw}" stroke-linejoin="round" paint-order="stroke"` : '')
  let out = ''
  if (shadow)
    out += `<text ${common} transform="translate(${shadow * size} ${shadow * size})" fill="${shadowColor}"${stroke(shadowColor)}>${esc(s)}</text>`
  out += `<text ${common} fill="${fill}"${stroke(NAVY)}>${esc(s)}</text>`
  return o.rotate ? `<g transform="rotate(${o.rotate} ${x} ${y})">${out}</g>` : out
}

/** Text along the top (reading outward) or bottom (reading inward) of a circle. */
function arcText(s: string, o: { cx: number; cy: number; r: number; size: number; fill?: string; bottom?: boolean }) {
  const id = nextId('arc')
  const { cx, cy, r } = o
  const d = o.bottom ? `M ${cx - r} ${cy} A ${r} ${r} 0 0 0 ${cx + r} ${cy}` : `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`
  return `<path id="${id}" d="${d}" fill="none"/><text font-family="${FONT}" font-weight="800" font-size="${o.size}" fill="${o.fill ?? NAVY}" letter-spacing="${o.size * 0.08}"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${esc(s)}</textPath></text>`
}

/** A site illustration placed in a box. */
function illus<T extends object>(Cmp: ComponentType<T>, props: T, x: number, y: number, w: number, h: number, rotate = 0) {
  const markup = renderToStaticMarkup(createElement(Cmp, props))
    .replaceAll('var(--ink, #0D1B2A)', NAVY)
    .replace(/ data-[a-z-]+(="[^"]*")?/g, '')
    .replace(/ (class|aria-hidden|focusable)="[^"]*"/g, '')
    .replace('<svg', `<svg x="${x}" y="${y}" width="${w}" height="${h}" overflow="visible"`)
  return rotate ? `<g transform="rotate(${rotate} ${x + w / 2} ${y + h / 2})">${markup}</g>` : markup
}

type Eyes = 'pill' | 'happy' | 'wink' | 'heart' | 'star'
type Mouth = 'o' | 'smile' | 'grin'

function heartPath(x: number, y: number, s: number) {
  return `M ${x} ${y + 0.55 * s} C ${x - 0.95 * s} ${y - 0.1 * s} ${x - 0.6 * s} ${y - 0.95 * s} ${x} ${y - 0.4 * s} C ${x + 0.6 * s} ${y - 0.95 * s} ${x + 0.95 * s} ${y - 0.1 * s} ${x} ${y + 0.55 * s} Z`
}

function starPoints(cx: number, cy: number, ro: number, ri: number, n = 5, rot = -90) {
  const pts: string[] = []
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? ri : ro
    const a = ((rot + (i * 180) / n) * Math.PI) / 180
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`)
  }
  return pts.join(' ')
}

/**
 * Склопи's head, from the logo art, with a choice of eyes and mouth. `w` is the width across
 * the ears; (cx, cy) is the middle between the antenna ball and the chin.
 */
function robot(o: { cx: number; cy: number; w: number; eyes?: Eyes; mouth?: Mouth; tilt?: number; ink?: string }) {
  const { eyes = 'pill', mouth = 'o', tilt = 0, ink = NAVY } = o
  const k = o.w / 249
  const clip = nextId('head')
  const head = `x="699" y="332" width="189" height="174" rx="18"`
  const eye = (cx: number, kind: Eyes) => {
    if (kind === 'pill') return `<rect x="${cx - 11.5}" y="383" width="23" height="50" rx="11.5" fill="${NAVY}"/>`
    if (kind === 'happy')
      return `<path d="M ${cx - 14} 418 Q ${cx} 390 ${cx + 14} 418" fill="none" stroke="${NAVY}" stroke-width="11" stroke-linecap="round"/>`
    if (kind === 'heart') return `<path d="${heartPath(cx, 406, 26)}" fill="${ORANGE}" stroke="${NAVY}" stroke-width="5" stroke-linejoin="round"/>`
    if (kind === 'star')
      return `<polygon points="${starPoints(cx, 408, 26, 11)}" fill="${YELLOW}" stroke="${NAVY}" stroke-width="5" stroke-linejoin="round"/>`
    return ''
  }
  const eyesSvg =
    eyes === 'wink' ? eye(744.5, 'pill') + eye(842.5, 'happy') : eye(744.5, eyes) + eye(842.5, eyes)
  const mouthSvg =
    mouth === 'o'
      ? `<circle cx="793.5" cy="445.5" r="21.5" fill="${WOOD_DARK}" stroke="${NAVY}" stroke-width="8"/>`
      : mouth === 'smile'
        ? `<path d="M 766 436 Q 793.5 482 821 436 Z" fill="${NAVY}" stroke="${NAVY}" stroke-width="7" stroke-linejoin="round"/><path d="M 781 457 Q 793.5 447 806 457 Q 793.5 468 781 457 Z" fill="${ORANGE}"/>`
        : `<path d="M 772 440 Q 793.5 462 815 440" fill="none" stroke="${NAVY}" stroke-width="9" stroke-linecap="round"/>`
  return `<g transform="translate(${o.cx} ${o.cy}) rotate(${tilt}) scale(${k}) translate(-793.5 -383)">
    <defs><clipPath id="${clip}"><rect ${head}/></clipPath></defs>
    <rect x="673" y="386" width="44" height="66" rx="8" fill="${WOOD_DARK}" stroke="${ink}" stroke-width="8"/>
    <rect x="870" y="386" width="44" height="66" rx="8" fill="${WOOD_DARK}" stroke="${ink}" stroke-width="8"/>
    <line x1="793.5" y1="334" x2="793.5" y2="294" stroke="${ink}" stroke-width="9"/>
    <circle cx="793.5" cy="276.5" r="20.5" fill="${ORANGE}" stroke="${ink}" stroke-width="8"/>
    <rect ${head} fill="${WOOD}"/>
    <g clip-path="url(#${clip})"><rect x="690" y="494" width="210" height="20" fill="${WOOD_SHADE}"/></g>
    <rect ${head} fill="none" stroke="${ink}" stroke-width="8"/>
    ${eyesSvg}${mouthSvg}
  </g>`
}

function gear(cx: number, cy: number, r: number, fill: string, stroke = NAVY, teeth = 8) {
  return `<path d="${gearPath(cx, cy, r, r * 0.76, teeth)}" fill="${fill}" stroke="${stroke}" stroke-width="${r * 0.14}" stroke-linejoin="round"/><circle cx="${cx}" cy="${cy}" r="${r * 0.3}" fill="${PAPER}" stroke="${stroke}" stroke-width="${r * 0.12}"/>`
}

function sparkle(cx: number, cy: number, s: number, fill = YELLOW) {
  const d = `M ${cx} ${cy - s} Q ${cx + s * 0.18} ${cy - s * 0.18} ${cx + s} ${cy} Q ${cx + s * 0.18} ${cy + s * 0.18} ${cx} ${cy + s} Q ${cx - s * 0.18} ${cy + s * 0.18} ${cx - s} ${cy} Q ${cx - s * 0.18} ${cy - s * 0.18} ${cx} ${cy - s} Z`
  return `<path d="${d}" fill="${fill}" stroke="${NAVY}" stroke-width="${s * 0.16}" stroke-linejoin="round"/>`
}

const shape = {
  circle: (fill: string, stroke: string, dx = 0, dy = 0) =>
    `<circle cx="${500 + dx}" cy="${500 + dy}" r="380" fill="${fill}" stroke="${stroke}" stroke-width="14"/>`,
  shield: (fill: string, stroke: string, dx = 0, dy = 0) =>
    `<path transform="translate(${dx} ${dy})" d="M500 95 L860 205 L860 510 C860 755 690 880 500 945 C310 880 140 755 140 510 L140 205 Z" fill="${fill}" stroke="${stroke}" stroke-width="14" stroke-linejoin="round"/>`,
  burst: (fill: string, stroke: string, dx = 0, dy = 0) =>
    `<polygon points="${starPoints(500 + dx, 500 + dy, 410, 372, 22)}" fill="${fill}" stroke="${stroke}" stroke-width="14" stroke-linejoin="round"/>`,
}

function ribbon(label: string, o: { cy: number; w?: number; color: string; size?: number }) {
  const { cy, color } = o
  const w = o.w ?? 760
  const h = 150
  const L = 500 - w / 2
  const R = 500 + w / 2
  const top = cy - h / 2 + 42
  const bot = cy + h / 2 + 42
  const tail = (x0: number, dir: 1 | -1) =>
    `<polygon points="${x0 - dir * 95},${top} ${x0 + dir * 40},${top} ${x0 + dir * 40},${bot} ${x0 - dir * 95},${bot} ${x0 - dir * 55},${(top + bot) / 2}" fill="${NAVY2}" stroke="${NAVY}" stroke-width="12" stroke-linejoin="round"/>`
  const size = o.size ?? 108
  return `${tail(L, 1)}${tail(R, -1)}
    <rect x="${L}" y="${cy - h / 2}" width="${w}" height="${h}" rx="16" fill="${color}" stroke="${NAVY}" stroke-width="12"/>
    ${text(label, { x: 500, y: cy + size * 0.36, size, fit: w - 90 })}`
}

type BadgeOpts = {
  shape: keyof typeof shape
  color: string
  ring?: string
  shadow?: string
  arc?: string
  arcColor?: string
  ribbon?: string
  ribbonColor?: string
  icon: string
}

function badge(o: BadgeOpts) {
  const ring = o.ring ?? NAVY
  const inner =
    o.shape === 'circle'
      ? `<circle cx="500" cy="500" r="338" fill="none" stroke="${ring}" stroke-width="7" stroke-dasharray="1 24" stroke-linecap="round"/>`
      : o.shape === 'burst'
        ? `<circle cx="500" cy="500" r="330" fill="none" stroke="${ring}" stroke-width="7" stroke-dasharray="1 24" stroke-linecap="round"/>`
        : `<path d="M500 150 L805 245 L805 510 C805 720 660 830 500 885 C340 830 195 720 195 510 L195 245 Z" fill="none" stroke="${ring}" stroke-width="7" stroke-dasharray="1 24" stroke-linecap="round"/>`
  return `${shape[o.shape](o.shadow ?? NAVY, o.shadow ?? NAVY, 18, 18)}
    ${shape[o.shape](o.color, NAVY)}
    ${inner}
    ${o.arc ? arcText(o.arc, { cx: 500, cy: 500, r: 238, size: 92, fill: o.arcColor }) : ''}
    ${o.icon}
    ${o.ribbon ? ribbon(o.ribbon, { cy: 800, color: o.ribbonColor ?? ORANGE }) : ''}`
}

/* ---------- small drawings that the site does not have ------------------------------------ */

function racingCar(x: number, y: number, s: number) {
  // side view, 400 × 200 at s = 1, origin top-left
  const t = (v: number) => v * s
  return `<g transform="translate(${x} ${y})">
    <path d="M${t(-60)} ${t(70)} H${t(-10)} M${t(-90)} ${t(110)} H${t(-20)} M${t(-60)} ${t(150)} H${t(-10)}" stroke="${NAVY}" stroke-width="${t(14)}" stroke-linecap="round"/>
    <path d="M${t(10)} ${t(150)} L${t(30)} ${t(90)} L${t(150)} ${t(80)} L${t(200)} ${t(30)} L${t(290)} ${t(30)} L${t(320)} ${t(85)} L${t(390)} ${t(100)} L${t(395)} ${t(150)} Z" fill="${WOOD}" stroke="${NAVY}" stroke-width="${t(12)}" stroke-linejoin="round"/>
    <path d="M${t(205)} ${t(45)} L${t(280)} ${t(45)} L${t(300)} ${t(82)} L${t(185)} ${t(82)} Z" fill="${TEAL}" stroke="${NAVY}" stroke-width="${t(9)}" stroke-linejoin="round"/>
    <path d="M${t(30)} ${t(118)} H${t(390)}" stroke="${ORANGE}" stroke-width="${t(16)}"/>
    <circle cx="${t(95)}" cy="${t(155)}" r="${t(48)}" fill="${NAVY}"/><circle cx="${t(95)}" cy="${t(155)}" r="${t(18)}" fill="${PAPER}"/>
    <circle cx="${t(315)}" cy="${t(155)}" r="${t(48)}" fill="${NAVY}"/><circle cx="${t(315)}" cy="${t(155)}" r="${t(18)}" fill="${PAPER}"/>
  </g>`
}

function hydraulicArm(x: number, y: number, s: number) {
  const t = (v: number) => v * s
  return `<g transform="translate(${x} ${y})" stroke="${NAVY}" stroke-linejoin="round" stroke-linecap="round">
    <rect x="${t(40)}" y="${t(300)}" width="${t(260)}" height="${t(60)}" rx="${t(10)}" fill="${WOOD_DARK}" stroke-width="${t(12)}"/>
    <rect x="${t(140)}" y="${t(150)}" width="${t(56)}" height="${t(170)}" rx="${t(12)}" fill="${WOOD}" stroke-width="${t(12)}" transform="rotate(-12 ${t(168)} ${t(300)})"/>
    <rect x="${t(150)}" y="${t(80)}" width="${t(200)}" height="${t(52)}" rx="${t(12)}" fill="${WOOD}" stroke-width="${t(12)}" transform="rotate(18 ${t(160)} ${t(106)})"/>
    <circle cx="${t(160)}" cy="${t(112)}" r="${t(20)}" fill="${ORANGE}" stroke-width="${t(10)}"/>
    <path d="M${t(330)} ${t(150)} l${t(36)} ${t(42)} M${t(330)} ${t(150)} l${t(-8)} ${t(56)}" fill="none" stroke-width="${t(16)}"/>
    <rect x="${t(222)}" y="${t(190)}" width="${t(44)}" height="${t(110)}" rx="${t(8)}" fill="${TEAL}" stroke-width="${t(10)}"/>
    <path d="M${t(244)} ${t(190)} V${t(150)} M${t(226)} ${t(150)} H${t(262)}" fill="none" stroke-width="${t(10)}"/>
  </g>`
}

function truck(x: number, y: number, s: number) {
  const t = (v: number) => v * s
  return `<g transform="translate(${x} ${y})" stroke="${NAVY}" stroke-linejoin="round" stroke-linecap="round">
    <path d="M${t(-70)} ${t(60)} H${t(-20)} M${t(-90)} ${t(100)} H${t(-25)} M${t(-70)} ${t(140)} H${t(-20)}" stroke-width="${t(13)}"/>
    <rect x="${t(0)}" y="${t(20)}" width="${t(230)}" height="${t(150)}" rx="${t(12)}" fill="${ORANGE}" stroke-width="${t(12)}"/>
    <path d="M${t(230)} ${t(60)} H${t(305)} L${t(350)} ${t(115)} V${t(170)} H${t(230)} Z" fill="${YELLOW}" stroke-width="${t(12)}"/>
    <path d="M${t(250)} ${t(78)} H${t(298)} L${t(325)} ${t(115)} H${t(250)} Z" fill="${TEAL}" stroke-width="${t(8)}"/>
    <circle cx="${t(70)}" cy="${t(178)}" r="${t(36)}" fill="${NAVY}"/><circle cx="${t(70)}" cy="${t(178)}" r="${t(13)}" fill="${PAPER}" stroke="none"/>
    <circle cx="${t(285)}" cy="${t(178)}" r="${t(36)}" fill="${NAVY}"/><circle cx="${t(285)}" cy="${t(178)}" r="${t(13)}" fill="${PAPER}" stroke="none"/>
  </g>`
}

function check(cx: number, cy: number, r: number) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${TEAL}" stroke="${NAVY}" stroke-width="${r * 0.14}"/><path d="M ${cx - r * 0.45} ${cy + r * 0.02} L ${cx - r * 0.1} ${cy + r * 0.36} L ${cx + r * 0.5} ${cy - r * 0.34}" fill="none" stroke="${NAVY}" stroke-width="${r * 0.22}" stroke-linecap="round" stroke-linejoin="round"/>`
}

function heart(cx: number, cy: number, s: number, fill = ORANGE) {
  return `<path d="${heartPath(cx, cy, s)}" fill="${fill}" stroke="${NAVY}" stroke-width="${s * 0.16}" stroke-linejoin="round"/>`
}

/* ---------- the sticker list --------------------------------------------------------------- */

type Sticker = { id: string; group: string; label: string; svg: string }
const stickers: Sticker[] = []
const add = (group: string, id: string, label: string, svg: string) => stickers.push({ group, id, label, svg })

// Group 2 · achievement badges
const B = '2-badges'
add(B, '2-01-go-sklopiv', 'Го склопив!', badge({
  shape: 'circle', color: YELLOW, ribbon: 'ГО СКЛОПИВ!',
  icon: robot({ cx: 500, cy: 455, w: 420, eyes: 'happy', mouth: 'smile' }) + sparkle(255, 300, 42, PAPER) + sparkle(760, 330, 34, ORANGE) + sparkle(735, 560, 26, PAPER),
}))
const engineerIcon =
  illus(Gear, { fill: YELLOW }, 330, 255, 330, 330) + illus(Wrench, {}, 400, 230, 300, 300, 35)
add(B, '2-02-mal-inzhener', 'Мал инженер', badge({ shape: 'shield', color: TEAL, ribbon: 'МАЛ ИНЖЕНЕР', icon: engineerIcon }))
add(B, '2-03-mala-inzhenerka', 'Мала инженерка', badge({ shape: 'shield', color: YELLOW, ribbon: 'МАЛА ИНЖЕНЕРКА', ribbonColor: TEAL, icon: engineerIcon }))
add(B, '2-04-katapulti', 'Мајстор на катапулти', badge({
  shape: 'circle', color: ORANGE, arc: 'МАЈСТОР НА', ribbon: 'КАТАПУЛТИ', ribbonColor: YELLOW,
  icon: illus(Catapult, {}, 300, 330, 400, 320),
}))
add(B, '2-05-brz-trkach', 'Брз тркач', badge({
  shape: 'circle', color: TEAL, arc: 'НАЈБРЗ', ribbon: 'ТРКАЧ', ribbonColor: YELLOW,
  icon: racingCar(330, 430, 0.95),
}))
add(B, '2-06-hidraulika', 'Херој на хидрауликата', badge({
  shape: 'circle', color: YELLOW, arc: 'ХЕРОЈ НА', ribbon: 'ХИДРАУЛИКАТА', ribbonColor: TEAL,
  icon: hydraulicArm(320, 300, 1),
}))
add(B, '2-07-zapchanici', 'Мајстор на запчаници', badge({
  shape: 'circle', color: TEAL, arc: 'МАЈСТОР НА', ribbon: 'ЗАПЧАНИЦИ',
  icon: gear(420, 520, 125, YELLOW, NAVY, 10) + gear(590, 440, 85, ORANGE, NAVY, 8),
}))
for (const n of [1, 2, 3]) {
  const gears = [0, 1, 2].map((i) => gear(355 + i * 145, 700, 56, i < n ? YELLOW : NAVY2, i < n ? NAVY : PAPER, 8)).join('')
  add(B, `2-0${7 + n}-nivo-${n}`, `Ниво ${n}`, badge({
    shape: 'circle', color: NAVY, ring: PAPER, shadow: ORANGE, arc: 'НИВО', arcColor: PAPER,
    icon: text(String(n), { x: 500, y: 600, size: 330, fill: YELLOW, outline: 0.05 }) + gears,
  }))
}
add(B, '2-11-prva-kutija', 'Прва кутија!', badge({
  shape: 'circle', color: ORANGE, ribbon: 'ПРВА КУТИЈА!', ribbonColor: YELLOW,
  icon: illus(Box, { open: true }, 300, 210, 400, 400),
}))
add(B, '2-12-bez-pomosh', 'Склопено без помош!', badge({
  shape: 'burst', color: YELLOW, arc: 'СКЛОПЕНО', ribbon: 'БЕЗ ПОМОШ!', ribbonColor: ORANGE,
  icon: robot({ cx: 500, cy: 525, w: 330, eyes: 'star', mouth: 'smile' }),
}))
for (const [i, who, color, rib] of [
  [13, 'МАМА', TEAL, YELLOW],
  [14, 'ТАТО', ORANGE, YELLOW],
] as const) {
  add(B, `2-${i}-so-${who === 'МАМА' ? 'mama' : 'tato'}`, `Склопено со ${who.toLowerCase()}`, badge({
    shape: 'circle', color, arc: 'СКЛОПЕНО', ribbon: `СО ${who}`, ribbonColor: rib,
    icon: robot({ cx: 470, cy: 525, w: 320, eyes: 'heart', mouth: 'smile', tilt: -6 }) + heart(665, 430, 52) + heart(720, 560, 34, PAPER),
  }))
}

// Group 5 · word stickers
const W = '5-words'
const word = (s: string, fill: string, rotate: number, extra = '', behind = '') =>
  `<g transform="rotate(${rotate})">${behind}${text(s, { size: 300, fill, outline: 0.13, shadow: 0.045 })}${extra}</g>`
add(W, '5-01-gradi', 'ГРАДИ', word('ГРАДИ', ORANGE, -4, '', illus(Gear, { fill: YELLOW }, 250, -330, 210, 210, 15)))
add(W, '5-02-istrazhuvaj', 'ИСТРАЖУВАЈ', word('ИСТРАЖУВАЈ', TEAL, -3, illus(Rocket, {}, 690, -500, 300, 300, 30)))
add(W, '5-03-sozdavaj', 'СОЗДАВАЈ', word('СОЗДАВАЈ', YELLOW, 3, sparkle(560, -250, 55, ORANGE) + sparkle(-600, -60, 38, TEAL) + sparkle(640, -40, 30, PAPER)))
{
  // СКЛОПИ in Cyrillic, with Склопи's head as the О, like the logo
  const cap = 0.69 * 300
  const k = cap / 188
  const half = (249 * k) / 2
  const letters = (s: string, x: number, anchor: 'start' | 'end') =>
    text(s, { x, size: 300, fill: NAVY, anchor, shadow: 0.05, shadowColor: ORANGE })
  add(W, '5-04-sklopi', 'СКЛОПИ', `<g transform="rotate(-3)">${letters('СКЛ', -half - 6, 'end')}${robot({ cx: 0, cy: -130 * k, w: 249 * k, eyes: 'pill', mouth: 'o' })}${letters('ПИ', half + 6, 'start')}</g>`)
}
{
  const rays = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 + 0.3
    const [rx, ry, cy] = [430, 250, -105]
    return `<path d="M ${(Math.cos(a) * rx).toFixed(1)} ${(cy + Math.sin(a) * ry).toFixed(1)} L ${(Math.cos(a) * rx * 1.22).toFixed(1)} ${(cy + Math.sin(a) * ry * 1.3).toFixed(1)}" stroke="${NAVY}" stroke-width="24" stroke-linecap="round"/>`
  }).join('')
  add(W, '5-05-klik', 'КЛИК', `<g transform="rotate(-6)">${rays}${text('КЛИК', { size: 300, fill: ORANGE, outline: 0.13, shadow: 0.045 })}</g>`)
}
add(W, '5-06-genijalec', 'ГЕНИЈАЛЕЦ', word('ГЕНИЈАЛЕЦ', YELLOW, -2, illus(Bulb, {}, 560, -560, 340, 340, 14)))
add(W, '5-07-shizik', 'ШИЗИК', word('ШИЗИК', TEAL, -7,
  sparkle(430, -250, 50, YELLOW) + sparkle(-440, -270, 36, ORANGE) +
  `<path d="M 470 -40 l 40 -30 l -10 45 l 45 -25" fill="none" stroke="${NAVY}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="M -520 -120 q 30 -40 60 0 t 60 0" fill="none" stroke="${NAVY}" stroke-width="18" stroke-linecap="round"/>`))

// Group 7 · packaging
const P = '7-packaging'
add(P, '7-01-genijalci-vnatre', 'Внимавај: генијалци внатре!', `
  ${shape.burst(NAVY, NAVY, 18, 18)}${shape.burst(ORANGE, NAVY)}
  <circle cx="500" cy="500" r="330" fill="none" stroke="${NAVY}" stroke-width="7" stroke-dasharray="1 24" stroke-linecap="round"/>
  ${arcText('ВНИМАВАЈ!', { cx: 500, cy: 500, r: 232, size: 92 })}
  ${arcText('ГЕНИЈАЛЦИ ВНАТРЕ', { cx: 500, cy: 500, r: 300, size: 74, bottom: true })}
  ${illus(Bulb, {}, 340, 330, 320, 320)}`)
add(P, '7-02-vi-blagodarime', 'Ви благодариме!', `
  ${heart(250, 230, 60)}${heart(760, 200, 44, YELLOW)}${heart(800, 360, 30, TEAL)}
  ${robot({ cx: 500, cy: 330, w: 430, eyes: 'heart', mouth: 'smile' })}
  <rect x="90" y="560" width="820" height="200" rx="100" fill="${ORANGE}" transform="translate(16 16)"/>
  <rect x="90" y="560" width="820" height="200" rx="100" fill="${NAVY}" stroke="${NAVY}" stroke-width="14"/>
  ${text('ВИ БЛАГОДАРИМЕ!', { x: 500, y: 705, size: 130, fill: PAPER, fit: 700 })}`)
add(P, '7-03-otvori-me', 'Отвори ме!', `
  <rect x="80" y="300" width="840" height="300" rx="70" fill="${NAVY}" transform="translate(16 16)"/>
  <rect x="80" y="300" width="840" height="300" rx="70" fill="${YELLOW}" stroke="${NAVY}" stroke-width="14"/>
  <line x1="120" y1="560" x2="880" y2="560" stroke="${NAVY}" stroke-width="6" stroke-dasharray="18 16" opacity="0.5"/>
  ${text('ОТВОРИ МЕ!', { x: 405, y: 505, size: 150, fit: 560 })}
  <path d="M 745 515 L 845 415 M 845 415 H 775 M 845 415 V 485" fill="none" stroke="${NAVY}" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>`)
add(P, '7-04-drven-komplet', 'Дрвен комплет · 6–12 год.', (() => {
  const logo = glyphs(PAPER, 'lbl').flatMap((g) => g.parts)
  // logo-art coordinates: wordmark box x 186..1158, y 246..520 → fit 620 wide
  const s = 620 / 972
  return `
  <rect x="60" y="200" width="880" height="560" rx="50" fill="${ORANGE}" transform="translate(16 16)"/>
  <rect x="60" y="200" width="880" height="560" rx="50" fill="${NAVY}" stroke="${NAVY}" stroke-width="14"/>
  <g transform="translate(${500 - 310} 250) scale(${s}) translate(-186 -246)">${partsToSvg(logo)}</g>
  ${text('ДРВЕН КОМПЛЕТ ЗА ГРАДЕЊЕ', { x: 500, y: 560, size: 70, fill: PAPER, fit: 760, spacing: 2 })}
  ${text('6–12 ГОД.', { x: 500, y: 690, size: 110, fill: YELLOW })}`
})())
add(P, '7-05-serija', 'Серија №', `
  <rect x="80" y="330" width="840" height="300" rx="40" fill="${NAVY}" transform="translate(16 16)"/>
  <rect x="80" y="330" width="840" height="300" rx="40" fill="${PAPER}" stroke="${NAVY}" stroke-width="14"/>
  ${gear(190, 480, 62, YELLOW)}
  ${text('СЕРИЈА №', { x: 285, y: 525, size: 120, anchor: 'start' })}
  <line x1="640" y1="535" x2="870" y2="535" stroke="${NAVY}" stroke-width="8" stroke-linecap="round"/>`)
add(P, '7-06-podarok', 'Подарок: За / Од', `
  <path transform="translate(16 16)" d="M 230 220 H 900 a 40 40 0 0 1 40 40 V 740 a 40 40 0 0 1 -40 40 H 230 L 70 500 Z" fill="${NAVY}" stroke="${NAVY}" stroke-width="14" stroke-linejoin="round"/>
  <path d="M 230 220 H 900 a 40 40 0 0 1 40 40 V 740 a 40 40 0 0 1 -40 40 H 230 L 70 500 Z" fill="${YELLOW}" stroke="${NAVY}" stroke-width="14" stroke-linejoin="round"/>
  <circle cx="190" cy="500" r="34" fill="${PAPER}" stroke="${NAVY}" stroke-width="12"/>
  ${text('ПОДАРОК', { x: 300, y: 350, size: 100, anchor: 'start' })}
  ${text('ЗА:', { x: 300, y: 520, size: 90, anchor: 'start' })}<line x1="420" y1="525" x2="880" y2="525" stroke="${NAVY}" stroke-width="7" stroke-linecap="round"/>
  ${text('ОД:', { x: 300, y: 680, size: 90, anchor: 'start' })}<line x1="420" y1="685" x2="880" y2="685" stroke="${NAVY}" stroke-width="7" stroke-linecap="round"/>
  ${robot({ cx: 800, cy: 330, w: 170, eyes: 'happy', mouth: 'smile', tilt: 10 })}`)

// Group 8 · Viber / Instagram pack (Склопи's head + speech bubble)
const V = '8-reactions'
function reaction(say: string, eyes: Eyes, mouth: Mouth, prop = '', size = 120) {
  return `
    <path d="M 460 120 H 900 a 70 70 0 0 1 70 70 V 330 a 70 70 0 0 1 -70 70 H 600 L 470 470 L 500 400 H 460 a 70 70 0 0 1 -70 -70 V 190 a 70 70 0 0 1 70 -70 Z" fill="${NAVY}" transform="translate(12 12)"/>
    <path d="M 460 120 H 900 a 70 70 0 0 1 70 70 V 330 a 70 70 0 0 1 -70 70 H 600 L 470 470 L 500 400 H 460 a 70 70 0 0 1 -70 -70 V 190 a 70 70 0 0 1 70 -70 Z" fill="${PAPER}" stroke="${NAVY}" stroke-width="14" stroke-linejoin="round"/>
    ${text(say, { x: 680, y: 260 + size * 0.36, size, fit: 500 })}
    ${robot({ cx: 290, cy: 600, w: 440, eyes, mouth, tilt: -4 })}
    ${prop}`
}
add(V, '8-01-zdravo', 'Здраво!', reaction('ЗДРАВО!', 'happy', 'smile',
  `<path d="M 540 560 q 40 30 0 70 M 590 530 q 60 55 0 130" fill="none" stroke="${NAVY}" stroke-width="18" stroke-linecap="round"/>`))
add(V, '8-02-narachano', 'Нарачано!', reaction('НАРАЧАНО!', 'pill', 'smile', check(560, 760, 90)))
add(V, '8-03-se-pakuva', 'Се пакува...', reaction('СЕ ПАКУВА...', 'pill', 'o', illus(Box, { open: false }, 500, 560, 300, 300), 104))
add(V, '8-04-na-pat-e', 'На пат е!', reaction('НА ПАТ Е!', 'happy', 'smile', truck(560, 700, 0.95)))
add(V, '8-05-stigna', 'Стигна!', reaction('СТИГНА!', 'star', 'smile', illus(Box, { open: true }, 500, 520, 330, 330)))
add(V, '8-06-blagodaram', 'Благодарам!', reaction('БЛАГОДАРАМ!', 'heart', 'smile', heart(580, 640, 56) + heart(660, 770, 38, YELLOW) + heart(540, 830, 28, TEAL), 112))
add(V, '8-07-ok', 'OK', reaction('OK', 'wink', 'smile', sparkle(590, 600, 40, YELLOW), 200))
add(V, '8-08-super', 'Супер!', reaction('СУПЕР!', 'star', 'smile', sparkle(580, 600, 50, YELLOW) + sparkle(640, 760, 34, ORANGE) + sparkle(540, 850, 26, TEAL)))

// unused imports would fail lint; Marble is kept for future stickers
void Marble

/* ---------- rendering ---------------------------------------------------------------------- */

const CUT = 26 // white die-cut border, in sticker units
const filter = `<filter id="cut" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">
  <feMorphology in="SourceAlpha" operator="dilate" radius="${CUT * 0.7}" result="d"/>
  <feGaussianBlur in="d" stdDeviation="${CUT * 0.35}" result="b"/>
  <feComponentTransfer in="b" result="m"><feFuncA type="linear" slope="12" intercept="-1.5"/></feComponentTransfer>
  <feFlood flood-color="#FFFFFF"/><feComposite in2="m" operator="in" result="w"/>
  <feMerge><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>`

function svgDoc(s: Sticker) {
  return `<svg xmlns="http://www.w3.org/2000/svg" id="s" viewBox="0 0 1000 1000"><defs>${filter}</defs><g filter="url(#cut)"><g id="c">${s.svg}</g></g></svg>`
}

async function main() {
  for (const d of ['svg', 'print', 'digital']) mkdirSync(path.join(OUT, d), { recursive: true })
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 2600, height: 2600 } })
  await page.setContent(
    `<!doctype html><html><head><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Fira+Sans+Extra+Condensed:wght@800&display=block" rel="stylesheet"><style>html,body{margin:0;background:transparent}svg{display:block}</style></head><body><div id="host"></div><span style="font-family:'Fira Sans Extra Condensed';font-weight:800">ГРАДИ ЏЅЌЃЉЊ abc</span></body></html>`,
  )
  await page.evaluate(async () => {
    await document.fonts.load("800 100px 'Fira Sans Extra Condensed'", 'ГРАДИ ЏЅЌЃЉЊ OK')
    await document.fonts.ready
  })
  const sheet: { label: string; file: string }[] = []
  for (const s of stickers) {
    const doc = svgDoc(s)
    // Fit the viewBox to the art (plus room for outlines and the white border).
    const box = await page.evaluate((markup) => {
      const host = document.getElementById('host')!
      host.innerHTML = markup
      const svg = host.querySelector('svg')!
      const b = (svg.querySelector('#c') as SVGGElement).getBBox()
      const pad = 70
      const vb = { x: b.x - pad, y: b.y - pad, w: b.width + pad * 2, h: b.height + pad * 2 }
      svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`)
      const scale = 2400 / Math.max(vb.w, vb.h)
      svg.setAttribute('width', String(Math.round(vb.w * scale)))
      svg.setAttribute('height', String(Math.round(vb.h * scale)))
      return vb
    }, doc)
    const final = doc.replace('viewBox="0 0 1000 1000"', `viewBox="${box.x.toFixed(1)} ${box.y.toFixed(1)} ${box.w.toFixed(1)} ${box.h.toFixed(1)}"`)
    writeFileSync(path.join(OUT, 'svg', `${s.id}.svg`), final)
    const png = await page.locator('#host > svg').screenshot({ omitBackground: true })
    const trimmed = await sharp(png).trim({ threshold: 1 }).png().toBuffer()
    const printFile = path.join(OUT, 'print', `${s.id}.png`)
    await sharp(trimmed).extend({ top: 24, bottom: 24, left: 24, right: 24, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(printFile)
    const small = await sharp(trimmed).resize(472, 472, { fit: 'inside' }).png().toBuffer()
    const meta = await sharp(small).metadata()
    const square = sharp(small).extend({
      top: Math.floor((512 - meta.height!) / 2),
      bottom: Math.ceil((512 - meta.height!) / 2),
      left: Math.floor((512 - meta.width!) / 2),
      right: Math.ceil((512 - meta.width!) / 2),
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    await square.clone().png().toFile(path.join(OUT, 'digital', `${s.id}.png`))
    await square.clone().webp({ quality: 90 }).toFile(path.join(OUT, 'digital', `${s.id}.webp`))
    sheet.push({ label: `${s.id}`, file: path.join(OUT, 'digital', `${s.id}.png`) })
    console.log('✓', s.id)
  }
  // Contact sheet on a light grey background, so the white borders show.
  const cols = 6
  const cell = 300
  const rows = Math.ceil(sheet.length / cols)
  const tiles = await Promise.all(
    sheet.map(async (t, i) => ({
      input: await sharp(t.file).resize(cell - 20, cell - 20).png().toBuffer(),
      left: (i % cols) * cell + 10,
      top: Math.floor(i / cols) * cell + 10,
    })),
  )
  await sharp({ create: { width: cols * cell, height: rows * cell, channels: 4, background: '#C9CDD3' } })
    .composite(tiles)
    .png()
    .toFile(path.join(OUT, 'contact-sheet.png'))
  await browser.close()
  console.log(`${stickers.length} stickers`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
