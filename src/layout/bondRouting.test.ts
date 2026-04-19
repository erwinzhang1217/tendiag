import { describe, expect, it } from 'vitest'
import { routeBond } from './bondRouting'

describe('routeBond', () => {
  it('returns a straight two-point path between collinear points', () => {
    const pts = routeBond({ x: 40, y: 80 }, { x: 200, y: 80 })
    expect(pts).toEqual([{ x: 40, y: 80 }, { x: 200, y: 80 }])
  })

  it('returns a straight two-point path between diagonal points', () => {
    const pts = routeBond({ x: 40, y: 40 }, { x: 200, y: 240 })
    expect(pts).toEqual([{ x: 40, y: 40 }, { x: 200, y: 240 }])
  })
})
