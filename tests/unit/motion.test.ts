import { describe, expect, it } from 'vitest'

import { catmullRom, samplePath } from '@/components/motion/home/track'
import { PRELOADER_INLINE_SCRIPT } from '@/components/motion/preloader-script'
import { motionEnabled, parseMotionOff } from '@/lib/motion-flags'

describe('motion flags', () => {
  it('everything on by default', () => {
    expect(motionEnabled('marble', new Set())).toBe(true)
  })
  it('all / single features can be switched off', () => {
    expect(motionEnabled('marble', parseMotionOff('all'))).toBe(false)
    expect(motionEnabled('marble', parseMotionOff('preloader, Marble'))).toBe(false)
    expect(motionEnabled('physics', parseMotionOff('preloader,marble'))).toBe(true)
  })
})

describe('marble track path', () => {
  it('builds one cubic segment per gap, starting at the first point', () => {
    const d = catmullRom([
      { x: 0, y: 0 },
      { x: 10, y: 50 },
      { x: 0, y: 100 },
    ])
    expect(d.startsWith('M0.0,0.0')).toBe(true)
    expect(d.match(/C/g)).toHaveLength(2)
    expect(d.endsWith('0.0,100.0')).toBe(true)
  })
  it('needs at least two points', () => {
    expect(catmullRom([{ x: 1, y: 1 }])).toBe('')
  })
  it('samples evenly along the curve, in linear time', () => {
    const line = samplePath([{ x: 0, y: 0 }, { x: 0, y: 100 }], 6)
    expect(line.total).toBeCloseTo(100, 5)
    expect(line.points.map((p) => p.len)).toEqual(Array.from({ length: 17 }, (_, i) => i * 6))
    expect(line.points.every((p) => Math.abs(p.x) < 1e-9 && Math.abs(p.y - p.len) < 1e-6)).toBe(true)
    // a 9000 px zig-zag track like the home page's: fast, evenly spaced
    const zig = Array.from({ length: 60 }, (_, i) => ({ x: i % 2 ? 40 : 1400, y: i * 150 }))
    const t0 = performance.now()
    const s = samplePath(zig, 6)
    expect(performance.now() - t0).toBeLessThan(200)
    for (let i = 1; i < s.points.length; i++) {
      const a = s.points[i - 1]
      const b = s.points[i]
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThanOrEqual(6.001)
    }
  })
})

describe('preloader inline script', () => {
  it('is valid JavaScript and only targets the home page', () => {
    expect(() => new Function(PRELOADER_INLINE_SCRIPT)).not.toThrow()
    expect(PRELOADER_INLINE_SCRIPT).toContain('(mk|en)')
    expect(PRELOADER_INLINE_SCRIPT).toContain('prefers-reduced-motion')
  })
})
