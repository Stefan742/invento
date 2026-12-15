import config from '@payload-config'
import { getPayload } from 'payload'

import { clientIp, rateLimit } from '@/lib/antispam'
import { diplomaPdf } from '@/lib/diploma'
import { getEntryByToken } from '@/lib/hall-server'

export const dynamic = 'force-dynamic'

/** The diploma as a PDF. Private by its unguessable link; works only while the entry is approved. */
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  if (!rateLimit(`diploma:${clientIp(request.headers)}`, 40, 10 * 60 * 1000)) return new Response('Too many requests', { status: 429 })
  const { token } = await params
  const payload = await getPayload({ config })
  const first = await getEntryByToken(payload, token, 'mk')
  if (!first) return new Response('Not found', { status: 404 })
  const locale = first.locale === 'en' ? 'en' : 'mk'
  const entry = locale === 'en' ? ((await getEntryByToken(payload, token, 'en')) ?? first) : first

  const pdf = await diplomaPdf({
    locale,
    name: entry.childName,
    title: entry.diplomaTitle,
    build: entry.buildTitle || (entry.kit && typeof entry.kit === 'object' ? entry.kit.title : null),
    medal: entry.medal ?? null,
    month: entry.winnerMonth ?? null,
    date: entry.approvedAt ?? entry.createdAt,
  })
  const disposition = new URL(request.url).searchParams.has('download') ? 'attachment' : 'inline'
  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${disposition}; filename="sklopi-diploma.pdf"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
    },
  })
}
