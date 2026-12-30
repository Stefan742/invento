import { describe, expect, it } from 'vitest'

import { daysUntil } from '@/components/admin/studio/more'
import type { Build, Ctx, Kit } from '@/components/admin/studio/shared'
import { TEMPLATES } from '@/components/admin/studio/templates'

const today = Date.parse('2026-12-30T10:00:00Z')
const kit: Kit = { id: 1, title: 'Тркачка кола', price: 1100, stockRemaining: 3, stockTotal: 10, ageMin: 6, ageMax: 12, buildTimeMinutes: 60, shortDescription: 'x', photo: null, releaseDate: '2027-01-15T09:00:00Z' }
const build: Build = { id: 7, name: 'Марко', age: 8, girl: false, title: 'Супер катапулта', kit: 'Мини катапулта', medal: 'gold', month: '2026-12', photo: null }

function draw(id: string, v: Record<string, string> = {}, over: Partial<Ctx> = {}, t = 0) {
  const tpl = TEMPLATES.find((x) => x.id === id)!
  const values = Object.fromEntries(tpl.fields.map((f) => [f.key, v[f.key] ?? f.default]))
  const c: Ctx = { v: values, kits: [kit], builds: [build], today, handle: 'sklopi.mk', site: 'https://sklopi.mk', measure: (s, font) => s.length * Number(/(\d+)px/.exec(font)![1]) * 0.45, illus: (n) => `<g data-n="${n}"/>`, ...over }
  const out = tpl.frame ? tpl.frame(c, t) : tpl.render!(c)
  return ([] as string[]).concat(out).join('')
}

describe('Instagram studio templates', () => {
  it('have unique ids and names', () => {
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length)
  })

  for (const tpl of TEMPLATES)
    it(`${tpl.id} draws clean SVG with and without shop data, for every choice`, () => {
      const choices = tpl.fields.filter((f) => f.type === 'select' || f.type === 'theme').flatMap((f) => f.options!.map((o) => ({ [f.key]: o.value })))
      const times = tpl.duration ? [0, 0.3, 0.5, 0.75, 0.999].map((k) => k * tpl.duration!) : [0]
      for (const v of [{}, ...choices])
        for (const over of [{}, { kits: [], builds: [], handle: null }])
          for (const t of times) {
            const svg = draw(tpl.id, v, over, t)
            expect(svg.length).toBeGreaterThan(200)
            expect(svg).not.toMatch(/NaN|undefined|Infinity|@DIM@|\[object/)
          }
    })

  it('counts whole days in Macedonia, and nothing once the date has passed', () => {
    expect(daysUntil('2027-01-15T09:00:00Z', today)).toBe(16)
    expect(daysUntil('2026-12-30T23:30:00Z', today)).toBe(1) // already 31 December in Skopje
    expect(daysUntil('2026-12-17T00:00:00Z', today)).toBeNull()
    expect(daysUntil(null, today)).toBeNull()
  })

  it('writes the release date of the box and the month in Macedonian', () => {
    const end = draw('reel-countdown', {}, {}, 7.9)
    expect(end).toContain('>16<')
    expect(end).toContain('Излегува на 15 јануари')
    expect(draw('post-month')).toContain('ДЕКЕМВРИ 2026')
    expect(draw('post-month')).toContain('МАРКО, 8 ГОД.')
  })

  it('finds the same picture again for the same number', () => {
    const strip = (s: string) => s.replace(/(head|fc|logo)\d+/g, '')
    expect(strip(draw('post-find', { n: '4' }))).toBe(strip(draw('post-find', { n: '4' })))
    expect(strip(draw('post-find', { n: '4' }))).not.toBe(strip(draw('post-find', { n: '5' })))
  })
})
