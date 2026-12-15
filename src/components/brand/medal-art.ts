import type { Medal } from '@/lib/hall'

import { NAVY, ORANGE, PAPER, type Part } from './logo-art'

/** Medals as plain shapes, so the page (React) and the diploma (PDF) draw the same art. */
export const MEDAL_BOX = { w: 200, h: 236 } as const

const YELLOW = '#FFD166'
const TEAL = '#00B4DB'
const DISC: Record<Medal, { disc: string; star: string }> = {
  gold: { disc: YELLOW, star: ORANGE },
  silver: { disc: '#D5DCE4', star: PAPER },
  bronze: { disc: '#D9935A', star: YELLOW },
  creative: { disc: TEAL, star: YELLOW },
  neat: { disc: TEAL, star: PAPER },
  idea: { disc: TEAL, star: ORANGE },
}

function star(cx: number, cy: number, outer: number, inner: number) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? inner : outer
    const a = ((i * 36 - 90) * Math.PI) / 180
    return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`
  })
  return `M${pts.join(' L')} Z`
}

export function medalParts(medal: Medal): Part[] {
  const { disc, star: starFill } = DISC[medal]
  const line = { stroke: NAVY, 'stroke-width': 8, 'stroke-linejoin': 'round' }
  return [
    ['path', { d: 'M40 6 L86 6 L132 106 L90 124 Z', fill: ORANGE, ...line }],
    ['path', { d: 'M160 6 L114 6 L68 106 L110 124 Z', fill: PAPER, ...line }],
    ['circle', { cx: 100, cy: 160, r: 68, fill: disc, stroke: NAVY, 'stroke-width': 8 }],
    ['circle', { cx: 100, cy: 160, r: 50, fill: 'none', stroke: NAVY, 'stroke-width': 4 }],
    ['path', { d: star(100, 162, 36, 16), fill: starFill, ...line, 'stroke-width': 6 }],
  ]
}
