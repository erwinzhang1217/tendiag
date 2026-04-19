import { describe, expect, it } from 'vitest'
import { ctmrg3x3 } from './ctmrg-3x3'
import { validateDocument } from '../document/validate'
import { layout } from '../layout/engine'

describe('ctmrg3x3 fixture', () => {
  it('is a valid document', () => {
    const r = validateDocument(ctmrg3x3)
    expect(r.errors).toEqual([])
    expect(r.ok).toBe(true)
  })

  it('lays out all 9 nodes at distinct positions', () => {
    const g = layout(ctmrg3x3)
    expect(Object.keys(g.nodes)).toHaveLength(9)
    const keys = Object.values(g.nodes).map(p => `${p.x},${p.y}`)
    expect(new Set(keys).size).toBe(9)
  })

  it('routes all 12 bonds', () => {
    const g = layout(ctmrg3x3)
    expect(Object.keys(g.bonds)).toHaveLength(12)
  })

  it('center cross bonds are straight two-point paths', () => {
    const g = layout(ctmrg3x3)
    for (const bid of ['b9', 'b10', 'b11', 'b12']) {
      expect(g.bonds[bid]).toHaveLength(2)
    }
  })
})
