import 'server-only'

import { readFileSync } from 'fs'
import path from 'path'

import { create, type Font } from 'fontkit'

/**
 * Text as outlines from the site's own fonts, so the PDF diploma and the share picture need no fonts
 * on the server and look the same everywhere.
 */
const load = (name: string) => create(readFileSync(path.join(process.cwd(), 'public', 'studio', 'fonts', `${name}.woff2`)))
type Chain = Font[]
let fonts: { display: Chain; body: Chain; bold: Chain } | null = null
export function getFonts() {
  if (!fonts) {
    const body = [load('onest-500-cyrillic'), load('onest-500-latin'), load('onest-500-latin-ext')]
    fonts = {
      display: [load('fira-800-cyrillic'), load('fira-800-latin'), load('fira-800-latin-ext')],
      body,
      bold: body.map((f) => f.getVariation({ wght: 700 })),
    }
  }
  return fonts
}

type Run = { font: Font; text: string }

/** Splits text by which font file has each letter. Letters none has lose their accent, or are left out. */
export function runs(text: string, chain: Chain): Run[] {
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

export const width = (text: string, chain: Chain, size: number) =>
  runs(text, chain).reduce((w, r) => w + (r.font.layout(r.text).advanceWidth * size) / r.font.unitsPerEm, 0)

export type PlacedGlyph = { d: string; k: number; x: number; y: number }

/** Every letter's outline with its place; `x` is where the text starts, `y` the baseline. */
export function placeGlyphs(text: string, chain: Chain, size: number, x: number, y: number): PlacedGlyph[] {
  const out: PlacedGlyph[] = []
  let pen = x
  for (const r of runs(text, chain)) {
    const k = size / r.font.unitsPerEm
    const { glyphs, positions } = r.font.layout(r.text)
    glyphs.forEach((g, i) => {
      const d = g.path.toSVG()
      if (d) out.push({ d, k, x: pen + positions[i].xOffset * k, y: y - positions[i].yOffset * k })
      pen += positions[i].xAdvance * k
    })
  }
  return out
}
