import { describe, expect, it } from 'vitest'
import { SHIPPED_TEMPLATES } from './shipped'

describe('SHIPPED_TEMPLATES', () => {
  it('contains at least one template', () => {
    expect(SHIPPED_TEMPLATES.length).toBeGreaterThan(0)
  })

  it('every template has source = "shipped" and a stable id', () => {
    for (const t of SHIPPED_TEMPLATES) {
      expect(t.source).toBe('shipped')
      expect(t.id).toMatch(/^[a-z0-9-]+$/)
    }
  })

  it('every template has consistent bond endpoints', () => {
    for (const t of SHIPPED_TEMPLATES) {
      const nodeIds = new Set(t.nodes.map(n => n.id))
      for (const b of t.bonds) {
        expect(nodeIds.has(b.src)).toBe(true)
        expect(nodeIds.has(b.dst)).toBe(true)
      }
    }
  })

  it('every template has a canonicalLayout entry for every node', () => {
    for (const t of SHIPPED_TEMPLATES) {
      for (const n of t.nodes) {
        expect(t.canonicalLayout[n.id]).toBeDefined()
      }
    }
  })

  it('includes the CTMRG 3x3 template', () => {
    const ctmrg = SHIPPED_TEMPLATES.find(t => t.id === 'ctmrg-3x3')
    expect(ctmrg).toBeDefined()
    expect(ctmrg!.nodes.length).toBe(9)
    expect(ctmrg!.bonds.length).toBe(12)
  })
})
