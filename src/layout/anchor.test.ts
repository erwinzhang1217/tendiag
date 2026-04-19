import { describe, expect, it } from 'vitest'
import { anchorPoint } from './anchor'

describe('anchorPoint', () => {
  it('returns the center when target equals center (degenerate)', () => {
    const p = anchorPoint('circle', { width: 20, height: 20 },
      { x: 100, y: 100 }, { x: 100, y: 100 })
    expect(p).toEqual({ x: 100, y: 100 })
  })

  it('returns a point on a circle of radius w/2 for w=h', () => {
    const p = anchorPoint('circle', { width: 20, height: 20 },
      { x: 0, y: 0 }, { x: 100, y: 0 })
    expect(p.x).toBeCloseTo(10)
    expect(p.y).toBeCloseTo(0)
  })

  it('returns a point on an ellipse for w != h', () => {
    // target is to the right; ellipse semi-axis a=30, so anchor is at (30, 0)
    const p = anchorPoint('circle', { width: 60, height: 20 },
      { x: 0, y: 0 }, { x: 100, y: 0 })
    expect(p.x).toBeCloseTo(30)
    expect(p.y).toBeCloseTo(0)
  })

  it('clips a ray to a rectangle through the right edge', () => {
    // center=(0,0), rect half-widths (10, 5), target well to the right
    const p = anchorPoint('rect', { width: 20, height: 10 },
      { x: 0, y: 0 }, { x: 100, y: 0 })
    expect(p.x).toBeCloseTo(10)
    expect(p.y).toBeCloseTo(0)
  })

  it('clips a ray to a rectangle through the top edge', () => {
    const p = anchorPoint('rect', { width: 20, height: 10 },
      { x: 0, y: 0 }, { x: 0, y: -100 })
    expect(p.x).toBeCloseTo(0)
    expect(p.y).toBeCloseTo(-5)
  })

  it('clips a diagonal ray to a rectangle', () => {
    // 45-degree ray. Rect 10x10, so anchor is at (5, 5).
    const p = anchorPoint('rect', { width: 10, height: 10 },
      { x: 0, y: 0 }, { x: 100, y: 100 })
    expect(p.x).toBeCloseTo(5)
    expect(p.y).toBeCloseTo(5)
  })
})
