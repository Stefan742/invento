import { describe, expect, it } from 'vitest'

import { arrangeHall, monthKey, monthLabel, renderDiplomaMessage } from '@/lib/hall'
import { hallEntrySchema } from '@/lib/hall-entry'

const ok = {
  childName: 'Марко',
  age: '8',
  diplomaTitle: 'mal',
  buildTitle: '',
  kit: '',
  contactMethod: 'viber',
  contact: '070 123 456',
  consent: 'on',
  consentSocial: '',
  locale: 'mk',
}
const codes = (over: Record<string, unknown>) => {
  const r = hallEntrySchema.safeParse({ ...ok, ...over })
  return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [i.path[0], i.message]))
}

describe('Hall of Fame form', () => {
  it('accepts a parent’s entry and normalises the phone', () => {
    const r = hallEntrySchema.parse(ok)
    expect(r).toMatchObject({ childName: 'Марко', age: 8, contact: '+38970123456', consent: true, consentSocial: false, kit: null })
  })

  it('is refused without consent', () => {
    expect(codes({ consent: '' })).toEqual({ consent: 'consent' })
    expect(codes({ consent: 'false' })).toEqual({ consent: 'consent' })
  })

  it('takes real first names and refuses everything else', () => {
    for (const childName of ['Ана Марија', 'Miloš', 'Ayşe', 'Зоја-Лара', 'D’Angelo']) expect(codes({ childName })).toEqual({})
    for (const childName of ['070123456', '<b>x</b>', 'http://x.mk', '🤖']) expect(codes({ childName })).toEqual({ childName: 'name' })
    expect(codes({ childName: ' ' }).childName).toBeDefined()
  })

  it('checks age and contact', () => {
    expect(codes({ age: '2' })).toEqual({ age: 'age' })
    expect(codes({ age: undefined })).toEqual({ age: 'age' })
    expect(codes({ age: '8.5' })).toEqual({ age: 'age' })
    expect(codes({ contact: '12' })).toEqual({ contact: 'phone' })
    expect(codes({ contactMethod: 'email', contact: 'nope' })).toEqual({ contact: 'email' })
    expect(codes({ contactMethod: 'email', contact: 'a@b.mk' })).toEqual({})
  })
})

describe('order on the page', () => {
  const e = (id: number, medal: 'gold' | 'silver' | null, month: string | null = null) => ({ id, medal, month, approvedAt: `2026-12-${10 + id}` })
  it('puts the latest winner on top and earlier winners with the medals', () => {
    const r = arrangeHall([e(1, null), e(2, 'silver'), e(3, null, '2026-11'), e(4, 'gold'), e(5, null, '2026-12'), e(6, null)])
    expect(r.winner?.id).toBe(5)
    expect(r.medals.map((x) => x.id)).toEqual([4, 2, 3])
    expect(r.others.map((x) => x.id)).toEqual([6, 1])
    expect(arrangeHall([])).toEqual({ winner: null, medals: [], others: [] })
  })
})

describe('months and messages', () => {
  it('reads the month in Macedonian time', () => {
    expect(monthKey('2026-11-30T23:00:00.000Z')).toBe('2026-12') // 1 December, 00:00 in Skopje
    expect(monthKey('2026-12-01T12:00:00.000Z')).toBe('2026-12')
    expect(monthKey(null)).toBeNull()
    expect(monthLabel('2026-12', 'mk')).toBe('декември 2026')
    expect(monthLabel('2026-12', 'en')).toBe('December 2026')
  })

  it('fills the diploma message', () => {
    const base = { name: 'Ана', link: 'https://x.mk/d', locale: 'mk' as const }
    expect(renderDiplomaMessage('', { ...base, medal: 'gold' })).toContain('Освоено признание: Златен медал!')
    const plain = renderDiplomaMessage(null, base)
    expect(plain).not.toContain('{')
    expect(plain).toContain('https://x.mk/d')
    expect(renderDiplomaMessage('{name}: {link}', base)).toBe('Ана: https://x.mk/d')
  })
})
