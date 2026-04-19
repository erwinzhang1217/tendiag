import { describe, expect, it } from 'vitest'
import { routeBond } from './bondRouting'

describe('routeBond (sketch mode — straight by default)', () => {
  it('returns a straight two-point path between collinear points', () => {
    const pts = routeBond({ x: 40, y: 80 }, { x: 200, y: 80 })
    expect(pts).toEqual([{ x: 40, y: 80 }, { x: 200, y: 80 }])
  })

  it('returns a straight two-point path between diagonal points', () => {
    const pts = routeBond({ x: 40, y: 40 }, { x: 200, y: 240 })
    expect(pts).toEqual([{ x: 40, y: 40 }, { x: 200, y: 240 }])
  })
})

describe('routeBond (axis-aligned mode)', () => {
  it('returns straight when endpoints share a row', () => {
    const pts = routeBond({ x: 40, y: 80 }, { x: 200, y: 80 }, true)
    expect(pts).toEqual([{ x: 40, y: 80 }, { x: 200, y: 80 }])
  })

  it('returns straight when endpoints share a column', () => {
    const pts = routeBond({ x: 100, y: 40 }, { x: 100, y: 240 }, true)
    expect(pts).toEqual([{ x: 100, y: 40 }, { x: 100, y: 240 }])
  })

  it('returns an L-shape (horizontal-first bend) for diagonal endpoints', () => {
    const pts = routeBond({ x: 40, y: 40 }, { x: 200, y: 240 }, true)
    expect(pts).toEqual([{ x: 40, y: 40 }, { x: 200, y: 40 }, { x: 200, y: 240 }])
  })
})
