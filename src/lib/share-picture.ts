import 'server-only'

import sharp from 'sharp'

import { sharePicture, type Pen, type ShareData } from '@/components/brand/share-art'
import { NAVY } from '@/components/brand/logo-art'

import { getFonts, placeGlyphs, width } from './outline-text'

/** Writes text as outlines: the server has no fonts installed. */
const outlinePen: Pen = {
  text: (s, { x = 0, y = 0, size, fill = NAVY, font, weight = 500 }) => {
    const f = getFonts()
    const chain = font !== 'body' ? f.display : weight >= 700 ? f.bold : f.body
    const glyphs = placeGlyphs(s, chain, size, x - width(s, chain, size) / 2, y)
    return `<g fill="${fill}">${glyphs.map((g) => `<path transform="matrix(${g.k.toFixed(5)} 0 0 ${(-g.k).toFixed(5)} ${g.x.toFixed(2)} ${g.y.toFixed(2)})" d="${g.d}"/>`).join('')}</g>`
  },
  width: (s, size) => width(s, getFonts().display, size),
}

export const sharePictureSvg = (d: ShareData) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">${sharePicture(outlinePen, d)}</svg>`

/** 1080 × 1920 PNG, the size of an Instagram story. */
export const sharePicturePng = (d: ShareData): Promise<Buffer> => sharp(Buffer.from(sharePictureSvg(d))).png({ compressionLevel: 9, palette: true, quality: 95 }).toBuffer()
