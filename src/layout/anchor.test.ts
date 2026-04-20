import { describe, expect, it } from 'vitest'
import { anchorPoint } from './anchor'

describe('anchorPoint (fixed cardinal ports)', () => {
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

  it('returns the S port when target is below', () => {
    const p = anchorPoint('triangle-up', { width: 24, height: 20 },
      { x: 0, y: 0 }, { x: 0, y: 50 })
    expect(p).toEqual({ x: 0, y: 10 })
  })

  it('picks the dominant-axis port for diagonal targets', () => {
    // dx=80, dy=40 → |dx| > |dy| → E
    const p = anchorPoint('rect', { width: 20, height: 20 },
      { x: 0, y: 0 }, { x: 80, y: 40 })
    expect(p).toEqual({ x: 10, y: 0 })
  })

  it('uses bounding-box half-width/height for non-square shapes', () => {
    // Wide ellipse: E port at x = w/2 = 30
    const p = anchorPoint('circle', { width: 60, height: 20 },
      { x: 0, y: 0 }, { x: 100, y: 0 })
    expect(p).toEqual({ x: 30, y: 0 })
  })
})
