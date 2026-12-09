/**
 * SKLOPI wordmark, traced from the owner's logo (2026-12-09): heavy capitals with a wooden robot
 * head as the "O". Coordinates are the pixel positions measured on the 1344×768 original, so the
 * art can be checked against it 1:1. Plain data, so the same art renders as React (header,
 * footer), as a standalone file (favicon, docs/brand) and inside the share image.
 *
 * Colours: `ink` is the letters, the head outline, ears and antenna (navy on light, paper on
 * navy); the face (eyes, mouth) always stays navy so the robot keeps its look on any background.
 */

export const NAVY = '#0D1B2A'
export const PAPER = '#F2F2F2'
export const ORANGE = '#FF7A00'
export const WOOD = '#E9CEB0'
export const WOOD_DARK = '#DAB88C'
export const WOOD_SHADE = '#D5B68A'

export type Part = [tag: string, attrs: Record<string, string | number>, children?: Part[]]

/** The whole wordmark. Cap height 325-513, robot head centred on x = 793.5. */
export const WORDMARK = { x: 186, y: 246, w: 972, h: 274 } as const

/** Slight rounding on the letter corners, like the original. */
const solid = (ink: string): Record<string, string | number> => ({
  fill: ink,
  stroke: ink,
  'stroke-width': 3,
  'stroke-linejoin': 'round',
})

export type Glyph = { char: string; x0: number; x1: number; parts: Part[] }

/** One entry per letter, with the horizontal slice of the wordmark it occupies (x0..x1). */
export function glyphs(ink: string, idPrefix = 'sk'): Glyph[] {
  return [
    {
      char: 'S',
      x0: 186,
      x1: 352,
      parts: [
        [
          'path',
          {
            d: 'M322 357 C306 343 289 339.5 264 339.5 C234 339.5 218 355 218 377 C218 401 240 408 266 415 C296 422 317 431 317 455 C317 482 292 497 264 497 C236 497 216 488 204 476',
            fill: 'none',
            stroke: ink,
            'stroke-width': 41,
          },
        ],
      ],
    },
    {
      char: 'K',
      x0: 352,
      x1: 536,
      parts: [
        ['rect', { x: 366, y: 326, width: 39, height: 186, ...solid(ink) }],
        ['path', { d: 'M400 411 L474 326 L521 326 L400 471 Z', ...solid(ink) }],
        ['path', { d: 'M404 409 L452 409 L527 512 L478 512 Z', ...solid(ink) }],
      ],
    },
    {
      char: 'L',
      x0: 536,
      x1: 669,
      parts: [
        ['rect', { x: 547, y: 326, width: 39, height: 186, ...solid(ink) }],
        ['rect', { x: 547, y: 476, width: 122, height: 36, ...solid(ink) }],
      ],
    },
    { char: 'O', x0: 669, x1: 930, parts: robotHead(ink, idPrefix) },
    {
      char: 'P',
      x0: 930,
      x1: 1100,
      parts: [
        [
          'path',
          {
            d: 'M943 326 L1023 326 A63 63 0 0 1 1023 452 L982 452 L982 512 L943 512 Z M982 362 L982 416 L1017 416 A27 27 0 0 0 1017 362 Z',
            'fill-rule': 'evenodd',
            ...solid(ink),
          },
        ],
      ],
    },
    {
      char: 'I',
      x0: 1100,
      x1: 1158,
      parts: [['rect', { x: 1113, y: 326, width: 39, height: 186, ...solid(ink) }]],
    },
  ]
}

/** The robot head ("O"). `data-robot` marks the group the header wiggles on hover. */
export function robotHead(ink: string, idPrefix = 'sk'): Part[] {
  const clip = `${idPrefix}-head`
  const head = { x: 699, y: 332, width: 189, height: 174, rx: 18 }
  return [
    ['defs', {}, [['clipPath', { id: clip }, [['rect', head]]]]],
    [
      'g',
      { 'data-robot': 'true' },
      [
        // ears, partly behind the head
        ['rect', { x: 673, y: 386, width: 44, height: 66, rx: 8, fill: WOOD_DARK, stroke: ink, 'stroke-width': 8 }],
        ['rect', { x: 870, y: 386, width: 44, height: 66, rx: 8, fill: WOOD_DARK, stroke: ink, 'stroke-width': 8 }],
        // antenna
        ['line', { x1: 793.5, y1: 334, x2: 793.5, y2: 294, stroke: ink, 'stroke-width': 9 }],
        ['circle', { cx: 793.5, cy: 276.5, r: 20.5, fill: ORANGE, stroke: ink, 'stroke-width': 8 }],
        // head: wood with a darker strip along the bottom
        ['rect', { ...head, fill: WOOD }],
        ['g', { 'clip-path': `url(#${clip})` }, [['rect', { x: 690, y: 494, width: 210, height: 20, fill: WOOD_SHADE }]]],
        ['rect', { ...head, fill: 'none', stroke: ink, 'stroke-width': 8 }],
        // face
        ['rect', { x: 733, y: 383, width: 23, height: 50, rx: 11.5, fill: NAVY }],
        ['rect', { x: 831, y: 383, width: 23, height: 50, rx: 11.5, fill: NAVY }],
        ['circle', { cx: 793.5, cy: 445.5, r: 21.5, fill: WOOD_DARK, stroke: NAVY, 'stroke-width': 8 }],
      ],
    ],
  ]
}

/** Square box around the head with its ears and antenna (favicon / app icon). */
export const HEAD_BOX = { x: 657, y: 240, w: 273, h: 273 } as const

const esc = (v: string | number) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;')

export function partsToSvg(parts: Part[]): string {
  return parts
    .map(([tag, a, children]) => {
      const attrs = Object.entries(a)
        .map(([k, v]) => ` ${k}="${esc(v)}"`)
        .join('')
      return children ? `<${tag}${attrs}>${partsToSvg(children)}</${tag}>` : `<${tag}${attrs}/>`
    })
    .join('')
}

/** Standalone SVG file of the wordmark (or of the head alone). */
export function logoSvg({ ink = NAVY, headOnly = false }: { ink?: string; headOnly?: boolean } = {}): string {
  const box = headOnly ? HEAD_BOX : WORDMARK
  const parts = headOnly ? robotHead(ink) : glyphs(ink).flatMap((g) => g.parts)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.w} ${box.h}">${partsToSvg(parts)}</svg>`
}
