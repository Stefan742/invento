import sharp from 'sharp'
import { describe, expect, it, vi } from 'vitest'

import { isTemporary, qrPath, ticketUrl } from '@/components/admin/studio/print'
import { sheetLayout, sheetPdf } from '@/components/admin/studio/render'

vi.mock('server-only', () => ({}))

describe('the ticket for the box', () => {
  it('leads to the form on the address the site has now', () => {
    expect(ticketUrl('https://sklopi.mk')).toBe('https://sklopi.mk/mk/hall-of-fame#send')
  })

  it('warns while the address is temporary', () => {
    for (const site of ['https://sklopi.up.railway.app', 'http://localhost:3000', 'http://sklopi.mk']) expect(isTemporary(site)).toBe(true)
    expect(isTemporary('https://sklopi.mk')).toBe(false)
  })

  it('draws a code that changes with the address and stays inside its square', () => {
    const a = qrPath('https://sklopi.mk/a', 10, 20, 320)
    expect(a).not.toBe(qrPath('https://sklopi.mk/b', 10, 20, 320))
    const xs = [...a.matchAll(/M([\d.]+) ([\d.]+)h([\d.]+)/g)].map((m) => Number(m[1]) + Number(m[3]))
    expect(Math.max(...xs)).toBeLessThanOrEqual(320.01)
  })

  it('puts six on an A4 sheet, inside the paper and without overlap', () => {
    const s = sheetLayout(138, 700 / 1480)
    expect(s.at).toHaveLength(6)
    for (const { x, y } of s.at) {
      expect(x).toBeGreaterThanOrEqual(4)
      expect(y).toBeGreaterThanOrEqual(5)
      expect(x + s.w).toBeLessThanOrEqual(206)
      expect(y + s.h).toBeLessThanOrEqual(292)
    }
  })

  it('writes a well-formed PDF', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9])
    const pdf = Buffer.from(sheetPdf(jpeg, { w: 1480, h: 700 }, 138)).toString('latin1')
    expect(pdf.startsWith('%PDF-1.4')).toBe(true)
    expect(pdf.match(/\/Im Do/g)).toHaveLength(6)
    // Every offset in the table points at its object.
    const table = pdf.slice(pdf.indexOf('xref\n')).match(/^\d{10} 00000 n/gm)!
    table.forEach((row, i) => expect(pdf.slice(Number(row.slice(0, 10))).startsWith(`${i + 1} 0 obj`)).toBe(true))
    expect(pdf.slice(Number(/startxref\n(\d+)/.exec(pdf)![1])).startsWith('xref')).toBe(true)
  })
})

describe('the picture parents share', () => {
  it('is a story-sized PNG for every kind of child', async () => {
    const { sharePicturePng, sharePictureSvg } = await import('@/lib/share-picture')
    const all = [
      { locale: 'mk', name: 'Стефан', title: 'mal', medal: 'gold', winner: true },
      { locale: 'mk', name: 'Александра-Михаела', title: 'mala', medal: 'creative', winner: false },
      { locale: 'en', name: 'Miloš', title: 'mal', medal: null, winner: false },
    ] as const
    for (const d of all) {
      const svg = sharePictureSvg(d)
      expect(svg).not.toMatch(/NaN|undefined|<text/) // the server has no fonts, so no live text
      const meta = await sharp(await sharePicturePng(d)).metadata()
      expect([meta.format, meta.width, meta.height]).toEqual(['png', 1080, 1920])
    }
  })
})
