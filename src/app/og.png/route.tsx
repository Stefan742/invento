import { ImageResponse } from 'next/og'

import { logoSvg, PAPER, WORDMARK } from '@/components/brand/logo-art'

/**
 * Default branded share image at a stable URL (/og.png), used by every page that has no image
 * of its own. (A segment's opengraph-image file is not inherited by child pages that set their
 * own openGraph, so most pages had no preview at all.) Latin text only: the built-in OG font has
 * no Cyrillic.
 */
export const dynamic = 'force-static'

const size = { width: 1200, height: 630 }

const LOGO = `data:image/svg+xml;base64,${Buffer.from(logoSvg({ ink: PAPER })).toString('base64')}`
const LOGO_H = 100
const LOGO_W = Math.round((LOGO_H * WORDMARK.w) / WORDMARK.h)

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#0D1B2A',
          color: '#F2F2F2',
          padding: 72,
          fontFamily: 'sans-serif',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn by ImageResponse, not a browser */}
        <img src={LOGO} width={LOGO_W} height={LOGO_H} alt="SKLOPI" />
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 104, fontWeight: 900, lineHeight: 0.9 }}>
          <span>BUILD.</span>
          <span style={{ color: '#FF7A00' }}>DISCOVER.</span>
          <span style={{ color: '#FFD166' }}>CREATE.</span>
        </div>
        <div style={{ fontSize: 30 }}>Wooden build-it-yourself kits for ages 6-12 · Macedonia</div>
      </div>
    ),
    size,
  )
}
