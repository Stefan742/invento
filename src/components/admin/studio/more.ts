/**
 * Second set of studio templates (2026-12): three reels with the real boxes, three posts and two
 * stories. Builds come from the Hall of Fame, and only those whose parent agreed to Instagram.
 */
import { partsToSvg } from '@/components/brand/logo-art'
import { MEDAL_BOX, medalParts } from '@/components/brand/medal-art'
import { MEDAL_LABELS, monthKey, type Medal } from '@/lib/hall'

import {
  accentOn, backOut, bg, card, clamp01, easeInOut, easeOut, fitSize, inkOn, logo, NAVY, nextId, ORANGE, PAPER,
  para, pill, prog, robot, sparkle, starPoints, TEAL, text, THEMES, YELLOW,
} from './art'
import { ball, ballAt, CAR, car, carPanel, carWheel, CATAPULT, catapult, catArm, catBase, catSupport, crossPiece, dowel } from './kit-art'
import { footer, kitField, pickKit, POST, TAGS, TALL, theme, type Build, type Ctx, type FieldDef, type Template } from './shared'

/** Written out here, because some browsers do not know Macedonian and would answer in English. */
const MONTHS = ['јануари', 'февруари', 'март', 'април', 'мај', 'јуни', 'јули', 'август', 'септември', 'октомври', 'ноември', 'декември']
const monthName = (key: string) => `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`
const skopjeDay = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Skopje' }).format(new Date(ms)) // 2027-01-15
const dayMonth = (iso: string) => { const d = skopjeDay(Date.parse(iso)); return `${Number(d.slice(8))} ${MONTHS[Number(d.slice(5, 7)) - 1]}` }

const up = (s: string) => s.toLocaleUpperCase('mk-MK')
const g = (inner: string, x: number, y: number, s = 1, r = 0) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(2)}) scale(${s})">${inner}</g>`
const fade = (inner: string, o: number) => (o <= 0 ? '' : o >= 1 ? inner : `<g opacity="${o.toFixed(3)}">${inner}</g>`)
const mix = (a: number, b: number, p: number) => a + (b - a) * p
/** A headline of up to two lines, sized to fit, centred on x. */
const head = (c: Ctx, s: string, y: number, max: number, fill: string, o: { width?: number; lines?: number; x?: number } = {}) => {
  const lines = s.split('\n').slice(0, o.lines ?? 2)
  const size = fitSize(lines.join('\n'), o.width ?? 940, max, c.measure)
  return { svg: lines.map((l, i) => text(l, { x: o.x ?? 540, y: y + i * size * 0.94, size, anchor: 'middle', fill })).join(''), bottom: y + (lines.length - 1) * size * 0.94, size }
}
/** The orange tape strip from the kit cards on the site. */
const tape = (label: string, y: number, c: Ctx, fill = ORANGE) =>
  `<g transform="rotate(-5 540 ${y})"><rect x="-60" y="${y - 74}" width="1200" height="148" fill="${fill}" stroke="${NAVY}" stroke-width="10"/>${text(label, { x: 540, y: y + 44, size: fitSize(label, 940, 128, c.measure), anchor: 'middle' })}</g>`
const medal = (m: Medal, x: number, y: number, h: number, r = 0) => {
  const s = h / MEDAL_BOX.h
  return `<g transform="rotate(${r} ${x} ${y}) translate(${x - (MEDAL_BOX.w * s) / 2} ${y - h / 2}) scale(${s})">${partsToSvg(medalParts(m))}</g>`
}

/* ---------- REEL · Погоди што градиме! ------------------------------------------------------- */

type Piece = { svg: string; at: [number, number]; from: [number, number, number]; end?: number } // at = place in the build (mm); from = x, y, tilt (px)
const mirrorArm = `<g transform="scale(-1 1) translate(-52 4)">${catArm()}</g>`
const [ballX, ballZ] = ballAt(CATAPULT.loaded)
const centre = (svg: string, x: number, y: number) => `<g transform="translate(${-x} ${-y})">${svg}</g>`
const PIECES: Record<string, { scale: number; left: number; pieces: Piece[]; whole: (t: number) => string; name: string }> = {
  catapult: {
    scale: 4.3,
    left: 540 - 95 * 4.3,
    name: 'КАТАПУЛТА!',
    pieces: [
      { svg: centre(catBase(), 95, 3.5), at: [95, 3.5], from: [540, 1420, -5] },
      { svg: centre(catSupport('#DDB07C'), 119, -38), at: [119, -38], from: [240, 820, -24] },
      { svg: `<g transform="translate(0 0)">${mirrorArm}</g>`, at: [135 - 52, -24], from: [700, 730, 22] },
      { svg: centre(catSupport(), 119, -38), at: [119, -38], from: [820, 1090, 32] },
      { svg: dowel(56), at: [135, -20], from: [250, 1180, 38], end: 0.1 },
      { svg: dowel(56), at: [111, -60], from: [520, 1120, -48], end: 0.1 },
      { svg: ball(), at: [ballX, -ballZ], from: [480, 940, 0] },
    ],
    whole: (t) => {
      const p = clamp01(t / 0.13)
      const arm = mix(CATAPULT.loaded, CATAPULT.stop, p) + (p >= 1 ? 4 * Math.sin(t * 50) * Math.exp(-t * 7) : 0)
      const [bx, bz] = ballAt(CATAPULT.stop)
      const ft = Math.max(0, t - 0.13)
      const fly = p >= 1 ? `<g transform="translate(${bx + 250 * ft} ${-(bz + 230 * ft - 260 * ft * ft)})">${ball()}</g>` : ''
      return `${catapult({ arm, withBall: p < 1 })}${fly}`
    },
  },
  car: {
    scale: 4.3,
    left: 540 - 104 * 4.3,
    name: 'ТРКАЧКА КОЛА!',
    pieces: [
      { svg: carWheel(CAR.rear.r, 0, true), at: [CAR.rear.x, -CAR.rear.z], from: [180, 1380, 0] },
      { svg: carWheel(CAR.front.r), at: [CAR.front.x, -CAR.front.z], from: [560, 1130, 0] },
      { svg: centre(carPanel('#DDB07C', false), 104, -34), at: [104, -34], from: [470, 850, -11] },
      { svg: crossPiece(), at: [70, -21], from: [140, 1110, 40] },
      { svg: crossPiece(), at: [140, -28], from: [970, 900, -30] },
      { svg: dowel(66), at: [CAR.rear.x, -CAR.rear.z], from: [330, 1010, 20], end: 0.1 },
      { svg: dowel(58), at: [CAR.front.x, -CAR.front.z], from: [420, 1470, -8], end: 0.1 },
      { svg: centre(carPanel(), 104, -34), at: [104, -34], from: [640, 1300, 11] },
      { svg: carWheel(CAR.rear.r, 30, true), at: [CAR.rear.x, -CAR.rear.z], from: [860, 1100, 0] },
      { svg: carWheel(CAR.front.r, 20), at: [CAR.front.x, -CAR.front.z], from: [930, 660, 0] },
    ],
    whole: (t) => `<g transform="translate(0 ${(Math.sin(t * 26) * 0.5).toFixed(2)})">${car({ turn: 340 * t })}</g>`,
  },
}

const reelGuess: Template = {
  id: 'reel-guess',
  group: 'reel',
  name: 'Погоди што градиме! (9 сек.)',
  ...TALL,
  duration: 9,
  fields: [
    { key: 'what', label: 'What is it? / Што е?', type: 'select', default: 'catapult', options: [{ value: 'catapult', label: 'Catapult / Катапулта' }, { value: 'car', label: 'Racing car / Тркачка кола' }] },
    theme('theme', 'yellow'),
    { key: 'title', label: 'Title / Наслов', type: 'textarea', default: 'ПОГОДИ ШТО\nГРАДИМЕ!' },
    { key: 'q', label: 'Question / Прашање', type: 'text', default: 'ШТО Е ОВА?' },
    { key: 'answer', label: 'Answer (empty = the name) / Одговор', type: 'text', default: '' },
    { key: 'after', label: 'After the answer / По одговорот', type: 'text', default: 'ДАЛИ ПОГОДИ?' },
  ],
  caption: `Погоди што градиме! 🧩👀\nПогоди пред да заврши видеото и напиши во коментар.\n\n${TAGS}`,
  frame: (c, t) => {
    const b = THEMES[c.v.theme] ?? YELLOW
    const set = PIECES[c.v.what] ?? PIECES.catapult
    const floor = 1330
    const GO = 5.3
    const DONE = 6.5
    const step = 2.4 / set.pieces.length
    const move = easeInOut(prog(t, GO, 1))
    const pieces = set.pieces
      .map((q, i) => {
        const start = 0.5 + i * step
        const d = prog(t, start, 0.5)
        if (d <= 0) return ''
        const drop = backOut(d)
        const [fx, fy, fr] = q.from
        const x = mix(fx, set.left + q.at[0] * set.scale, move)
        const y = mix(mix(fy - 1100, fy, drop), floor + q.at[1] * set.scale, move) - Math.sin(Math.PI * move) * (60 + 12 * i)
        return g(q.svg, x, y, set.scale * mix(1, q.end ?? 1, move), mix(fr, 0, move))
      })
      .join('')
    const title = head(c, c.v.title, 330, 170, NAVY)
    const qIn = backOut(prog(t, 3, 0.4))
    const qOut = 1 - prog(t, GO, 0.25)
    const left = Math.max(0, Math.min(3, Math.ceil(GO - 0.1 - t)))
    const beat = 1 + 0.12 * (1 - clamp01(((t - (GO - 0.1)) % 1) + 1))
    const ask = t > 3 && qOut > 0
      ? fade(`<g transform="translate(540 1650) scale(${(0.6 + 0.4 * qIn).toFixed(3)})">${card(-430, -110, 860, 220, NAVY, { r: 60, shadow: ORANGE })}${text(c.v.q, { x: -70, y: 48, size: fitSize(c.v.q, 580, 140, c.measure), anchor: 'middle', fill: YELLOW })}<g transform="translate(320 0) scale(${beat.toFixed(3)})"><circle r="74" fill="${ORANGE}" stroke="${PAPER}" stroke-width="8"/>${text(String(left || 1), { y: 42, size: 120, anchor: 'middle' })}</g></g>`, qOut)
      : ''
    const done = t >= DONE
    const pop = backOut(prog(t, DONE, 0.45))
    const burst = t > DONE && t < DONE + 0.7
      ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => { const a = (i / 10) * Math.PI * 2, r = 180 + 420 * easeOut(prog(t, DONE, 0.7)); return `<polygon points="${starPoints(540 + Math.cos(a) * r, 1130 + Math.sin(a) * r * 0.8, 34, 14)}" fill="${[ORANGE, TEAL, PAPER][i % 3]}" stroke="${NAVY}" stroke-width="5" opacity="${(1 - prog(t, DONE + 0.2, 0.5)).toFixed(2)}"/>` }).join('')
      : ''
    const answer = up(c.v.answer || set.name)
    const whole = done ? g(set.whole(t - DONE - 0.35 > 0 ? t - DONE - 0.35 : 0), set.left, floor, set.scale) : ''
    const reveal = done
      ? `<g transform="translate(540 440) scale(${pop.toFixed(3)})">${text(answer, { y: 0, size: fitSize(answer, 940, 210, c.measure), anchor: 'middle', fill: NAVY })}</g>${c.v.after ? fade(pill(c.v.after, 540, 600, { measure: c.measure, size: 78, fill: ORANGE, rotate: -3 }), easeOut(prog(t, 7, 0.4))) : ''}${fade(logo(540 - 190, 1600, 380, inkOn(b)), easeOut(prog(t, 7.1, 0.5)))}`
      : ''
    const shade = `<ellipse cx="540" cy="${floor + 40}" rx="440" ry="26" fill="${NAVY}" opacity="${(0.12 * move).toFixed(3)}"/>`
    return `${bg(1080, 1920, b)}${fade(title.svg, easeOut(prog(t, 0.05, 0.35)) * (1 - prog(t, GO + 0.6, 0.3)))}${shade}${burst}${done ? whole : pieces}${ask}${reveal}`
  },
}

/* ---------- REEL · Како работи? (the car) ---------------------------------------------------- */

const reelCar: Template = {
  id: 'reel-car-how',
  group: 'reel',
  name: 'Како работи? Тркачка кола (13 сек.)',
  ...TALL,
  duration: 13,
  fields: [
    theme('theme', 'teal'),
    { key: 'title', label: 'Title / Наслов', type: 'text', default: 'КАКО РАБОТИ?' },
    { key: 's1', label: 'Step 1 / Чекор 1', type: 'textarea', default: 'Ја туркаш наназад.\nЛастикот се намотува.' },
    { key: 's2', label: 'Step 2 / Чекор 2', type: 'textarea', default: 'Истегнатиот ластик\nчува енергија.' },
    { key: 's3', label: 'Step 3 / Чекор 3', type: 'textarea', default: 'Ја пушташ. Ластикот\nги врти тркалата!' },
    { key: 'end', label: 'Last line / Последен ред', type: 'text', default: 'Без батерии. Без моторче.' },
  ],
  caption: `Како работи тркачката кола? 🏎️\n\n1. Ја туркаш наназад и ластикот се намотува.\n2. Истегнатиот ластик чува енергија.\n3. Ја пушташ и ластикот ги врти тркалата.\n\nБез батерии. Без моторче. Само дрво и ластик!\n\n${TAGS}`,
  frame: (c, t) => {
    const b = THEMES[c.v.theme] ?? TEAL
    const ink = inkOn(b)
    const s = 4.2
    const floor = 1180
    const TURNS = 3
    // Rolled back 2.4–5.4 s, held, let go at 7.2 s.
    const back = easeInOut(prog(t, 2.4, 3))
    const run = Math.max(0, t - 7.2)
    const free = run <= 0 ? 0 : run < 1.4 ? 0.5 * 3.2 * run * run : 0.5 * 3.2 * 1.96 + 4.48 * (run - 1.4)
    const slow = t > 11 ? 1.6 * (t - 11) * (t - 11) * 0.9 : 0 // rolls out gently at the end
    const turns = -TURNS * back + free - Math.min(slow, 4)
    const wound = Math.max(0, Math.min(TURNS, TURNS * back - free))
    const see = easeInOut(prog(t, 1.5, 0.6)) * (1 - easeInOut(prog(t, 9.6, 0.6)))
    const shake = t > 5.6 && t < 7.2 ? Math.sin(t * 55) * 2.4 : 0
    const travel = turns * 2 * Math.PI * CAR.rear.r * s // the same distance the wheels really roll
    const speed = t > 7.4 && t < 11.6 ? prog(t, 7.4, 0.7) * (1 - prog(t, 11, 0.6)) : 0
    const x = 540 - 104 * s - 60 * back + 60 * easeInOut(prog(t, 7.2, 0.8))
    const marks = Array.from({ length: 12 }, (_, i) => {
      const w = 130
      const xx = ((((i * w - travel) % (12 * w)) + 12 * w) % (12 * w)) - w
      return `<rect x="${xx.toFixed(1)}" y="${floor + 34}" width="70" height="12" rx="6" fill="${ink}" opacity="0.35"/>`
    }).join('')
    // Air rushing past while the car drives.
    const lines = speed > 0
      ? [0, 1, 2, 3, 4, 5, 6].map((i) => { const w = 150 + (i % 3) * 70, xx = 1300 - ((travel * (1 + (i % 3) * 0.25) + i * 410) % 1700); return `<rect x="${xx.toFixed(0)}" y="${640 + i * 62}" width="${w}" height="14" rx="7" fill="${[PAPER, YELLOW, ORANGE][i % 3]}" opacity="${(speed * 0.9).toFixed(2)}"/>` }).join('')
      : ''
    // A magnifier over the back axle: the band really winds onto the hub.
    const zoom = easeOut(prog(t, 2, 0.5)) * (1 - easeInOut(prog(t, 9.2, 0.4)))
    const lens = nextId('lens')
    const [zx, zy, zs] = [330, 740, 10.5]
    const magnifier = zoom > 0
      ? `<g opacity="${zoom.toFixed(2)}"><path d="M${(x + (CAR.rear.x - 11) * s).toFixed(0)} ${floor - 42 * s} L${zx - 150} ${zy + 130} M${(x + (CAR.rear.x + 11) * s).toFixed(0)} ${floor - 42 * s} L${zx + 150} ${zy + 130}" stroke="${NAVY}" stroke-width="7" stroke-dasharray="4 18" stroke-linecap="round"/><defs><clipPath id="${lens}"><circle cx="${zx}" cy="${zy}" r="205"/></clipPath></defs><circle cx="${zx + 12}" cy="${zy + 12}" r="212" fill="${NAVY}"/><circle cx="${zx}" cy="${zy}" r="205" fill="${PAPER}"/><g clip-path="url(#${lens})">${g(car({ turn: turns * 360, see: 1, wound }), zx - (CAR.rear.x + 3) * zs, zy + CAR.rear.z * zs, zs)}</g><circle cx="${zx}" cy="${zy}" r="205" fill="none" stroke="${YELLOW}" stroke-width="18"/><circle cx="${zx}" cy="${zy}" r="214" fill="none" stroke="${NAVY}" stroke-width="8"/></g>`
      : ''
    const arrow = t > 2.6 && t < 5.4
      ? fade(`<g transform="translate(${740 - 24 * Math.sin(t * 6)} 760)"><path d="M130 0 H-90 M-90 0 L-40 -46 M-90 0 L-40 46" fill="none" stroke="${NAVY}" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/><path d="M130 0 H-90 M-90 0 L-40 -46 M-90 0 L-40 46" fill="none" stroke="${ORANGE}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/></g>`, Math.min(prog(t, 2.6, 0.3), 1 - prog(t, 5.1, 0.3)))
      : ''
    // The energy bar: full when the band is wound, empty when the car has used it up.
    const barO = Math.min(prog(t, 2.2, 0.4), 1 - prog(t, 9.6, 0.4))
    const bar = barO > 0 ? fade(`${text('ЕНЕРГИЈА', { x: 170, y: 1366, size: 58, fill: ink })}<rect x="410" y="1318" width="480" height="60" rx="30" fill="${PAPER}" stroke="${NAVY}" stroke-width="8"/><rect x="418" y="1326" width="${(464 * (wound / TURNS)).toFixed(1)}" height="44" rx="22" fill="${ORANGE}"/>`, barO) : ''
    const cap = (n: number, from: number, to: number) => {
      const o = Math.min(prog(t, from, 0.3), 1 - prog(t, to - 0.25, 0.25))
      if (o <= 0) return ''
      const p = para(c.v[`s${n}`], { x: 610, y: 1586, size: 74, anchor: 'middle', maxWidth: 690, measure: c.measure, lineHeight: 1.02, maxLines: 2 })
      return fade(`${card(90, 1480, 900, 230, PAPER, { r: 46 })}<circle cx="180" cy="1595" r="60" fill="${YELLOW}" stroke="${NAVY}" stroke-width="8"/>${text(String(n), { x: 180, y: 1632, size: 102, anchor: 'middle' })}${p.svg}`, o)
    }
    const title = head(c, c.v.title, 400, 210, accentOn(b), { lines: 1 })
    const endO = easeOut(prog(t, 10.6, 0.5))
    const end = endO > 0 ? fade(`${head(c, c.v.end, 1520, 104, ink, { lines: 1 }).svg}${logo(540 - 210, 1610, 420, ink)}`, endO) : ''
    return `${bg(1080, 1920, b)}${title.svg}<rect x="0" y="${floor}" width="1080" height="14" fill="${ink}"/>${marks}${lines}${g(car({ turn: turns * 360, see, wound }), x + shake, floor, s)}${magnifier}${arrow}${bar}${cap(1, 2.4, 5.5)}${cap(2, 5.5, 7.2)}${cap(3, 7.2, 10.4)}${end}`
  },
}

/* ---------- REEL · countdown to a new box ----------------------------------------------------- */

const DAY = 86_400_000
/** Whole days between today and a date, both read in Macedonia. */
export function daysUntil(iso: string | null | undefined, today: number): number | null {
  if (!iso || Number.isNaN(Date.parse(iso))) return null
  const day = (ms: number) => Date.parse(skopjeDay(ms))
  const n = Math.round((day(Date.parse(iso)) - day(today)) / DAY)
  return n > 0 ? n : null
}
const dayWord = (n: number) => (n % 10 === 1 && n % 100 !== 11 ? 'ДЕН' : 'ДЕНА')

const reelCountdown: Template = {
  id: 'reel-countdown',
  group: 'reel',
  name: 'Одбројување до нова кутија (8 сек.)',
  ...TALL,
  duration: 8,
  fields: [
    { ...kitField, help: 'The days and the date come from the release date of the box (Kits → Price & stock). / Од датумот на излегување на кутијата.' },
    theme('theme', 'navy'),
    { key: 'top', label: 'Top text / Горе', type: 'text', default: 'НОВА КУТИЈА ЗА' },
    { key: 'days', label: 'Days (empty = from the release date) / Денови', type: 'text', default: '' },
    { key: 'date', label: 'Date (empty = from the release date) / Датум', type: 'text', default: '' },
    { key: 'end', label: 'On the tape / На лентата', type: 'text', default: 'НАСКОРО' },
  ],
  caption: `Нова SKLOPI кутија наскоро! ⏳📦\nПогоди што има внатре и вклучи потсетник.\n\n${TAGS}`,
  frame: (c, t) => {
    const b = THEMES[c.v.theme] ?? NAVY
    const ink = inkOn(b)
    const acc = accentOn(b)
    const k = pickKit(c)
    const auto = daysUntil(k?.releaseDate, c.today)
    const typed = Number.parseInt(c.v.days, 10)
    const n = Number.isFinite(typed) && typed > 0 ? typed : auto
    const date = c.v.date || (auto && k?.releaseDate ? dayMonth(k.releaseDate) : '')
    // Counts down to the real number, slowing as it gets there.
    const from = n ? n + 9 : 0
    const p = easeOut(prog(t, 0.6, 2.6))
    const shown = n ? Math.max(n, Math.round(mix(from, n, p))) : null
    const part = n ? mix(from, n, p) % 1 : 0
    const settled = t > 3.2
    const pop = settled ? 1 + 0.16 * Math.sin(Math.PI * prog(t, 3.2, 0.35)) : 1 + 0.05 * Math.abs(part - 0.5)
    const num = shown === null ? '?' : String(shown)
    const size = Math.min(620, fitSize(num, 860, 620, c.measure))
    const number = `<g transform="translate(540 640) scale(${pop.toFixed(3)})">${text(num, { y: size * 0.35, size, anchor: 'middle', fill: acc, shadow: 0.025, shadowColor: b === NAVY ? ORANGE : PAPER })}</g>`
    const word = shown === null ? '' : pill(dayWord(shown), 540, 950, { measure: c.measure, size: 96, fill: ORANGE, rotate: -3 })
    // Parts drop into the box, it closes, the tape goes over it.
    const open = Math.round((1 - easeInOut(prog(t, 4, 0.7))) * 20)
    const drops = (['gear', 'bolt', 'marble', 'peg'] as const)
      .map((name, i) => {
        const d = prog(t, 1 + i * 0.6, 0.55)
        return d <= 0 || d >= 1 ? '' : c.illus(name, 460 + (i % 2 ? 60 : -40), mix(800, 1290, d * d), 140, 140, 200 * d)
      })
      .join('')
    const bump = 1 + 0.03 * [1.55, 2.15, 2.75, 3.35, 4.7].reduce((a, q) => a + (t > q && t < q + 0.2 ? Math.sin((Math.PI * (t - q)) / 0.2) : 0), 0)
    const box = `<g transform="translate(540 1660) scale(${bump.toFixed(3)} ${(2 - bump).toFixed(3)}) translate(-540 -1660)">${c.illus(`box-${open}`, 240, 1080, 600, 600)}</g>`
    const strip = prog(t, 5, 0.28)
    const tapeSvg = strip > 0 ? `<g transform="translate(${mix(-1300, 0, easeOut(strip)).toFixed(0)} 0)">${tape(up(c.v.end), 1510, c)}</g>` : ''
    const name = k ? fade(text(up(k.title), { x: 540, y: 1770, size: fitSize(up(k.title), 900, 92, c.measure), anchor: 'middle', fill: ink }), easeOut(prog(t, 5.6, 0.4))) : ''
    const when = date ? fade(text(`Излегува на ${date}`, { x: 540, y: 1846, size: 46, anchor: 'middle', font: 'body', weight: 700, fill: ink }), easeOut(prog(t, 5.9, 0.4))) : ''
    return `${bg(1080, 1920, b)}${text(c.v.top, { x: 540, y: 330, size: fitSize(c.v.top, 940, 130, c.measure), anchor: 'middle', fill: ink })}${number}${word}${box}${drops}${tapeSvg}${name}${when}`
  },
}

/* ---------- builds from the Hall of Fame ------------------------------------------------------ */

const buildField: FieldDef = {
  key: 'build',
  label: 'Build / Градба',
  type: 'build',
  default: '',
  help: 'Only approved builds whose parent agreed to Instagram and Facebook. / Само одобрени градби со согласност за Instagram и Facebook.',
}
/** The chosen build; else the latest Build of the month (`winner`) or the newest one. */
export const pickBuild = (c: Ctx, winner = false): Build | null =>
  c.builds.find((b) => String(b.id) === c.v.build) ??
  (winner ? [...c.builds].filter((b) => b.month).sort((a, b) => b.month!.localeCompare(a.month!))[0] : undefined) ??
  c.builds[0] ??
  null

const postMonth: Template = {
  id: 'post-month',
  group: 'post',
  name: 'Градба на месецот',
  ...POST,
  fields: [buildField, theme('theme', 'navy'), { key: 'title', label: 'Headline / Наслов', type: 'text', default: 'ГРАДБА НА МЕСЕЦОТ' }],
  caption: `Градба на месецот! 🏆\nБраво за трудот и фантазијата!\n\nИспратете ни ја вашата градба преку страницата. Секое дете добива диплома.\n\n${TAGS}`,
  render: (c) => {
    const b = THEMES[c.v.theme] ?? NAVY
    const ink = inkOn(b)
    const q = pickBuild(c, true)
    const id = nextId('bp')
    const month = monthName(q?.month ?? monthKey(new Date(c.today).toISOString())!)
    const [x, y, w, h] = [150, 300, 780, 700]
    const pic = q?.photo
      ? `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="44"/></clipPath></defs><image href="${q.photo}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="44" fill="none" stroke="${NAVY}" stroke-width="12"/>`
      : robot({ cx: 540, cy: 610, w: 340, eyes: 'happy', mouth: 'smile' })
    const frame = `<g transform="rotate(-2 540 650)"><rect x="${x + 18}" y="${y + 18}" width="${w}" height="${h}" rx="44" fill="${b === ORANGE ? NAVY : ORANGE}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="44" fill="${PAPER}" stroke="${NAVY}" stroke-width="12"/>${pic}</g>`
    const who = q ? `${q.name}, ${q.age} год.` : 'Тука доаѓа градбата'
    const what = [q?.title, q?.kit].filter(Boolean).join(' · ')
    return `${bg(1080, 1350, b)}${text(c.v.title, { x: 540, y: 200, size: fitSize(c.v.title, 940, 160, c.measure), anchor: 'middle', fill: accentOn(b) })}${frame}
      ${pill(up(month), 270, 318, { measure: c.measure, size: 52, fill: TEAL, rotate: -5 })}
      ${medal(q?.medal ?? 'gold', 905, 905, 280, 8)}${sparkle(120, 960, 34, YELLOW)}${sparkle(985, 330, 26, ORANGE)}
      ${text(up(who), { x: 540, y: 1150, size: fitSize(up(who), 860, 118, c.measure), anchor: 'middle', fill: ink })}
      ${what ? para(what, { x: 540, y: 1206, size: 40, anchor: 'middle', font: 'body', weight: 600, fill: ink, maxWidth: 860, measure: c.measure, maxLines: 1 }).svg : ''}
      ${footer(c, 1080, 1350, b)}`
  },
}

const storyDiploma: Template = {
  id: 'story-diploma',
  group: 'story',
  name: 'Нова диплома!',
  ...TALL,
  fields: [
    buildField,
    theme('theme', 'orange'),
    { key: 'title', label: 'Headline / Наслов', type: 'text', default: 'НОВА ДИПЛОМА!' },
    { key: 'cta', label: 'Bottom text / Долу', type: 'textarea', default: 'Испратете ја и вашата градба.\nСекое дете добива диплома!' },
  ],
  caption: '',
  render: (c) => {
    const b = THEMES[c.v.theme] ?? ORANGE
    const ink = inkOn(b)
    const q = pickBuild(c)
    const name = up(q?.name ?? 'Име')
    const [x, y, w, h] = [110, 560, 860, 760]
    const title = q?.girl ? 'МАЛА ИНЖЕНЕРКА' : 'МАЛ ИНЖЕНЕР'
    const sheet = `<g transform="rotate(-3 540 940)"><rect x="${x + 20}" y="${y + 20}" width="${w}" height="${h}" rx="36" fill="${NAVY}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="36" fill="${PAPER}" stroke="${NAVY}" stroke-width="12"/><rect x="${x + 34}" y="${y + 34}" width="${w - 68}" height="${h - 68}" rx="22" fill="none" stroke="${TEAL}" stroke-width="7" stroke-dasharray="2 20" stroke-linecap="round"/>
      ${logo(540 - 130, y + 74, 260, NAVY)}
      ${text('ДИПЛОМА', { x: 540, y: y + 270, size: 122, anchor: 'middle' })}
      ${text(name, { x: 540, y: y + 432, size: fitSize(name, 700, 170, c.measure), anchor: 'middle' })}
      <path d="M260 ${y + 468} H820" stroke="${ORANGE}" stroke-width="10" stroke-linecap="round"/>
      ${text(q ? `${q.age} години` : 'возраст', { x: 540, y: y + 540, size: 50, anchor: 'middle', font: 'body', weight: 700 })}
      ${pill(title, 540, y + 636, { measure: c.measure, size: 58, fill: YELLOW })}</g>`
    const extra = q?.medal
      ? `${medal(q.medal, 890, 1300, 300, 10)}${pill(up(MEDAL_LABELS[q.medal].mk), 420, 1410, { measure: c.measure, size: 56, fill: TEAL, rotate: 2 })}`
      : robot({ cx: 880, cy: 1330, w: 250, eyes: 'happy', mouth: 'smile', tilt: 8 })
    const cta = para(c.v.cta, { x: 540, y: 1590, size: 52, anchor: 'middle', font: 'body', weight: 700, fill: ink, maxWidth: 900, measure: c.measure, maxLines: 3 })
    return `${bg(1080, 1920, b)}${text(c.v.title, { x: 540, y: 400, size: fitSize(c.v.title, 940, 190, c.measure), anchor: 'middle', fill: accentOn(b) })}${sparkle(130, 500, 36, YELLOW)}${sparkle(960, 520, 28, PAPER)}${sheet}${extra}${cta.svg}`
  },
}

/* ---------- POST · Дали знаеше? --------------------------------------------------------------- */

const arrowArc = (cx: number, cy: number, r: number, a0: number, a1: number, color: string) => {
  const q = (d: number) => [cx + r * Math.cos((d * Math.PI) / 180), cy + r * Math.sin((d * Math.PI) / 180)]
  const [x0, y0] = q(a0)
  const [x1, y1] = q(a1)
  const sweep = a1 > a0 ? 1 : 0
  const dir = ((a1 + (sweep ? 90 : -90)) * Math.PI) / 180
  const tip = (o: number) => `${(x1 + 44 * Math.cos(dir + o)).toFixed(1)} ${(y1 + 44 * Math.sin(dir + o)).toFixed(1)}`
  const d = `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 ${sweep} ${x1.toFixed(1)} ${y1.toFixed(1)} M${tip(2.5)} L${x1.toFixed(1)} ${y1.toFixed(1)} L${tip(-2.5)}`
  return `<path d="${d}" fill="none" stroke="${NAVY}" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>`
}
/** A chunky wooden gear with `n` teeth of the same size on every gear, so two of them really fit. */
function woodGear(cx: number, cy: number, n: number, deg: number, hub: string, pitch = 78) {
  const r = (n * pitch) / (2 * Math.PI)
  const st = (2 * Math.PI) / n
  const [ro, ri] = [r + pitch * 0.24, r - pitch * 0.27]
  const pt = (a: number, q: number) => `${(q * Math.cos(a)).toFixed(1)} ${(q * Math.sin(a)).toFixed(1)}`
  let d = ''
  for (let i = 0; i < n; i++) {
    const a = i * st
    d += `${i ? 'L' : 'M'}${pt(a - st * 0.31, ri)} L${pt(a - st * 0.18, ro)} L${pt(a + st * 0.18, ro)} L${pt(a + st * 0.31, ri)} A${ri.toFixed(1)} ${ri.toFixed(1)} 0 0 1 ${pt(a + st * 0.69, ri)} `
  }
  return `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${deg.toFixed(2)})"><path d="${d}Z" fill="#E9B872" stroke="${NAVY}" stroke-width="9" stroke-linejoin="round"/><circle r="${(ri * 0.9).toFixed(1)}" fill="none" stroke="#C98E45" stroke-width="5"/><circle r="${(r * 0.26).toFixed(1)}" fill="${hub}" stroke="${NAVY}" stroke-width="9"/></g>`
}
const gearR = (n: number, pitch = 78) => (n * pitch) / (2 * Math.PI)
/** Two gears side by side, the second turned so its teeth sit in the gaps of the first. */
const gearPair = (y: number, a: number, b: number, pitch = 78) => {
  const [ra, rb] = [gearR(a, pitch), gearR(b, pitch)]
  const x0 = 540 - rb
  return { svg: woodGear(x0, y, a, 0, YELLOW, pitch) + woodGear(x0 + ra + rb, y, b, 180 + 180 / b, TEAL, pitch), ax: x0, bx: x0 + ra + rb, ra, rb }
}
const bar = (x1: number, y1: number, x2: number, y2: number, fill = '#E9B872') =>
  `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${NAVY}" stroke-width="52" stroke-linecap="round"/><path d="M${x1} ${y1} L${x2} ${y2}" stroke="${fill}" stroke-width="34" stroke-linecap="round"/>`
const pin = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="13" fill="${NAVY}"/>`

const FACTS: Record<string, { name: string; title: string; body: string; art: (ink: string) => string }> = {
  gears: {
    name: 'Gears turn opposite ways / Запчаници',
    title: 'Два запчаника што се допираат секогаш се вртат во спротивни насоки.',
    body: 'Забецот на едниот го турка забецот на другиот.',
    art: () => { const p = gearPair(600, 12, 12, 84); return `${p.svg}${arrowArc(p.ax, 600, p.ra + 72, -158, -88, ORANGE)}${arrowArc(p.bx, 600, p.rb + 72, -22, -92, ORANGE)}` },
  },
  speed: {
    name: 'The small gear is faster / Малиот запчаник',
    title: 'Малиот запчаник се врти побрзо од големиот.',
    body: 'Со двојно помалку запци, прави два круга додека големиот прави еден.',
    art: () => { const p = gearPair(550, 16, 8, 80); return `${p.svg}${text('1 круг', { x: p.ax, y: 672, size: 62, anchor: 'middle' })}${arrowArc(p.bx, 550, p.rb + 70, -110, 40, ORANGE)}${text('2 круга', { x: p.bx + 30, y: 790, size: 92, anchor: 'middle' })}` },
  },
  triangle: {
    name: 'The triangle holds / Триаголник',
    title: 'Триаголникот не се искривува. Квадратот може.',
    body: 'Затоа мостовите и крановите се полни со триаголници.',
    art: () => `${bar(150, 740, 450, 740)}${bar(150, 740, 300, 480)}${bar(450, 740, 300, 480)}${pin(150, 740)}${pin(450, 740)}${pin(300, 480)}
      ${bar(620, 740, 880, 740, '#F3D3A4')}${bar(720, 495, 980, 495, '#F3D3A4')}${bar(620, 740, 720, 495, '#F3D3A4')}${bar(880, 740, 980, 495, '#F3D3A4')}${pin(620, 740)}${pin(880, 740)}${pin(720, 495)}${pin(980, 495)}
      <path d="M540 420 H670 M670 420 L635 390 M670 420 L635 450" fill="none" stroke="${ORANGE}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  band: {
    name: 'A stretched band stores energy / Ластик',
    title: 'Истегнат ластик чува енергија.',
    body: 'Кога ќе го пуштиш, енергијата станува движење. Така вози нашата тркачка кола!',
    art: () => `${g(car({ see: 1, wound: 3, turn: -40 }), 540 - 104 * 3.9, 730, 3.9)}<rect x="110" y="732" width="860" height="12" rx="6" fill="${NAVY}"/>`,
  },
  lever: {
    name: 'A catapult is a lever / Катапулта',
    title: 'Катапултата е лост.',
    body: 'Краткото движење кај оската станува долг и брз замав на другиот крај.',
    art: () => { const [x, z] = ballAt(CATAPULT.stop); const s = 3.2; const [ox, oy] = [170, 775]; const pts = Array.from({ length: 6 }, (_, i) => { const t = 0.06 + i * 0.085; return `<circle cx="${(ox + (x + 260 * t) * s).toFixed(0)}" cy="${(oy - (z + 40 * t - 130 * t * t) * s).toFixed(0)}" r="9" fill="${NAVY}"/>` }).join(''); return `${g(catapult({ arm: CATAPULT.stop, withBall: false }), ox, oy, s)}${pts}${g(ball(), ox + (x + 260 * 0.62) * s, oy - (z + 40 * 0.62 - 130 * 0.3844) * s, s)}` },
  },
}

const postFact: Template = {
  id: 'post-fact',
  group: 'post',
  name: 'Дали знаеше?',
  ...POST,
  fields: [
    { key: 'fact', label: 'Fact and drawing / Факт и цртеж', type: 'select', default: 'gears', options: Object.entries(FACTS).map(([value, f]) => ({ value, label: f.name })) },
    theme('theme', 'yellow'),
    { key: 'top', label: 'Top / Горе', type: 'text', default: 'ДАЛИ ЗНАЕШЕ?' },
    { key: 'title', label: 'Fact (empty = the chosen one) / Факт', type: 'textarea', default: '' },
    { key: 'body', label: 'Why (empty = the chosen one) / Зошто', type: 'textarea', default: '' },
  ],
  caption: `Дали знаеше? 🤔💡\nЗачувај ја објавата и пробајте го ова дома!\n\nШто друго сакате да дознаете? Пишете во коментар.\n\n${TAGS}`,
  render: (c) => {
    const b = THEMES[c.v.theme] ?? YELLOW
    const ink = inkOn(b)
    const q = FACTS[c.v.fact] ?? FACTS.gears
    const title = para(c.v.title || q.title, { x: 540, y: 935, size: 74, anchor: 'middle', fill: accentOn(b), maxWidth: 940, measure: c.measure, lineHeight: 1, maxLines: 3 })
    const body = para(c.v.body || q.body, { x: 540, y: title.bottom + 58, size: 37, anchor: 'middle', font: 'body', weight: 600, fill: ink, maxWidth: 880, measure: c.measure, maxLines: 2 })
    return `${bg(1080, 1350, b)}${pill(c.v.top, 540, 150, { measure: c.measure, size: 108, fill: ORANGE, rotate: -3 })}
      <g>${card(60, 270, 960, 560, PAPER, { r: 50, stroke: 10 })}</g>${q.art(NAVY)}${title.svg}${body.svg}${footer(c, 1080, 1350, b)}`
  },
}

/* ---------- POST · Најди го Склопи ------------------------------------------------------------ */

/** Small repeatable random numbers: the same picture number always gives the same picture. */
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let r = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296
}

const postFind: Template = {
  id: 'post-find',
  group: 'post',
  name: 'Најди го Склопи (слика + одговор)',
  ...POST,
  fields: [
    { key: 'n', label: 'Picture number: change it for a new picture / Број на слика', type: 'text', default: '1' },
    theme('theme', 'navy'),
    { key: 'title', label: 'Headline / Наслов', type: 'text', default: 'НАЈДИ ГО СКЛОПИ!' },
    { key: 'sub', label: 'Text / Текст', type: 'text', default: 'За колку секунди го најде? Напиши во коментар!' },
    { key: 'answer', label: 'On the answer / На одговорот', type: 'text', default: 'ТУКА Е!' },
  ],
  caption: `Најди го Склопи! 🔍🤖\nСе скрил меѓу деловите. Колку секунди ти требаа?\n\nНапиши во коментар и предизвикај другар!\n\n${TAGS}`,
  render: (c) => {
    const b = THEMES[c.v.theme] ?? NAVY
    const seed = [...(c.v.n || '1')].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7)
    const r = rng(seed)
    const names = ['gear', 'bolt', 'nut', 'spring', 'peg', 'marble', 'wrench', 'box-closed', 'gear', 'nut', 'bulb', 'box-closed']
    const [cols, rows] = [9, 10]
    const [x0, y0, cw, ch] = [40, 330, 1000 / 9, 840 / 10]
    const robotAt = { col: 1 + Math.floor(r() * (cols - 2)), row: 2 + Math.floor(r() * (rows - 3)) }
    let art = ''
    let hidden = ''
    let spot = [0, 0]
    // Two layers of parts; Склопи lies between them, so a few parts cover his edges but never his face.
    for (const layer of [0, 1])
      for (let row = 0; row < rows; row++)
        for (let col = 0; col < cols; col++) {
          const near = Math.abs(col - robotAt.col) <= 1 && Math.abs(row - robotAt.row) <= 1
          const skip = layer === 1 && (r() < 0.42 || near)
          const name = names[Math.floor(r() * names.length)]
          const size = 104 + r() * 50
          const x = x0 + (col + 0.5 + (r() - 0.5) * 0.7) * cw
          const y = y0 + (row + 0.5 + (r() - 0.5) * 0.7) * ch
          const turn = r() * 360
          if (!skip) art += c.illus(name, x - size / 2, y - size / 2, size, size, name === 'box-closed' ? turn / 9 - 20 : turn)
          if (layer === 0 && row === rows - 1 && col === cols - 1) {
            spot = [x0 + (robotAt.col + 0.5) * cw, y0 + (robotAt.row + 0.5) * ch]
            hidden = robot({ cx: spot[0], cy: spot[1], w: 104, eyes: 'happy', mouth: 'smile', tilt: r() * 50 - 25, edge: false })
            art += hidden + c.illus('peg', spot[0] - 96, spot[1] + 10, 90, 90, 40) + c.illus('nut', spot[0] + 34, spot[1] + 22, 74, 74, 15)
          }
        }
    const id = nextId('fc')
    const board = `<defs><clipPath id="${id}"><rect x="40" y="310" width="1000" height="876" rx="46"/></clipPath></defs><rect x="54" y="324" width="1000" height="876" rx="46" fill="${b === NAVY ? ORANGE : NAVY}"/><rect x="40" y="310" width="1000" height="876" rx="46" fill="${PAPER}"/><g clip-path="url(#${id})">${art}@DIM@</g><rect x="40" y="310" width="1000" height="876" rx="46" fill="none" stroke="${NAVY}" stroke-width="10"/>`
    const top = (s: string) => text(s, { x: 540, y: 200, size: fitSize(s, 960, 170, c.measure), anchor: 'middle', fill: accentOn(b) })
    const sub = para(c.v.sub, { x: 540, y: 268, size: 36, anchor: 'middle', font: 'body', weight: 700, fill: inkOn(b), maxWidth: 1000, measure: c.measure, maxLines: 1 })
    const foot = footer(c, 1080, 1350, b)
    const hole = `<path fill-rule="evenodd" d="M0 280 H1080 V1240 H0 Z M${spot[0] - 105} ${spot[1]} a105 105 0 1 0 210 0 a105 105 0 1 0 -210 0 Z" fill="${NAVY}" opacity="0.72"/>`
    const ring = `<circle cx="${spot[0]}" cy="${spot[1]}" r="105" fill="none" stroke="${YELLOW}" stroke-width="16"/>`
    return [`${bg(1080, 1350, b)}${top(c.v.title)}${sub.svg}${board.replace('@DIM@', '')}${foot}`, `${bg(1080, 1350, b)}${top(c.v.answer)}${board.replace('@DIM@', hole)}${ring}${foot}`]
  },
}

/* ---------- STORY · Точно или неточно? --------------------------------------------------------- */

const QUIZ: Record<string, { q: string; yes: boolean; why: string }> = {
  gears: { q: 'Два запчаника што се допираат се вртат во иста насока.', yes: false, why: 'Секогаш се вртат во спротивни насоки: забецот на едниот го турка другиот.' },
  wheel: { q: 'Поголемо тркало поминува повеќе пат со еден круг.', yes: true, why: 'Со еден круг тркалото поминува онолку пат колку што е долг неговиот раб.' },
  triangle: { q: 'Триаголникот полесно се искривува од квадратот.', yes: false, why: 'Триаголникот не се искривува. Затоа мостовите се полни со триаголници.' },
  catapult: { q: 'Луѓето граделе катапулти пред повеќе од 2.000 години.', yes: true, why: 'Ги граделе уште старите Грци.' },
  band: { q: 'Истегнат ластик чува енергија.', yes: true, why: 'Кога ќе го пуштиш, енергијата станува движење. Така вози нашата тркачка кола!' },
}

const storyQuiz: Template = {
  id: 'story-true-false',
  group: 'story',
  name: 'Точно или неточно? (прашање + одговор)',
  ...TALL,
  fields: [
    { key: 'quiz', label: 'Question / Прашање', type: 'select', default: 'gears', options: Object.entries(QUIZ).map(([value, q]) => ({ value, label: q.q })) },
    theme('theme', 'teal'),
    { key: 'q', label: 'Your own question (empty = the chosen one) / Свое прашање', type: 'textarea', default: '' },
    { key: 'right', label: 'Right answer / Точен одговор', type: 'select', default: 'auto', options: [{ value: 'auto', label: 'As in the chosen question / Како избраното' }, { value: 'yes', label: 'Точно' }, { value: 'no', label: 'Неточно' }] },
    { key: 'why', label: 'Why (empty = the chosen one) / Зошто', type: 'textarea', default: '' },
  ],
  caption: '',
  render: (c) => {
    const b = THEMES[c.v.theme] ?? TEAL
    const ink = inkOn(b)
    const z = QUIZ[c.v.quiz] ?? QUIZ.gears
    const yes = c.v.right === 'auto' || !c.v.right ? z.yes : c.v.right === 'yes'
    const title = `${text('ТОЧНО', { x: 540, y: 400, size: 190, anchor: 'middle', fill: accentOn(b) })}${text('ИЛИ НЕТОЧНО?', { x: 540, y: 560, size: 150, anchor: 'middle', fill: ink })}`
    const q = para(c.v.q || z.q, { x: 540, y: 0, size: 86, anchor: 'middle', maxWidth: 780, measure: c.measure, lineHeight: 1.04, maxLines: 5 })
    const h = 150 + q.lines * 90
    const box = (y: number) => `${card(90, y, 900, h, PAPER, { r: 50 })}<g transform="translate(0 ${y + 140})">${q.svg}</g>`
    const answer = (label: string, x: number, y: number, fill: string, w = 430, size = 104) => `${card(x, y, w, 180, fill, { r: 56 })}${text(label, { x: x + w / 2, y: y + 90 + size * 0.35, size, anchor: 'middle' })}`
    const ask = `${bg(1080, 1920, b)}${title}${box(700)}${robot({ cx: 540, cy: (700 + h + 1500) / 2 + 12, w: Math.min(250, (1500 - 700 - h) * 0.78), eyes: 'wide', mouth: 'o', tilt: -6 })}${answer('ТОЧНО', 80, 1500, YELLOW)}${answer('НЕТОЧНО', 565, 1500, ORANGE)}`
    const at = Math.max(860, 330 + h + 90) // the verdict, under the question
    const why = para(c.v.why || z.why, { x: 540, y: at + 440, size: 54, anchor: 'middle', font: 'body', weight: 700, fill: ink, maxWidth: 880, measure: c.measure, maxLines: 4 })
    const big = yes ? 'ТОЧНО!' : 'НЕТОЧНО!'
    const reveal = `${bg(1080, 1920, b)}${box(330)}<g transform="rotate(-4 540 ${at + 140})">${card(130, at, 820, 280, yes ? YELLOW : ORANGE, { r: 70 })}${text(big, { x: 540, y: at + 208, size: fitSize(big, 700, 210, c.measure), anchor: 'middle' })}</g>${why.svg}${robot({ cx: 540, cy: 1710, w: 230, eyes: yes ? 'star' : 'wink', mouth: 'smile', tilt: 6 })}`
    return [ask, reveal]
  },
}

export const MORE: Template[] = [reelGuess, reelCar, reelCountdown, postMonth, postFact, postFind, storyQuiz, storyDiploma]