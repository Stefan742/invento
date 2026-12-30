/** Types and small helpers shared by the Instagram studio templates. */
import { formatPrice } from '@/lib/format'
import type { Medal } from '@/lib/hall'

import { card, inkOn, logo, NAVY, nextId, PAPER, text, THEME_OPTIONS, type Measure } from './art'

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
  releaseDate?: string | null
}

/** A Hall of Fame build whose parent agreed to Instagram and Facebook (nothing else gets here). */
export type Build = {
  id: number
  name: string
  age: number
  girl: boolean
  title: string
  kit: string
  medal: Medal | null
  month: string | null // "2026-12"
  photo: string | null // data URL
}

export type FieldDef = {
  key: string
  label: string
  type: 'text' | 'textarea' | 'kit' | 'build' | 'theme' | 'select'
  default: string
  options?: { value: string; label: string }[]
  help?: string
}

export type Ctx = {
  v: Record<string, string>
  kits: Kit[]
  builds: Build[]
  /** The day it is today, as a time in ms. */
  today: number
  handle: string | null
  /** The site's own address, without a slash at the end. */
  site: string
  measure: Measure
  /** A site illustration, pre-rendered: box-open, box-closed, gear, bulb, rocket, catapult, marble, wrench, bolt, nut, spring, peg, box-<0..20> */
  illus: (name: string, x: number, y: number, w: number, h: number, rotate?: number) => string
}

export type Template = {
  id: string
  group: 'post' | 'carousel' | 'story' | 'reel' | 'highlight' | 'print'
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
  /** For print: the real width in millimetres. Adds the A4 PDF. */
  mm?: number
  /** A remark shown above the download buttons. */
  note?: (c: Ctx) => { warn: boolean; text: string }
  /** Exported without a background (to lay over your own video). */
  transparent?: boolean
}

export const POST = { w: 1080, h: 1350 }
export const TALL = { w: 1080, h: 1920 }
export const theme = (key = 'theme', def = 'navy'): FieldDef => ({ key, label: 'Colour / Боја', type: 'theme', default: def, options: THEME_OPTIONS })
export const kitField: FieldDef = { key: 'kit', label: 'Box / Кутија', type: 'kit', default: '' }
export const TAGS = '#sklopi #склопи #дрвенииграчки #STEM #играчкизадеца #градење #DIY #македонија'

export const pickKit = (c: Ctx) => c.kits.find((k) => String(k.id) === c.v.kit) ?? c.kits[0] ?? null
export const priceText = (k: Kit | null) => (k && typeof k.price === 'number' ? `${formatPrice(k.price, 'mk')} ден.` : 'Цена наскоро')
export const ageText = (k: Kit | null) => (k?.ageMin && k?.ageMax ? `${k.ageMin}–${k.ageMax} год.` : '6–12 год.')

/** Kit photo in a rounded frame (or the box drawing when there is no photo). */
export function photo(c: Ctx, k: Kit | null, x: number, y: number, w: number, h: number, rotate = 0) {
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
export function footer(c: Ctx, w: number, h: number, bgColor: string) {
  const ink = inkOn(bgColor)
  const handle = c.handle ? text(`@${c.handle}`, { x: w - 70, y: h - 72, size: 40, anchor: 'end', font: 'body', weight: 700, fill: ink }) : ''
  return `${logo(70, h - 130, 230, ink)}${handle}`
}
