/** The small part of fontkit used for the diploma (the package ships no types). */
declare module 'fontkit' {
  export type Glyph = { path: { toSVG(): string }; advanceWidth: number }
  export type GlyphRun = { glyphs: Glyph[]; positions: { xAdvance: number; xOffset: number; yOffset: number }[]; advanceWidth: number }
  export type Font = {
    unitsPerEm: number
    hasGlyphForCodePoint(codePoint: number): boolean
    layout(text: string): GlyphRun
    getVariation(axes: Record<string, number>): Font
  }
  export function create(buffer: Uint8Array): Font
}
