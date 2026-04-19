import { describe, expect, it } from 'vitest'
import { routeBond } from './bondRouting'

describe('routeBond', () => {
  it('returns a straight two-point path when source and dest share a row', () => {
    const pts = routeBond({ x: 40, y: 80 }, { x: 200, y: 80 })
    expect(pts).toEqual([{ x: 40, y: 80 }, { x: 200, y: 80 }])
  })

  it('returns a straight two-point path when source and dest share a column', () => {
    const pts = routeBond({ x: 100, y: 40 }, { x: 100, y: 240 })
    expect(pts).toEqual([{ x: 100, y: 40 }, { x: 100, y: 240 }])
  })

  it('returns a three-point L-shape when neither row nor column is shared', () => {
    const pts = routeBond({ x: 40, y: 40 }, { x: 200, y: 240 })
    expect(pts).toHaveLength(3)
    expect(pts[0]).toEqual({ x: 40, y: 40 })
    expect(pts[2]).toEqual({ x: 200, y: 240 })
    // Bend point must share one coordinate with each endpoint.
    const bend = pts[1]
    const sharesX = bend.x === 40 || bend.x === 200
    const sharesY = bend.y === 40 || bend.y === 240
    expect(sharesX && sharesY).toBe(true)
  })
})
