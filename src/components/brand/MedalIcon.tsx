import type { SVGProps } from 'react'

import type { Medal } from '@/lib/hall'

import { MEDAL_BOX, medalParts } from './medal-art'
import { renderParts } from './SklopiLogo'

/** Decorative: always put the medal's name next to it as text. */
export function MedalIcon({ medal, ...props }: { medal: Medal } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox={`0 0 ${MEDAL_BOX.w} ${MEDAL_BOX.h}`} aria-hidden="true" focusable="false" {...props}>
      {renderParts(medalParts(medal))}
    </svg>
  )
}
