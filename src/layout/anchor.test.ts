import { describe, expect, it } from 'vitest'
import { anchorPoint, trianglePortOffset, pickTrianglePortIndex } from './anchor'

describe('anchorPoint — circle / rect use 4 cardinal ports', () => {
  it('returns the center when target equals center', () => {
    const p = anchorPoint('circle', { width: 20, height: 20 },
      { x: 100, y: 100 }, { x: 100, y: 100 })
    expect(p).toEqual({ x: 100, y: 100 })
  })

  it('returns the E port when target is to the right', () => {
    const p = anchorPoint('circle', { width: 20, height: 20 },
      { x: 0, y: 0 }, { x: 100, y: 0 })
    expect(p).toEqual({ x: 10, y: 0 })
  })

  it('returns the W port when target is to the left', () => {
    const p = anchorPoint('rect', { width: 20, height: 10 },
      { x: 0, y: 0 }, { x: -50, y: 0 })
    expect(p).toEqual({ x: -10, y: 0 })
  })

  it('returns the N port when target is above', () => {
    const p = anchorPoint('rect', { width: 20, height: 10 },
      { x: 0, y: 0 }, { x: 0, y: -100 })
    expect(p).toEqual({ x: 0, y: -5 })
  })

  it('picks the dominant-axis port for diagonal targets', () => {
    const p = anchorPoint('rect', { width: 20, height: 20 },
      { x: 0, y: 0 }, { x: 80, y: 40 })
    expect(p).toEqual({ x: 10, y: 0 })
  })
})

describe('anchorPoint — triangle 9-port layout', () => {
  it('uses the apex (N) port when target is straight above triangle-up', () => {
    const p = anchorPoint('triangle-up', { width: 24, height: 20 },
      { x: 0, y: 0 }, { x: 0, y: -100 })
    expect(p).toEqual({ x: 0, y: -10 })
  })

  it('uses a base port on triangle-up when target is below', () => {
    // Target at (40, 50) below & right of center. Base is at y = cy + hh = 10.
    // halfBaseLength = 12. delta = 40 (far right) → clamps to k=7.
    const p = anchorPoint('triangle-up', { width: 24, height: 20 },
      { x: 0, y: 0 }, { x: 40, y: 50 })
    // port_7 offset = 24 * (2*7 - 7) / 14 = 24 * 7 / 14 = 12 (= right corner of base)
    expect(p).toEqual({ x: 12, y: 10 })
  })

  it('uses apex of triangle-down when target is straight below', () => {
    const p = anchorPoint('triangle-down', { width: 24, height: 20 },
      { x: 0, y: 0 }, { x: 0, y: 100 })
    expect(p).toEqual({ x: 0, y: 10 })
  })

  it('uses apex of triangle-left when target is straight left', () => {
    const p = anchorPoint('triangle-left', { width: 20, height: 24 },
      { x: 0, y: 0 }, { x: -100, y: 0 })
    expect(p).toEqual({ x: -10, y: 0 })
  })

  it('uses apex of triangle-right when target is straight right', () => {
    const p = anchorPoint('triangle-right', { width: 20, height: 24 },
      { x: 0, y: 0 }, { x: 100, y: 0 })
    expect(p).toEqual({ x: 10, y: 0 })
  })
})

describe('triangle port helpers', () => {
  it('port 0 and 7 sit at the base endpoints, k=3,4 near center', () => {
    expect(trianglePortOffset(0, 14)).toBe(-7)
    expect(trianglePortOffset(7, 14)).toBe(7)
    expect(trianglePortOffset(3, 14)).toBeCloseTo(-1)
    expect(trianglePortOffset(4, 14)).toBeCloseTo(1)
  })

  it('pickTrianglePortIndex returns 0 at -halfBase and 7 at +halfBase', () => {
    expect(pickTrianglePortIndex(-10, 10)).toBe(0)
    expect(pickTrianglePortIndex(10, 10)).toBe(7)
  })

  it('pickTrianglePortIndex clamps extreme values', () => {
    expect(pickTrianglePortIndex(-100, 10)).toBe(0)
    expect(pickTrianglePortIndex(100, 10)).toBe(7)
  })

  it('pickTrianglePortIndex returns 3 or 4 near center', () => {
    expect(pickTrianglePortIndex(0, 12)).toBe(4)
    expect(pickTrianglePortIndex(-1, 12)).toBe(3)
  })
})
