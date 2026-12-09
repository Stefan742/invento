/**
 * Writes the brand art as standalone SVG files (for print, social media, the owner's designer)
 * and the favicon, from the same code the site renders.
 *   pnpm export:brand
 */
import { writeFileSync } from 'node:fs'
import { createElement, type ComponentType, type SVGProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { logoSvg, NAVY, PAPER } from '../src/components/brand/logo-art'
import { Box } from '../src/components/illustrations/shapes'

function svg(Cmp: ComponentType<SVGProps<SVGSVGElement> & { open?: boolean }>, ink: string, extra: Record<string, unknown> = {}) {
  const markup = renderToStaticMarkup(createElement(Cmp, extra))
    .replaceAll('var(--ink, #0D1B2A)', ink)
    // Tape that is hidden in this state (open box) is left out of the static file.
    .replace(/<path data-tape="true" d=""[^>]*><\/path>/g, '')
    .replace(/ data-[a-z-]+(="[^"]*")?/g, '')
    .replace(/ visibility="visible"/g, '')
  return `<?xml version="1.0" encoding="UTF-8"?>\n${markup}\n`
}

const file = (markup: string) => `<?xml version="1.0" encoding="UTF-8"?>\n${markup.replace(/ data-[a-z-]+="[^"]*"/g, '')}\n`

const files: Record<string, string> = {
  'docs/brand/sklopi-logo.svg': file(logoSvg({ ink: NAVY })),
  'docs/brand/sklopi-logo-on-navy.svg': file(logoSvg({ ink: PAPER })),
  'docs/brand/sklopi-robot.svg': file(logoSvg({ ink: NAVY, headOnly: true })),
  'docs/brand/invento-box-open.svg': svg(Box, NAVY),
  'docs/brand/invento-box-open-on-navy.svg': svg(Box, PAPER),
  'docs/brand/invento-box-closed.svg': svg(Box, NAVY, { open: false }),
  'docs/brand/invento-box-closed-on-navy.svg': svg(Box, PAPER, { open: false }),
  // Favicon: thicker outlines so the robot still reads at 16-32 px.
  'src/app/icon.svg': file(logoSvg({ ink: NAVY, headOnly: true }).replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${Number(w) * 1.8}"`)),
}
for (const [path, content] of Object.entries(files)) {
  writeFileSync(path, content)
  console.log('wrote', path)
}
