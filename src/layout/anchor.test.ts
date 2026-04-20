import { describe, expect, it } from 'vitest'
import { anchorPoint } from './anchor'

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

describe('anchorPoint — triangle apex + continuous base', () => {
  it('uses the apex when the target is in the apex direction', () => {
    const p = anchorPoint('triangle-up', { width: 24, height: 20 },
      { x: 0, y: 0 }, { x: 0, y: -100 })
    expect(p).toEqual({ x: 0, y: -10 })
  })

  it('port x follows the target x when target is within the base extent', () => {
    // Base half-width = 12. Target x = 8 is within, so port.x = 8 (strict V).
    const p = anchorPoint('triangle-up', { width: 24, height: 20 },
      { x: 0, y: 0 }, { x: 8, y: 50 })
    expect(p).toEqual({ x: 8, y: 10 })
  })

  it('clamps port x to the base when target x is outside the base', () => {
    // Target x = 40, but base half-width = 12, so port.x clamps to +12.
    const p = anchorPoint('triangle-up', { width: 24, height: 20 },
      { x: 0, y: 0 }, { x: 40, y: 50 })
    expect(p).toEqual({ x: 12, y: 10 })
  })

  it('works symmetrically for triangle-down', () => {
    const p = anchorPoint('triangle-down', { width: 24, height: 20 },
      { x: 0, y: 0 }, { x: 5, y: -100 })
    // Apex is below; target above → base port at y = -hh = -10, x = 5.
    expect(p).toEqual({ x: 5, y: -10 })
  })

  it('triangle-left has continuous port y along its right base', () => {
    // Apex on the left; base on the right. Target below to the right → base.
    const p = anchorPoint('triangle-left', { width: 20, height: 24 },
      { x: 0, y: 0 }, { x: 50, y: 5 })
    // port.x = +hw = 10, port.y = target.y (within half-height 12) = 5.
    expect(p).toEqual({ x: 10, y: 5 })
  })
})
