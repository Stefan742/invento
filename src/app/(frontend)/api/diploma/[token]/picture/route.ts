import config from '@payload-config'
import { getPayload } from 'payload'

import { clientIp, rateLimit } from '@/lib/antispam'
import { getEntryByToken } from '@/lib/hall-server'
import { sharePicturePng } from '@/lib/share-picture'

export const dynamic = 'force-dynamic'

/**
 * The picture a parent can share: first name, title and medal; no age, photo or contact. Like the
 * PDF it is private by its unguessable link and works only while the entry is approved.
 */
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  if (!rateLimit(`share:${clientIp(request.headers)}`, 40, 10 * 60 * 1000)) return new Response('Too many requests', { status: 429 })
  const { token } = await params
  const entry = await getEntryByToken(await getPayload({ config }), token, 'mk')
  if (!entry) return new Response('Not found', { status: 404 })
  const png = await sharePicturePng({
    locale: entry.locale === 'en' ? 'en' : 'mk',
    name: entry.childName,
    title: entry.diplomaTitle,
    medal: entry.medal ?? null,
    winner: Boolean(entry.winnerMonth),
  })
  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Content-Disposition': 'inline; filename="sklopi-diploma.png"',
      'Cache-Control': 'private, max-age=300',
      'X-Robots-Tag': 'noindex, nofollow, noimageindex',
      'Referrer-Policy': 'no-referrer',
    },
  })
}
