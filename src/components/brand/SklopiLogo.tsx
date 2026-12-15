import { createElement, type ReactNode, type SVGProps } from 'react'

import { glyphs, HEAD_BOX, robotHead, WORDMARK, type Part } from './logo-art'

/** Maps the SVG attribute names used in logo-art to React props. */
const reactName = (k: string) =>
  k === 'class' ? 'className' : k.startsWith('data-') ? k : k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())

/** Renders logo-art parts as React elements (also used by the medals). */
export function renderParts(parts: Part[], keyPrefix = ''): ReactNode[] {
  return parts.map(([tag, a, children], i) => {
    const props: Record<string, unknown> = { key: `${keyPrefix}${i}` }
    for (const [k, v] of Object.entries(a)) props[reactName(k)] = v
    return createElement(tag, props, children ? renderParts(children, `${keyPrefix}${i}-`) : undefined)
  })
}

type Props = Omit<SVGProps<SVGSVGElement>, 'viewBox'> & {
  /** Unique per page: the head's clip path needs its own id. */
  idPrefix?: string
}

/**
 * The SKLOPI wordmark. Letters and outlines follow `currentColor`; the wood and the robot's face
 * keep their colours. Decorative by default: give the surrounding link its accessible name.
 */
export function SklopiLogo({ idPrefix = 'sk', ...props }: Props) {
  const { x, y, w, h } = WORDMARK
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} aria-hidden="true" focusable="false" {...props}>
      {renderParts(glyphs('currentColor', idPrefix).flatMap((g) => g.parts))}
    </svg>
  )
}

/** One letter of the wordmark as its own SVG, sized in `em` so a row of them spells the logo. */
export function SklopiGlyph({ index, idPrefix = 'skg', ...props }: Props & { index: number }) {
  const g = glyphs('currentColor', `${idPrefix}${index}`)[index]
  const { y, h } = WORDMARK
  return (
    <svg
      viewBox={`${g.x0} ${y} ${g.x1 - g.x0} ${h}`}
      aria-hidden="true"
      focusable="false"
      overflow="visible"
      style={{ height: '1em', width: `${(g.x1 - g.x0) / h}em` }}
      {...props}
    >
      {renderParts(g.parts)}
    </svg>
  )
}

export const SKLOPI_LETTERS = glyphs('currentColor').length

/** The robot head alone. */
export function SklopiHead({ idPrefix = 'skh', ...props }: Props) {
  return (
    <svg viewBox={`${HEAD_BOX.x} ${HEAD_BOX.y} ${HEAD_BOX.w} ${HEAD_BOX.h}`} aria-hidden="true" focusable="false" {...props}>
      {renderParts(robotHead('currentColor', idPrefix))}
    </svg>
  )
}
