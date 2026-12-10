/**
 * The Instagram studio templates. Each one draws SVG from its editable fields (and the shop's
 * real kits), at Instagram's sizes: posts 1080×1350, stories and reels 1080×1920.
 * Default texts are in Macedonian and promise nothing the shop has not decided (no delivery times,
 * no invented reviews or prices).
 */
import {
  accentOn,
  backOut,
  bg,
  card,
  circle,
  clamp01,
  DISPLAY,
  easeInOut,
  easeOut,
  fitSize,
  gear,
  heart,
  inkOn,
  logo,
  logoLetter,
  NAVY,
  NAVY2,
  nextId,
  ORANGE,
  PAPER,
  para,
  pill,
  prog,
  robot,
  sparkle,
  starPoints,
  TEAL,
  text,
  THEME_OPTIONS,
  THEMES,
  YELLOW,
  type Eyes,
  type Measure,
  type Mouth,
} from './art'

export type Kit = {
  id: number
  title: string
  price: number | null
  stockRemaining: number | null
  stockTotal: number | null
  ageMin: number | null
  ageMax: number | null
  buildTimeMinutes: number | null
  shortDescription: string
  photo: string | null // data URL
}

export type FieldDef = {
  key: string
  label: string
  type: 'text' | 'textarea' | 'kit' | 'theme' | 'select'
  default: string
  options?: { value: string; label: string }[]
  help?: string
}

export type Ctx = {
  v: Record<string, string>
  kits: Kit[]
  handle: string | null
  measure: Measure
  /** A site illustration, pre-rendered: box-open, box-closed, gear, bulb, rocket, catapult, marble, wrench, bolt, nut, spring, peg, box-<0..20> */
  illus: (name: string, x: number, y: number, w: number, h: number, rotate?: number) => string
}

export type Template = {
  id: string
  group: 'post' | 'carousel' | 'story' | 'reel' | 'highlight'
  name: string
  w: number
  h: number
  fields: FieldDef[]
  caption: string
  /** Still images: one SVG body, or several for a carousel / set. */
  render?: (c: Ctx) => string | string[]
  /** Reels: the frame at time t (seconds). */
  frame?: (c: Ctx, t: number) => string
  duration?: number
  /** Exported without a background (to lay over your own video). */
  transparent?: boolean
}

const POST = { w: 1080, h: 1350 }
const TALL = { w: 1080, h: 1920 }
const theme = (key = 'theme', def = 'navy'): FieldDef => ({ key, label: 'Colour / Боја', type: 'theme', default: def, options: THEME_OPTIONS })
const kitField: FieldDef = { key: 'kit', label: 'Box / Кутија', type: 'kit', default: '' }
const TAGS = '#sklopi #склопи #дрвенииграчки #STEM #играчкизадеца #градење #DIY #македонија'

const pickKit = (c: Ctx) => c.kits.find((k) => String(k.id) === c.v.kit) ?? c.kits[0] ?? null
const priceText = (k: Kit | null) => (k && typeof k.price === 'number' ? `${new Intl.NumberFormat('mk-MK').format(k.price)} ден.` : 'Цена наскоро')
const ageText = (k: Kit | null) => (k?.ageMin && k?.ageMax ? `${k.ageMin}–${k.ageMax} год.` : '6–12 год.')

/** Kit photo in a rounded frame (or the box drawing when there is no photo). */
function photo(c: Ctx, k: Kit | null, x: number, y: number, w: number, h: number, rotate = 0) {
  const id = nextId('ph')
  const inner = k?.photo
    ? `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="40"/></clipPath></defs>
       <rect x="${x + 16}" y="${y + 16}" width="${w}" height="${h}" rx="40" fill="${NAVY}"/>
       <image href="${k.photo}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>
       <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="40" fill="none" stroke="${NAVY}" stroke-width="10"/>`
    : `${card(x, y, w, h, PAPER, { r: 40, stroke: 10 })}${c.illus('box-open', x + w * 0.18, y + h * 0.12, w * 0.64, h * 0.76)}`
  return rotate ? `<g transform="rotate(${rotate} ${x + w / 2} ${y + h / 2})">${inner}</g>` : inner
}

/** Logo bottom-left and the Instagram handle bottom-right. */
function footer(c: Ctx, w: number, h: number, bgColor: string) {
  const ink = inkOn(bgColor)
  const handle = c.handle ? text(`@${c.handle}`, { x: w - 70, y: h - 72, size: 40, anchor: 'end', font: 'body', weight: 700, fill: ink }) : ''
  return `${logo(70, h - 130, 230, ink)}${handle}`
}

/* ---------- POSTS --------------------------------------------------------------------------- */

const posts: Template[] = [
  {
    id: 'post-intro',
    group: 'post',
    name: 'Запознај го SKLOPI',
    ...POST,
    fields: [
      theme('theme', 'navy'),
      { key: 'title', label: 'Headline / Наслов', type: 'textarea', default: 'Дрвени комплети\nза градење' },
      { key: 'sub', label: 'Text / Текст', type: 'textarea', default: 'За љубопитни деца од 6 до 12 години.' },
      { key: 'tags', label: 'Tags, comma separated / Ознаки', type: 'text', default: 'Гради, Истражувај, Создавај' },
    ],
    caption: `Запознај го SKLOPI! 🧩\nДрвени комплети за градење за деца од 6 до 12 години: дрвени делови, јасни упатства и еден момент кога сè ќе „кликне“.\n\nНарачај преку линкот во био. Плаќаш при достава.\n\n${TAGS}`,
    render: (c) => {
      const b = THEMES[c.v.theme] ?? NAVY
      const ink = inkOn(b)
      const title = para(c.v.title, { x: 540, y: 820, size: 104, anchor: 'middle', fill: b === NAVY ? YELLOW : NAVY, maxWidth: 940, measure: c.measure, lineHeight: 0.95, maxLines: 3 })
      const sub = para(c.v.sub, { x: 540, y: title.bottom + 84, size: 44, anchor: 'middle', font: 'body', fill: ink, maxWidth: 860, measure: c.measure, maxLines: 2 })
      const tags = c.v.tags.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 3)
      const colors = [ORANGE, TEAL, YELLOW]
      const tagsSvg = tags
        .map((t, i) => pill(t.toUpperCase(), 540 + (i - (tags.length - 1) / 2) * 300, sub.bottom + 120, { measure: c.measure, fill: colors[i], size: 40, rotate: [-4, 3, -2][i] }))
        .join('')
      return `${bg(1080, 1350, b)}
        ${logo(540 - 330, 110, 660, ink)}
        ${robot({ cx: 540, cy: 520, w: 330, eyes: 'happy', mouth: 'smile', tilt: -5 })}
        ${sparkle(300, 470, 34, YELLOW)}${sparkle(800, 560, 26, ORANGE)}${sparkle(760, 400, 18, PAPER)}
        ${title.svg}${sub.svg}${tagsSvg}`
    },
  },
  {
    id: 'post-kit',
    group: 'post',
    name: 'Кутија во фокус',
    ...POST,
    fields: [
      kitField,
      theme('theme', 'orange'),
      { key: 'name', label: 'Name (empty = the box name) / Име', type: 'text', default: '' },
      { key: 'line', label: 'Text / Текст', type: 'textarea', default: '' },
      { key: 'cta', label: 'Call to action / Повик', type: 'text', default: 'Нарачај преку линкот во био' },
    ],
    caption: `Кутија во фокус 🔍\n\nЗа која возраст, колку време за градење и колку чини: сè е на сликата.\nНарачај преку линкот во био. Плаќаш при достава.\n\n${TAGS}`,
    render: (c) => {
      const k = pickKit(c)
      const b = THEMES[c.v.theme] ?? ORANGE
      const name = (c.v.name || k?.title || 'Нова кутија').toUpperCase()
      const size = fitSize(name, 940, 140, c.measure, 60)
      const line = c.v.line || k?.shortDescription || ''
      const facts = [ageText(k), k?.buildTimeMinutes ? `${k.buildTimeMinutes} мин.` : '', priceText(k)].filter(Boolean)
      const factColors = [YELLOW, TEAL, PAPER]
      const textY = 980
      const lineSvg = line ? para(line, { x: 540, y: textY + 70, size: 40, anchor: 'middle', font: 'body', fill: inkOn(b), maxWidth: 880, measure: c.measure, maxLines: 2 }).svg : ''
      return `${bg(1080, 1350, b)}
        ${photo(c, k, 160, 90, 760, 700, -2)}
        ${pill('ВО ФОКУС', 230, 110, { measure: c.measure, fill: YELLOW, size: 38, rotate: -6 })}
        ${text(name, { x: 540, y: textY - 60, size, anchor: 'middle', fill: b === NAVY ? YELLOW : NAVY })}
        ${lineSvg}
        ${facts.map((f, i) => pill(f, 540 + (i - (facts.length - 1) / 2) * 290, textY + 190, { measure: c.measure, fill: factColors[i], size: 40 })).join('')}
        ${text(c.v.cta, { x: 540, y: textY + 300, size: 44, anchor: 'middle', font: 'body', weight: 700, fill: inkOn(b) })}`
    },
  },
  {
    id: 'post-learn',
    group: 'post',
    name: 'Што учат децата',
    ...POST,
    fields: [
      theme('theme', 'paper'),
      { key: 'title', label: 'Headline / Наслов', type: 'textarea', default: 'Што учат децата\nсо SKLOPI?' },
      { key: 'l1', label: 'Point 1 / Точка 1', type: 'text', default: 'Инженерско размислување' },
      { key: 'l2', label: 'Point 2 / Точка 2', type: 'text', default: 'Трпение и фокус' },
      { key: 'l3', label: 'Point 3 / Точка 3', type: 'text', default: 'Креативност' },
      { key: 'l4', label: 'Point 4 / Точка 4', type: 'text', default: 'Вештини со раце' },
    ],
    caption: `Што учат децата додека градат? 🧠🔧\nСекоја кутија е мала инженерска авантура.\n\nКоја вештина е најважна за вашето дете? Напишете во коментар!\n\n${TAGS}`,
    render: (c) => {
      const b = THEMES[c.v.theme] ?? PAPER
      const title = para(c.v.title, { x: 540, y: 190, size: 100, anchor: 'middle', fill: b === NAVY ? YELLOW : NAVY, maxWidth: 940, measure: c.measure, lineHeight: 0.95, maxLines: 2 })
      const items = [c.v.l1, c.v.l2, c.v.l3, c.v.l4]
      const icons = [
        (x: number, y: number) => gear(x, y, 62, YELLOW),
        (x: number, y: number) => c.illus('bulb', x - 70, y - 70, 140, 140),
        (x: number, y: number) => sparkle(x, y, 62, ORANGE) + sparkle(x + 52, y - 42, 22, TEAL),
        (x: number, y: number) => c.illus('wrench', x - 70, y - 70, 140, 140, -20),
      ]
      const fills = [ORANGE, TEAL, YELLOW, PAPER]
      const cards = items
        .map((label, i) => {
          const x = 90 + (i % 2) * 470
          const y = 400 + Math.floor(i / 2) * 400
          const cardFill = fills[i] === b ? PAPER : fills[i]
          return `${card(x, y, 430, 350, cardFill)}${icons[i](x + 215, y + 120)}${para(label, { x: x + 215, y: y + 255, size: 52, anchor: 'middle', maxWidth: 380, measure: c.measure, lineHeight: 1, maxLines: 2 }).svg}`
        })
        .join('')
      return `${bg(1080, 1350, b, 'dots')}${title.svg}${cards}${footer(c, 1080, 1350, b)}`
    },
  },
  {
    id: 'post-made',
    group: 'post',
    name: 'Направено во Македонија',
    ...POST,
    fields: [
      theme('theme', 'orange'),
      { key: 'title', label: 'Headline / Наслов', type: 'textarea', default: 'НАПРАВЕНО\nВО\nМАКЕДОНИЈА' },
      { key: 'sub', label: 'Text / Текст', type: 'textarea', default: 'Мал македонски бренд за големи мали инженери.' },
    ],
    caption: `Направено во Македонија 🇲🇰\nМал бренд, големи идеи и многу дрвени делови.\n\n${TAGS}`,
    render: (c) => {
      const b = THEMES[c.v.theme] ?? ORANGE
      const lines = c.v.title.split('\n').slice(0, 4)
      const size = Math.min(230, ...lines.map((l) => fitSize(l, 900, 230, c.measure, 80)))
      const accent = b === NAVY ? [PAPER, ORANGE, YELLOW] : [NAVY, PAPER, NAVY]
      const startY = 360
      const big = lines
        .map((l, i) => text(l, { x: 90, y: startY + i * size * 0.92, size, fill: accent[i % 3], outline: b === NAVY ? 0 : 0.03, shadow: 0.035, shadowColor: b === NAVY ? ORANGE : NAVY }))
        .join('')
      const sub = para(c.v.sub, { x: 90, y: startY + lines.length * size * 0.92 + 40, size: 46, font: 'body', weight: 700, fill: inkOn(b), maxWidth: 640, measure: c.measure, maxLines: 3 })
      return `${bg(1080, 1350, b)}${big}${sub.svg}
        ${robot({ cx: 850, cy: 1010, w: 300, eyes: 'happy', mouth: 'smile', tilt: 8 })}
        ${footer(c, 1080, 1350, b)}`
    },
  },
  {
    id: 'post-faces',
    group: 'post',
    name: 'Кој Склопи си денес?',
    ...POST,
    fields: [
      theme('theme', 'yellow'),
      { key: 'title', label: 'Headline / Наслов', type: 'textarea', default: 'Кој Склопи\nси денес?' },
      { key: 'sub', label: 'Text / Текст', type: 'text', default: 'Напиши го бројот во коментар!' },
    ],
    caption: `Кој Склопи си денес? 🤖\nНапиши го бројот во коментар 👇\n\n${TAGS}`,
    render: (c) => {
      const b = THEMES[c.v.theme] ?? YELLOW
      const faces: [Eyes, Mouth, number][] = [
        ['happy', 'smile', -6],
        ['heart', 'smile', 4],
        ['wide', 'o', 0],
        ['wink', 'grin', -4],
        ['star', 'laugh', 6],
        ['pill', 'o', -3],
      ]
      const title = para(c.v.title, { x: 540, y: 170, size: 104, anchor: 'middle', fill: b === NAVY ? YELLOW : NAVY, maxWidth: 940, measure: c.measure, lineHeight: 0.95, maxLines: 2 })
      const grid = faces
        .map(([eyes, mouth, tilt], i) => {
          const cx = 200 + (i % 3) * 340
          const cy = 520 + Math.floor(i / 3) * 390
          return `${card(cx - 150, cy - 160, 300, 340, PAPER)}${robot({ cx, cy, w: 210, eyes, mouth, tilt })}${circle(cx - 118, cy - 128, 40, NAVY)}${text(String(i + 1), { x: cx - 118, y: cy - 112, size: 50, anchor: 'middle', fill: YELLOW })}`
        })
        .join('')
      return `${bg(1080, 1350, b)}${title.svg}${grid}${text(c.v.sub, { x: 540, y: 1230, size: 46, anchor: 'middle', font: 'body', weight: 700, fill: inkOn(b) })}`
    },
  },
  {
    id: 'post-words',
    group: 'post',
    name: 'Гради. Истражувај. Создавај.',
    ...POST,
    fields: [
      theme('theme', 'navy'),
      { key: 'w1', label: 'Line 1 / Ред 1', type: 'text', default: 'ГРАДИ.' },
      { key: 'w2', label: 'Line 2 / Ред 2', type: 'text', default: 'ИСТРАЖУВАЈ.' },
      { key: 'w3', label: 'Line 3 / Ред 3', type: 'text', default: 'СОЗДАВАЈ.' },
    ],
    caption: `Гради. Истражувај. Создавај. 🛠️\n\n${TAGS}`,
    render: (c) => {
      const b = THEMES[c.v.theme] ?? NAVY
      const words = [c.v.w1, c.v.w2, c.v.w3]
      const size = Math.min(...words.map((w) => fitSize(w, 920, 250, c.measure, 80)))
      const colors = b === NAVY ? [PAPER, ORANGE, YELLOW] : [NAVY, PAPER, NAVY]
      const ws = words.map((w, i) => text(w, { x: 80, y: 430 + i * size * 1.05, size, fill: colors[i], outline: b === NAVY ? 0 : 0.03, shadow: 0.035, shadowColor: b === NAVY ? NAVY2 : NAVY })).join('')
      return `${bg(1080, 1350, b)}${ws}${robot({ cx: 870, cy: 210, w: 230, eyes: 'happy', mouth: 'smile', tilt: 10 })}${footer(c, 1080, 1350, b)}`
    },
  },
  {
    id: 'post-soon',
    group: 'post',
    name: 'Нова кутија наскоро',
    ...POST,
    fields: [
      theme('theme', 'navy'),
      { key: 'title', label: 'Headline / Наслов', type: 'textarea', default: 'НОВА КУТИЈА\nНАСКОРО' },
      { key: 'sub', label: 'Text / Текст', type: 'textarea', default: 'Погоди што ќе градиме следно!' },
    ],
    caption: `Нешто ново се гради… 👀\nПогоди што ќе биде следната кутија и напиши во коментар!\n\n${TAGS}`,
    render: (c) => {
      const b = THEMES[c.v.theme] ?? NAVY
      const title = para(c.v.title, { x: 540, y: 220, size: 130, anchor: 'middle', fill: b === NAVY ? YELLOW : NAVY, maxWidth: 960, measure: c.measure, lineHeight: 0.92, maxLines: 2, shadow: 0.03, shadowColor: b === NAVY ? ORANGE : PAPER })
      const q = `<g transform="rotate(10 760 560)">${circle(760, 560, 110, ORANGE)}<circle cx="760" cy="560" r="110" fill="none" stroke="${NAVY}" stroke-width="12"/>${text('?', { x: 760, y: 625, size: 190, anchor: 'middle', fill: NAVY })}</g>`
      return `${bg(1080, 1350, b)}${title.svg}${c.illus('box-closed', 250, 430, 580, 580)}${q}
        ${sparkle(220, 520, 36, YELLOW)}${sparkle(880, 900, 28, TEAL)}
        ${para(c.v.sub, { x: 540, y: 1100, size: 52, anchor: 'middle', font: 'body', weight: 700, fill: inkOn(b), maxWidth: 900, measure: c.measure, maxLines: 2 }).svg}`
    },
  },
  {
    id: 'post-giveaway',
    group: 'post',
    name: 'Наградна игра',
    ...POST,
    fields: [
      theme('theme', 'orange'),
      { key: 'title', label: 'Headline / Наслов', type: 'text', default: 'НАГРАДНА ИГРА' },
      { key: 'prize', label: 'Prize / Награда', type: 'textarea', default: 'Освои кутија по избор!' },
      { key: 'rules', label: 'Rules / Правила', type: 'textarea', default: '1. Следи го профилот\n2. Лајкни ја објавата\n3. Означи двајца пријатели' },
      { key: 'until', label: 'Ends / Трае до', type: 'text', default: 'Трае до: __.__.' },
    ],
    caption: `🎁 НАГРАДНА ИГРА 🎁\n\n[Наградата]\n\nКако да учествуваш:\n1. Следи го профилот\n2. Лајкни ја објавата\n3. Означи двајца пријатели во коментар\n\nДобитникот го објавуваме на [датум]. Instagram не е поврзан со наградната игра.\n\n${TAGS}`,
    render: (c) => {
      const b = THEMES[c.v.theme] ?? ORANGE
      const size = fitSize(c.v.title, 940, 150, c.measure, 70)
      const confetti = [
        [120, 140, ORANGE, 0], [940, 120, TEAL, 30], [880, 330, YELLOW, 60], [150, 420, PAPER, 15], [990, 620, YELLOW, 45], [80, 760, TEAL, 70],
      ]
        .map(([x, y, f, r]) => `<rect x="${x}" y="${y}" width="44" height="22" rx="6" fill="${f}" stroke="${NAVY}" stroke-width="5" transform="rotate(${r} ${x} ${y})"/>`)
        .join('')
      const prize = para(c.v.prize, { x: 540, y: 560, size: 76, anchor: 'middle', fill: NAVY, maxWidth: 760, measure: c.measure, lineHeight: 1, maxLines: 2 })
      const rules = para(c.v.rules, { x: 170, y: 860, size: 46, font: 'body', weight: 700, fill: NAVY, maxWidth: 740, measure: c.measure, lineHeight: 1.35, maxLines: 4 })
      return `${bg(1080, 1350, b)}${confetti}
        ${text(c.v.title, { x: 540, y: 250, size, anchor: 'middle', fill: b === NAVY ? YELLOW : PAPER, outline: 0.04, shadow: 0.04 })}
        ${card(130, 400, 820, 300, YELLOW)}${prize.svg}
        ${card(130, 760, 820, 330, PAPER)}${rules.svg}
        ${text(c.v.until, { x: 540, y: 1180, size: 48, anchor: 'middle', font: 'body', weight: 700, fill: inkOn(b) })}
        ${robot({ cx: 900, cy: 1170, w: 190, eyes: 'star', mouth: 'laugh', tilt: 12 })}`
    },
  },
  {
    id: 'post-review',
    group: 'post',
    name: 'Мислење од купувач',
    ...POST,
    fields: [
      theme('theme', 'teal'),
      { key: 'quote', label: 'Review (real words only!) / Мислење', type: 'textarea', default: 'Тука оди вистинското мислење од купувач.', help: 'Use only real reviews you received. / Само вистински мислења.' },
      { key: 'who', label: 'Who / Кој', type: 'text', default: 'Име, град' },
      kitField,
    ],
    caption: `Ви благодариме за убавите зборови! 💛\n\n${TAGS}`,
    render: (c) => {
      const b = THEMES[c.v.theme] ?? TEAL
      const k = pickKit(c)
      const q = para(`„${c.v.quote}“`, { x: 540, y: 520, size: 64, anchor: 'middle', fill: NAVY, maxWidth: 780, measure: c.measure, lineHeight: 1.08, maxLines: 6 })
      return `${bg(1080, 1350, b)}
        ${card(100, 260, 880, 760, PAPER)}
        ${text('“', { x: 170, y: 470, size: 300, fill: ORANGE })}
        ${q.svg}
        ${text(c.v.who, { x: 540, y: Math.max(q.bottom + 110, 900), size: 44, anchor: 'middle', font: 'body', weight: 700, fill: NAVY })}
        ${k ? text(k.title, { x: 540, y: Math.max(q.bottom + 165, 955), size: 38, anchor: 'middle', font: 'body', fill: NAVY, opacity: 0.7 }) : ''}
        ${robot({ cx: 920, cy: 250, w: 180, eyes: 'heart', mouth: 'smile', tilt: 10 })}
        ${footer(c, 1080, 1350, b)}`
    },
  },
]

/* ---------- CAROUSELS ------------------------------------------------------------------------ */

function slideFrame(c: Ctx, b: string, i: number, n: number, body: string) {
  const counter = text(`${i}/${n}`, { x: 1010, y: 90, size: 40, anchor: 'end', font: 'body', weight: 700, fill: inkOn(b), opacity: 0.8 })
  return `${bg(1080, 1350, b)}${counter}${body}${footer(c, 1080, 1350, b)}`
}

function cover(c: Ctx, b: string, title: string, sub: string) {
  const t = para(title, { x: 540, y: 400, size: 130, anchor: 'middle', fill: b === NAVY ? YELLOW : NAVY, maxWidth: 940, measure: c.measure, lineHeight: 0.92, maxLines: 3, shadow: 0.03, shadowColor: b === NAVY ? ORANGE : PAPER })
  return `${bg(1080, 1350, b)}${t.svg}
    ${robot({ cx: 540, cy: t.bottom + 290, w: 300, eyes: 'happy', mouth: 'smile', tilt: -6 })}
    ${text(sub, { x: 540, y: t.bottom + 560, size: 46, anchor: 'middle', font: 'body', weight: 700, fill: inkOn(b) })}
    <path d="M 900 1250 h 90 m -32 -32 l 32 32 l -32 32" fill="none" stroke="${inkOn(b)}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
    ${logo(70, 1220, 230, inkOn(b))}`
}

const howSteps = [
  ['Избери кутија', 'На страницата избери ја градбата што ти се допаѓа.'],
  ['Нарачај', 'Пополни ја кратката форма. Без плаќање однапред.'],
  ['Порака на Viber', 'Ти пишуваме кога кутијата е подготвена и тргнува.'],
  ['Гради!', 'Плаќаш при достава и почнуваш со градење.'],
]

const faq = [
  ['За која возраст се?', 'Дизајнирани се за деца од 6 до 12 години. Препорачуваме возрасен да помага.'],
  ['Како се плаќа?', 'Плаќате во готово при достава. Нема плаќање однапред.'],
  ['Како нарачувам?', 'На страницата: изберете кутија и пополнете ја формата. Ние ви пишуваме на Viber.'],
]

const carousels: Template[] = [
  {
    id: 'carousel-how',
    group: 'carousel',
    name: 'Како работи (5 слајдови)',
    ...POST,
    fields: [
      theme('theme', 'navy'),
      { key: 'cover', label: 'Cover title / Насловна', type: 'textarea', default: 'КАКО ДО\nТВОЈАТА\nКУТИЈА?' },
      ...howSteps.flatMap(([t, d], i) => [
        { key: `t${i + 1}`, label: `Step ${i + 1} title / Чекор ${i + 1}`, type: 'text' as const, default: t },
        { key: `d${i + 1}`, label: `Step ${i + 1} text / Текст ${i + 1}`, type: 'textarea' as const, default: d },
      ]),
    ],
    caption: `Како до твојата SKLOPI кутија? 👉 Лизгај!\n\n1. Избери кутија\n2. Нарачај (без плаќање однапред)\n3. Порака на Viber\n4. Плаќаш при достава и градиш!\n\nЛинкот е во био.\n\n${TAGS}`,
    render: (c) => {
      const b = THEMES[c.v.theme] ?? NAVY
      const icons = [
        () => c.illus('box-open', 370, 230, 340, 340),
        () => `${card(390, 250, 300, 300, PAPER, { r: 30 })}${[0, 1, 2].map((i) => `<rect x="430" y="${300 + i * 70}" width="${[220, 180, 120][i]}" height="34" rx="17" fill="${[YELLOW, TEAL, ORANGE][i]}" stroke="${NAVY}" stroke-width="6"/>`).join('')}`,
        () => `<path d="M 380 260 h 320 a 40 40 0 0 1 40 40 v 160 a 40 40 0 0 1 -40 40 h -170 l -70 60 l 10 -60 h -90 a 40 40 0 0 1 -40 -40 v -160 a 40 40 0 0 1 40 -40 z" fill="${PAPER}" stroke="${NAVY}" stroke-width="10" stroke-linejoin="round"/>${[0, 1, 2].map((i) => `<circle cx="${470 + i * 70}" cy="380" r="18" fill="${NAVY}"/>`).join('')}`,
        () => robot({ cx: 540, cy: 400, w: 300, eyes: 'star', mouth: 'laugh' }),
      ]
      const slides = howSteps.map((_, i) => {
        const fill = [ORANGE, YELLOW, TEAL, PAPER][i]
        const title = para(c.v[`t${i + 1}`], { x: 540, y: 760, size: 110, anchor: 'middle', fill: b === NAVY ? YELLOW : NAVY, maxWidth: 940, measure: c.measure, lineHeight: 0.95, maxLines: 2 })
        const body = para(c.v[`d${i + 1}`], { x: 540, y: title.bottom + 90, size: 48, anchor: 'middle', font: 'body', fill: inkOn(b), maxWidth: 820, measure: c.measure, maxLines: 3 })
        const num = `${circle(160, 170, 80, fill)}<circle cx="160" cy="170" r="80" fill="none" stroke="${NAVY}" stroke-width="10"/>${text(String(i + 1), { x: 160, y: 210, size: 120, anchor: 'middle', fill: NAVY })}`
        return slideFrame(c, b, i + 2, 5, `${num}${icons[i]()}${title.svg}${body.svg}`)
      })
      return [cover(c, b, c.v.cover, 'Лизгај'), ...slides]
    },
  },
  {
    id: 'carousel-faq',
    group: 'carousel',
    name: 'Прашања (4 слајда)',
    ...POST,
    fields: [
      theme('theme', 'yellow'),
      { key: 'cover', label: 'Cover title / Насловна', type: 'textarea', default: 'ЧЕСТИ\nПРАШАЊА' },
      ...faq.flatMap(([q, a], i) => [
        { key: `q${i + 1}`, label: `Question ${i + 1} / Прашање ${i + 1}`, type: 'text' as const, default: q },
        { key: `a${i + 1}`, label: `Answer ${i + 1} / Одговор ${i + 1}`, type: 'textarea' as const, default: a },
      ]),
    ],
    caption: `Ги собравме најчестите прашања 👉 Лизгај!\nИмаш друго прашање? Пиши ни во коментар или во порака.\n\n${TAGS}`,
    render: (c) => {
      const b = THEMES[c.v.theme] ?? YELLOW
      const slides = faq.map((_, i) => {
        const q = para(c.v[`q${i + 1}`], { x: 140, y: 380, size: 100, fill: NAVY, maxWidth: 680, measure: c.measure, lineHeight: 0.95, maxLines: 3 })
        const a = para(c.v[`a${i + 1}`], { x: 160, y: q.bottom + 220, size: 50, font: 'body', fill: NAVY, maxWidth: 760, measure: c.measure, lineHeight: 1.25, maxLines: 5 })
        return slideFrame(
          c,
          b,
          i + 2,
          4,
          `${card(90, 230, 900, q.bottom - 160, PAPER)}${text('?', { x: 905, y: 380, size: 170, fill: ORANGE, anchor: 'middle', outline: 0.04 })}${q.svg}
           ${card(90, q.bottom + 110, 900, a.bottom - q.bottom + 30, b === NAVY ? YELLOW : PAPER)}${a.svg}
           ${robot({ cx: 880, cy: 1110, w: 170, eyes: 'wink', mouth: 'smile', tilt: 8 })}`,
        )
      })
      return [cover(c, b, c.v.cover, 'Лизгај'), ...slides]
    },
  },
]

/* ---------- STORIES ------------------------------------------------------------------------- */

const stories: Template[] = [
  {
    id: 'story-countdown',
    group: 'story',
    name: 'Одбројување',
    ...TALL,
    fields: [
      theme('theme', 'navy'),
      { key: 'top', label: 'Top text / Горе', type: 'text', default: 'НОВА КУТИЈА ЗА' },
      { key: 'num', label: 'Number / Број', type: 'text', default: '3' },
      { key: 'unit', label: 'Unit / Единица', type: 'text', default: 'ДЕНА' },
      { key: 'sub', label: 'Text / Текст', type: 'textarea', default: 'Вклучи потсетник!' },
    ],
    caption: '',
    render: (c) => {
      const b = THEMES[c.v.theme] ?? NAVY
      const acc = b === NAVY ? YELLOW : NAVY
      return `${bg(1080, 1920, b)}
        ${text(c.v.top, { x: 540, y: 520, size: fitSize(c.v.top, 940, 120, c.measure), anchor: 'middle', fill: inkOn(b) })}
        ${text(c.v.num, { x: 540, y: 1000, size: 480, anchor: 'middle', fill: acc, shadow: 0.03, shadowColor: b === NAVY ? ORANGE : PAPER })}
        ${text(c.v.unit, { x: 540, y: 1150, size: 120, anchor: 'middle', fill: inkOn(b) })}
        ${para(c.v.sub, { x: 540, y: 1330, size: 52, anchor: 'middle', font: 'body', weight: 700, fill: inkOn(b), maxWidth: 860, measure: c.measure, maxLines: 2 }).svg}
        ${robot({ cx: 540, cy: 260, w: 220, eyes: 'pill', mouth: 'o', glow: 1 })}
        ${logo(540 - 160, 1720, 320, inkOn(b))}`
    },
  },
  {
    id: 'story-stock',
    group: 'story',
    name: 'Останаа само…',
    ...TALL,
    fields: [
      kitField,
      theme('theme', 'orange'),
      { key: 'num', label: 'Number (empty = stock from admin) / Број', type: 'text', default: '' },
      { key: 'cta', label: 'Call to action / Повик', type: 'text', default: 'Линкот е во био' },
    ],
    caption: '',
    render: (c) => {
      const k = pickKit(c)
      const b = THEMES[c.v.theme] ?? ORANGE
      const num = c.v.num || (k?.stockRemaining != null ? String(k.stockRemaining) : '?')
      return `${bg(1080, 1920, b)}
        ${text('ОСТАНАА САМО', { x: 540, y: 260, size: 110, anchor: 'middle', fill: inkOn(b) })}
        ${text(num, { x: 540, y: 640, size: 380, anchor: 'middle', fill: b === NAVY ? YELLOW : PAPER, outline: 0.03, shadow: 0.03 })}
        ${text(num === '1' ? 'КУТИЈА' : 'КУТИИ', { x: 540, y: 770, size: 100, anchor: 'middle', fill: inkOn(b) })}
        ${photo(c, k, 190, 880, 700, 640, 3)}
        ${k ? pill(k.title.toUpperCase(), 540, 1560, { measure: c.measure, fill: YELLOW, size: 52, rotate: -3 }) : ''}
        ${text(c.v.cta, { x: 540, y: 1760, size: 56, anchor: 'middle', font: 'body', weight: 700, fill: inkOn(b) })}`
    },
  },
  {
    id: 'story-order',
    group: 'story',
    name: 'Нарачај за 1 минута',
    ...TALL,
    fields: [
      theme('theme', 'teal'),
      { key: 'title', label: 'Headline / Наслов', type: 'textarea', default: 'НАРАЧАЈ\nЗА 1 МИНУТА' },
      { key: 's1', label: 'Step 1 / Чекор 1', type: 'text', default: 'Избери кутија' },
      { key: 's2', label: 'Step 2 / Чекор 2', type: 'text', default: 'Пополни ја формата' },
      { key: 's3', label: 'Step 3 / Чекор 3', type: 'text', default: 'Плати при достава' },
      { key: 'cta', label: 'Call to action / Повик', type: 'text', default: 'ЛИНКОТ Е ВО БИО' },
    ],
    caption: '',
    render: (c) => {
      const b = THEMES[c.v.theme] ?? TEAL
      const title = para(c.v.title, { x: 540, y: 420, size: 140, anchor: 'middle', fill: b === NAVY ? YELLOW : NAVY, maxWidth: 960, measure: c.measure, lineHeight: 0.92, maxLines: 2 })
      const steps = [c.v.s1, c.v.s2, c.v.s3]
        .map((s, i) => {
          const y = 760 + i * 230
          return `${card(140, y, 800, 170, PAPER)}${circle(240, y + 85, 56, [ORANGE, YELLOW, TEAL === b ? ORANGE : TEAL][i])}<circle cx="240" cy="${y + 85}" r="56" fill="none" stroke="${NAVY}" stroke-width="8"/>${text(String(i + 1), { x: 240, y: y + 115, size: 84, anchor: 'middle' })}${text(s, { x: 330, y: y + 108, size: 62, fill: NAVY })}`
        })
        .join('')
      return `${bg(1080, 1920, b)}${title.svg}${steps}
        <path d="M 540 1620 v -90 m -40 40 l 40 -40 l 40 40" fill="none" stroke="${inkOn(b)}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
        ${pill(c.v.cta, 540, 1700, { measure: c.measure, fill: YELLOW, size: 60 })}
        ${robot({ cx: 880, cy: 280, w: 200, eyes: 'wink', mouth: 'smile', tilt: 10 })}`
    },
  },
  {
    id: 'story-poll',
    group: 'story',
    name: 'Анкета: која следна?',
    ...TALL,
    fields: [
      theme('theme', 'yellow'),
      { key: 'title', label: 'Question / Прашање', type: 'textarea', default: 'КОЈА КУТИЈА\nДА БИДЕ СЛЕДНА?' },
    ],
    caption: '',
    render: (c) => {
      const b = THEMES[c.v.theme] ?? YELLOW
      const title = para(c.v.title, { x: 540, y: 470, size: 130, anchor: 'middle', fill: b === NAVY ? YELLOW : NAVY, maxWidth: 960, measure: c.measure, lineHeight: 0.92, maxLines: 3 })
      return `${bg(1080, 1920, b)}${title.svg}
        <rect x="140" y="900" width="800" height="380" rx="40" fill="none" stroke="${inkOn(b)}" stroke-width="8" stroke-dasharray="26 20" opacity="0.6"/>
        ${robot({ cx: 540, cy: 1560, w: 300, eyes: 'wide', mouth: 'o', tilt: -6 })}
        ${sparkle(250, 1500, 40, ORANGE)}${sparkle(850, 1620, 30, TEAL)}`
    },
  },
  {
    id: 'story-this-or-that',
    group: 'story',
    name: 'Ова или она?',
    ...TALL,
    fields: [
      { key: 'a', label: 'Option A / Опција А', type: 'text', default: 'КАТАПУЛТА' },
      { key: 'b', label: 'Option B / Опција Б', type: 'text', default: 'ТРКАЧКА КОЛА' },
    ],
    caption: '',
    render: (c) => {
      const sa = fitSize(c.v.a, 900, 150, c.measure)
      const sb = fitSize(c.v.b, 900, 150, c.measure)
      return `<rect width="1080" height="960" fill="${ORANGE}"/><rect y="960" width="1080" height="960" fill="${NAVY}"/>
        ${text(c.v.a, { x: 540, y: 560, size: sa, anchor: 'middle', fill: NAVY })}
        ${text(c.v.b, { x: 540, y: 1480, size: sb, anchor: 'middle', fill: YELLOW })}
        ${circle(540, 960, 150, PAPER)}<circle cx="540" cy="960" r="150" fill="none" stroke="${NAVY}" stroke-width="12"/>
        ${text('ИЛИ', { x: 540, y: 1000, size: 110, anchor: 'middle' })}
        ${robot({ cx: 880, cy: 230, w: 200, eyes: 'wide', mouth: 'o', tilt: 10 })}`
    },
  },
  {
    id: 'story-qa',
    group: 'story',
    name: 'Прашај го Склопи',
    ...TALL,
    fields: [theme('theme', 'navy'), { key: 'title', label: 'Headline / Наслов', type: 'textarea', default: 'ПРАШАЈ ГО\nСКЛОПИ' }],
    caption: '',
    render: (c) => {
      const b = THEMES[c.v.theme] ?? NAVY
      const title = para(c.v.title, { x: 540, y: 330, size: 150, anchor: 'middle', fill: b === NAVY ? YELLOW : NAVY, maxWidth: 960, measure: c.measure, lineHeight: 0.92, maxLines: 2, shadow: 0.03, shadowColor: b === NAVY ? ORANGE : PAPER })
      return `${bg(1080, 1920, b)}${title.svg}
        ${robot({ cx: 540, cy: 760, w: 400, eyes: 'pill', mouth: 'o', glow: 1, tilt: -4 })}
        <rect x="140" y="1100" width="800" height="420" rx="40" fill="none" stroke="${inkOn(b)}" stroke-width="8" stroke-dasharray="26 20" opacity="0.55"/>
        ${logo(540 - 160, 1720, 320, inkOn(b))}`
    },
  },
  {
    id: 'story-shipped',
    group: 'story',
    name: 'Нарачките тргнаа!',
    ...TALL,
    fields: [
      theme('theme', 'orange'),
      { key: 'title', label: 'Headline / Наслов', type: 'textarea', default: 'НАРАЧКИТЕ\nТРГНАА!' },
      { key: 'sub', label: 'Text / Текст', type: 'textarea', default: 'Ви благодариме на сите што нарачаа.' },
    ],
    caption: '',
    render: (c) => {
      const b = THEMES[c.v.theme] ?? ORANGE
      const title = para(c.v.title, { x: 540, y: 420, size: 160, anchor: 'middle', fill: b === NAVY ? YELLOW : NAVY, maxWidth: 960, measure: c.measure, lineHeight: 0.92, maxLines: 2, shadow: 0.03, shadowColor: b === NAVY ? ORANGE : PAPER })
      const boxes = [
        [190, 820, -8], [560, 760, 6], [380, 1080, 2],
      ]
        .map(([x, y, r]) => c.illus('box-closed', x, y, 340, 340, r))
        .join('')
      const lines = `<path d="M 90 900 h 70 M 60 960 h 90 M 90 1020 h 70" stroke="${NAVY}" stroke-width="16" stroke-linecap="round"/>`
      return `${bg(1080, 1920, b)}${title.svg}${lines}${boxes}
        ${heart(880, 820, 50, YELLOW)}${heart(940, 950, 32, PAPER)}
        ${para(c.v.sub, { x: 540, y: 1560, size: 56, anchor: 'middle', font: 'body', weight: 700, fill: inkOn(b), maxWidth: 880, measure: c.measure, maxLines: 2 }).svg}
        ${logo(540 - 160, 1730, 320, inkOn(b))}`
    },
  },
  {
    id: 'story-kit',
    group: 'story',
    name: 'Кутија (приказна)',
    ...TALL,
    fields: [kitField, theme('theme', 'navy'), { key: 'cta', label: 'Call to action / Повик', type: 'text', default: 'НАРАЧАЈ' }],
    caption: '',
    render: (c) => {
      const k = pickKit(c)
      const b = THEMES[c.v.theme] ?? NAVY
      const name = (k?.title ?? 'Нова кутија').toUpperCase()
      return `${bg(1080, 1920, b)}${photo(c, k, 110, 170, 860, 980, -2)}
        ${text(name, { x: 540, y: 1340, size: fitSize(name, 940, 150, c.measure), anchor: 'middle', fill: b === NAVY ? YELLOW : NAVY })}
        ${text(`${ageText(k)}  ·  ${priceText(k)}`, { x: 540, y: 1440, size: 56, anchor: 'middle', font: 'body', weight: 700, fill: inkOn(b) })}
        ${pill(c.v.cta, 540, 1600, { measure: c.measure, fill: ORANGE, size: 64 })}
        ${logo(540 - 160, 1740, 320, inkOn(b))}`
    },
  },
]

/* ---------- REELS --------------------------------------------------------------------------- */

const LETTER_X = [186, 352, 536, 669, 930, 1100, 1158] // wordmark slices (logo-art)

const reels: Template[] = [
  {
    id: 'reel-logo',
    group: 'reel',
    name: 'Лого (6 сек.)',
    ...TALL,
    duration: 6,
    fields: [
      theme('theme', 'navy'),
      { key: 'tagline', label: 'Tagline / Слоган', type: 'textarea', default: 'Дрвени комплети за градење\nза деца од 6 до 12 години' },
      { key: 'end', label: 'Last line / Последен ред', type: 'text', default: 'Линкот е во био' },
    ],
    caption: `SKLOPI 🤖🧩\nДрвени комплети за градење за љубопитни деца.\n\n${TAGS}`,
    frame: (c, t) => {
      const b = THEMES[c.v.theme] ?? NAVY
      const ink = inkOn(b)
      const s = 900 / 972
      const letters = [0, 1, 2, 3, 4, 5]
        .map((i) => {
          const p = backOut(prog(t, 0.2 + i * 0.16, 0.55))
          const dy = (1 - p) * 700
          const op = clamp01(prog(t, 0.2 + i * 0.16, 0.15))
          const cx = (LETTER_X[i] + LETTER_X[i + 1]) / 2
          const pop = i === 3 ? 1 + 0.15 * Math.sin(Math.PI * prog(t, 1.4, 0.4)) : 1
          return `<g opacity="${op}" transform="translate(0 ${dy}) translate(${cx} 419) scale(${pop}) translate(${-cx} -419)">${logoLetter(i, ink)}</g>`
        })
        .join('')
      const glow = Math.max(0, Math.sin(Math.PI * prog(t, 1.8, 1.2)))
      const word = `<g transform="translate(90 720) scale(${s}) translate(-186 -246)">${letters}</g>`
      const robo = robot({ cx: 540, cy: 1180, w: 380 * easeOut(prog(t, 1.6, 0.5)) + 0.01, eyes: t > 2.6 ? 'happy' : 'pill', mouth: t > 2.6 ? 'smile' : 'o', glow, tilt: -5 * Math.sin(t * 2) })
      const tag = para(c.v.tagline, { x: 540, y: 1520, size: 60, anchor: 'middle', font: 'body', weight: 700, fill: ink, maxWidth: 940, measure: c.measure, maxLines: 2, opacity: easeOut(prog(t, 2.8, 0.6)) })
      const end = text(c.v.end, { x: 540, y: 1740, size: 64, anchor: 'middle', fill: b === NAVY ? YELLOW : NAVY, opacity: easeOut(prog(t, 3.8, 0.5)) })
      return `${bg(1080, 1920, b)}${word}${robo}${tag.svg}${end}`
    },
  },
  {
    id: 'reel-box',
    group: 'reel',
    name: 'Што има во кутијата? (8 сек.)',
    ...TALL,
    duration: 8,
    fields: [
      theme('theme', 'orange'),
      { key: 'q', label: 'Question / Прашање', type: 'textarea', default: 'ШТО ИМА ВО\nКУТИЈАТА?' },
      { key: 'a', label: 'Answer / Одговор', type: 'textarea', default: 'Дрвени делови, јасни упатства\nи многу забава.' },
    ],
    caption: `Што има во SKLOPI кутијата? 📦✨\nДрвени делови, јасни упатства и еден момент кога сè ќе „кликне“.\n\n${TAGS}`,
    frame: (c, t) => {
      const b = THEMES[c.v.theme] ?? ORANGE
      const shake = t > 0.4 && t < 1.2 ? Math.sin(t * 60) * 5 : 0
      const open = Math.round(easeInOut(prog(t, 1.2, 0.9)) * 20)
      const box = `<g transform="rotate(${shake} 540 1250)">${c.illus(`box-${open}`, 240, 900, 600, 600)}</g>`
      const parts: [string, number, number, number][] = [
        ['gear', -360, -330, 260],
        ['marble', 300, -400, -200],
        ['bolt', -40, -460, 160],
        ['peg', 380, -180, 300],
        ['spring', -400, -110, -240],
      ]
      const fly = parts
        .map(([name, dx, dy, rot], i) => {
          const p = easeOut(prog(t, 2.1 + i * 0.08, 0.9))
          if (p <= 0) return ''
          const x = 540 + dx * p - 80
          const y = 1060 + dy * p - (1 - Math.pow(2 * p - 1, 2)) * 90 - 80
          return c.illus(name, x, y, 160, 160, rot * p)
        })
        .join('')
      const q = para(c.v.q, { x: 540, y: 330, size: 140, anchor: 'middle', fill: b === NAVY ? YELLOW : NAVY, maxWidth: 960, measure: c.measure, lineHeight: 0.92, maxLines: 2, opacity: easeOut(prog(t, 0.1, 0.5)) })
      const a = para(c.v.a, { x: 540, y: 1660, size: 56, anchor: 'middle', font: 'body', weight: 700, fill: inkOn(b), maxWidth: 940, measure: c.measure, maxLines: 2, opacity: easeOut(prog(t, 3.6, 0.6)) })
      const end = t > 5.6 ? `<g opacity="${easeOut(prog(t, 5.6, 0.5))}">${logo(540 - 200, 1790, 400, inkOn(b))}</g>` : ''
      return `${bg(1080, 1920, b)}${q.svg}${fly}${box}${a.svg}${end}`
    },
  },
  {
    id: 'reel-reasons',
    group: 'reel',
    name: '3 причини (12 сек.)',
    ...TALL,
    duration: 12,
    fields: [
      theme('theme', 'navy'),
      { key: 'title', label: 'Title / Наслов', type: 'textarea', default: '3 ПРИЧИНИ\nЗА SKLOPI' },
      { key: 'r1', label: 'Reason 1 / Причина 1', type: 'textarea', default: 'Наместо екран: градење со раце' },
      { key: 'r2', label: 'Reason 2 / Причина 2', type: 'textarea', default: 'Учат како работат машините' },
      { key: 'r3', label: 'Reason 3 / Причина 3', type: 'textarea', default: 'Готовата градба навистина работи' },
      { key: 'end', label: 'Last line / Последен ред', type: 'text', default: 'Линкот е во био' },
    ],
    caption: `3 причини за SKLOPI 👇\n\n1. Наместо екран: градење со раце\n2. Учат како работат машините\n3. Готовата градба навистина работи\n\nКоја е твојата причина?\n\n${TAGS}`,
    frame: (c, t) => {
      const b = THEMES[c.v.theme] ?? NAVY
      const acc = b === NAVY ? YELLOW : NAVY
      const titleOp = 1 - easeOut(prog(t, 2.2, 0.4))
      const title = titleOp > 0 ? para(c.v.title, { x: 540, y: 820, size: 170, anchor: 'middle', fill: acc, maxWidth: 960, measure: c.measure, lineHeight: 0.92, maxLines: 2, opacity: titleOp * easeOut(prog(t, 0.1, 0.5)), shadow: 0.03, shadowColor: b === NAVY ? ORANGE : PAPER }).svg : ''
      const fills = [ORANGE, YELLOW, TEAL]
      const cards = [0, 1, 2]
        .map((i) => {
          const start = 2.5 + i * 2.5
          const inP = backOut(prog(t, start, 0.55))
          const outP = i < 2 ? easeInOut(prog(t, start + 2.2, 0.35)) : easeInOut(prog(t, 10, 0.35))
          if (inP <= 0 || outP >= 1) return ''
          const x = (1 - inP) * 1100 - outP * 1100
          const body = para(c.v[`r${i + 1}`], { x: 540, y: 1080, size: 96, anchor: 'middle', fill: NAVY, maxWidth: 760, measure: c.measure, lineHeight: 1, maxLines: 3 })
          return `<g transform="translate(${x} 0)">${card(110, 620, 860, 760, fills[i], { r: 50 })}${circle(540, 820, 100, PAPER)}<circle cx="540" cy="820" r="100" fill="none" stroke="${NAVY}" stroke-width="10"/>${text(String(i + 1), { x: 540, y: 870, size: 150, anchor: 'middle' })}${body.svg}</g>`
        })
        .join('')
      const endP = easeOut(prog(t, 10.2, 0.5))
      const end = endP > 0 ? `<g opacity="${endP}">${logo(540 - 360, 760, 720, inkOn(b))}${text(c.v.end, { x: 540, y: 1200, size: 80, anchor: 'middle', fill: acc })}</g>` : ''
      const robo = robot({ cx: 880, cy: 1700, w: 240, eyes: t > 10 ? 'star' : 'happy', mouth: 'smile', tilt: 6 * Math.sin(t * 2.5) })
      return `${bg(1080, 1920, b)}${title}${cards}${end}${robo}`
    },
  },
  {
    id: 'reel-new',
    group: 'reel',
    name: 'Нова кутија (8 сек.)',
    ...TALL,
    duration: 8,
    fields: [
      kitField,
      theme('theme', 'navy'),
      { key: 'title', label: 'Title / Наслов', type: 'textarea', default: 'НОВА\nКУТИЈА' },
      { key: 'when', label: 'When / Кога', type: 'text', default: 'НАСКОРО' },
    ],
    caption: `НОВА КУТИЈА! 🎉\n\n${TAGS}`,
    frame: (c, t) => {
      const b = THEMES[c.v.theme] ?? NAVY
      const k = pickKit(c)
      const acc = b === NAVY ? YELLOW : NAVY
      const lines = c.v.title.split('\n').slice(0, 2)
      const title = lines
        .map((l, i) => {
          const p = backOut(prog(t, 0.1 + i * 0.25, 0.5))
          const sc = 2.5 - 1.5 * p
          const y = 380 + i * 200
          return `<g opacity="${clamp01(p * 2)}" transform="translate(540 ${y}) scale(${sc}) translate(-540 ${-y})">${text(l, { x: 540, y, size: 210, anchor: 'middle', fill: i ? acc : inkOn(b), shadow: 0.03, shadowColor: b === NAVY ? ORANGE : PAPER })}</g>`
        })
        .join('')
      const reveal = easeOut(prog(t, 3.2, 0.6))
      const shake = t > 1.2 && t < 3.2 ? Math.sin(t * 40) * (4 + 6 * prog(t, 1.2, 2)) : 0
      const box = reveal < 1 ? `<g opacity="${1 - reveal}" transform="rotate(${shake} 540 1100)">${c.illus('box-closed', 270, 820, 540, 540)}${circle(780, 860, 90, ORANGE)}<circle cx="780" cy="860" r="90" fill="none" stroke="${NAVY}" stroke-width="10"/>${text('?', { x: 780, y: 915, size: 150, anchor: 'middle' })}</g>` : ''
      const burst = reveal > 0 && reveal < 1 ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2
        const r = 200 + 300 * reveal
        return `<polygon points="${starPoints(540 + Math.cos(a) * r, 1100 + Math.sin(a) * r, 34, 14)}" fill="${[YELLOW, ORANGE, TEAL][i % 3]}" stroke="${NAVY}" stroke-width="5" opacity="${1 - reveal}"/>`
      }).join('') : ''
      const kitSvg = reveal > 0
        ? `<g opacity="${reveal}" transform="translate(540 1100) scale(${0.6 + 0.4 * reveal}) translate(-540 -1100)">${photo(c, k, 190, 760, 700, 640, -2)}</g>${text((k?.title ?? '').toUpperCase(), { x: 540, y: 1560, size: fitSize((k?.title ?? '').toUpperCase(), 940, 120, c.measure), anchor: 'middle', fill: acc, opacity: reveal })}`
        : ''
      const when = pill(c.v.when, 540, 1720, { measure: c.measure, fill: ORANGE, size: 72, rotate: -3 })
      return `${bg(1080, 1920, b)}${title}${box}${burst}${kitSvg}${t > 4.2 ? `<g opacity="${easeOut(prog(t, 4.2, 0.4))}">${when}</g>` : ''}`
    },
  },
  {
    id: 'reel-overlay',
    group: 'reel',
    name: 'Наслов за твое видео (провидно)',
    ...TALL,
    transparent: true,
    fields: [
      { key: 'title', label: 'Title / Наслов', type: 'textarea', default: 'ОД КУТИЈА\nДО КАТАПУЛТА' },
      { key: 'color', label: 'Colour / Боја', type: 'theme', default: 'yellow', options: THEME_OPTIONS },
    ],
    caption: `Од кутија до катапулта 📦➡️🎯\nКолку време ти треба тебе?\n\n${TAGS}`,
    render: (c) => {
      const fill = THEMES[c.v.color] ?? YELLOW
      const lines = c.v.title.split('\n').slice(0, 3)
      const size = Math.min(...lines.map((l) => fitSize(l, 860, 150, c.measure, 60)))
      const h = lines.length * size * 1.0 + 80
      const t = lines.map((l, i) => text(l, { x: 540, y: 200 + size * 0.85 + i * size, size, anchor: 'middle', fill: accentOn(fill) })).join('')
      return `${card(90, 170, 900, h, fill, { r: 40 })}${t}
        <g>${card(330, 1690, 420, 130, NAVY, { r: 65, shadow: ORANGE })}${logo(390, 1717, 300, PAPER)}</g>`
    },
  },
]

/* ---------- HIGHLIGHT COVERS ----------------------------------------------------------------- */

const highlightIcons: [string, (c: Ctx) => string][] = [
  ['Кутии', (c) => c.illus('box-open', 340, 740, 400, 400)],
  ['Како работи', () => gear(540, 960, 170, YELLOW, NAVY, 10)],
  ['Нарачај', () => heart(540, 990, 200, ORANGE)],
  ['Мислења', () => `<polygon points="${starPoints(540, 975, 210, 90)}" fill="${YELLOW}" stroke="${NAVY}" stroke-width="16" stroke-linejoin="round"/>`],
  ['Прашања', () => `${circle(540, 960, 200, PAPER)}<circle cx="540" cy="960" r="200" fill="none" stroke="${NAVY}" stroke-width="16"/>${text('?', { x: 540, y: 1075, size: 320, anchor: 'middle', fill: ORANGE })}`],
  ['Склопи', () => robot({ cx: 540, cy: 960, w: 420, eyes: 'happy', mouth: 'smile' })],
]

const highlights: Template[] = [
  {
    id: 'highlights',
    group: 'highlight',
    name: 'Корици за Highlights (6)',
    ...TALL,
    fields: [theme('theme', 'navy')],
    caption: '',
    render: (c) => {
      const b = THEMES[c.v.theme] ?? NAVY
      return highlightIcons.map(([, icon]) => `<rect width="1080" height="1920" fill="${b}"/>${circle(540, 960, 400, b === NAVY ? NAVY2 : PAPER, b === NAVY ? 1 : 0.35)}${icon(c)}`)
    },
  },
]

export const TEMPLATES: Template[] = [...posts, ...carousels, ...stories, ...reels, ...highlights]
export const HIGHLIGHT_NAMES = highlightIcons.map(([n]) => n)

export const GROUP_LABELS: Record<Template['group'], string> = {
  post: 'Posts / Објави',
  carousel: 'Carousels / Карусели',
  story: 'Stories / Приказни',
  reel: 'Reels',
  highlight: 'Highlights',
}

export const DEFAULT_BIO = `🧩 Дрвени комплети за градење
🤖 За деца од 6 до 12 години
📦 Плаќање при достава
👇 Нарачај тука`

export const HASHTAGS = TAGS
export { DISPLAY }
