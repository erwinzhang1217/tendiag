import { describe, expect, it } from 'vitest'
import { applyTemplate } from './apply'
import { emptyDocument } from '../types/document'
import type { Template, Match } from '../types/template'

const t: Template = {
  id: 'x', name: 'x', source: 'shipped',
  nodes: [
    { id: 'a', type: 'corner', shape: 'circle', size: { width: 20, height: 20 } },
    { id: 'b', type: 'corner' },
  ],
  bonds: [{ src: 'a', dst: 'b' }],
  canonicalLayout: { a: { row: 0, col: 0 }, b: { row: 0, col: 5 } },
  createdAt: '', updatedAt: '',
}

describe('applyTemplate', () => {
  it('writes canonicalLayout gridPos onto mapped nodes', () => {
    const doc = emptyDocument()
    doc.nodes.push({ id: 'n1', type: 'corner', freePos: { x: 31, y: 17 } })
    doc.nodes.push({ id: 'n2', type: 'corner', freePos: { x: 99, y: 3 } })
    const match: Match = { templateId: t.id, mapping: { a: 'n1', b: 'n2' }, coverage: 2 }
    const out = applyTemplate(doc, t, match)
    const n1 = out.nodes.find(n => n.id === 'n1')!
    const n2 = out.nodes.find(n => n.id === 'n2')!
    expect(n1.gridPos).toEqual({ row: 0, col: 0 })
    expect(n2.gridPos).toEqual({ row: 0, col: 5 })
    expect(n1.freePos).toBeUndefined()
    expect(n2.freePos).toBeUndefined()
  })

  it('copies canonical shape and size when present in the template', () => {
    const doc = emptyDocument()
    doc.nodes.push({ id: 'n1', type: 'corner', gridPos: { row: 9, col: 9 } })
    doc.nodes.push({ id: 'n2', type: 'corner', gridPos: { row: 9, col: 9 } })
    const match: Match = { templateId: t.id, mapping: { a: 'n1', b: 'n2' }, coverage: 2 }
    const out = applyTemplate(doc, t, match)
    const n1 = out.nodes.find(n => n.id === 'n1')!
    expect(n1.shape).toBe('circle')
    expect(n1.size).toEqual({ width: 20, height: 20 })
  })

  it('leaves unmapped nodes untouched', () => {
    const doc = emptyDocument()
    doc.nodes.push({ id: 'n1', type: 'corner', freePos: { x: 0, y: 0 } })
    doc.nodes.push({ id: 'n2', type: 'corner', freePos: { x: 99, y: 3 } })
    doc.nodes.push({ id: 'n3', type: 'site',   freePos: { x: 44, y: 55 } })
    const match: Match = { templateId: t.id, mapping: { a: 'n1', b: 'n2' }, coverage: 2 }
    const out = applyTemplate(doc, t, match)
    const n3 = out.nodes.find(n => n.id === 'n3')!
    expect(n3.freePos).toEqual({ x: 44, y: 55 })
    expect(n3.gridPos).toBeUndefined()
  })

  it('does not mutate the input document', () => {
    const doc = emptyDocument()
    doc.nodes.push({ id: 'n1', type: 'corner', freePos: { x: 10, y: 10 } })
    doc.nodes.push({ id: 'n2', type: 'corner', freePos: { x: 20, y: 20 } })
    const match: Match = { templateId: t.id, mapping: { a: 'n1', b: 'n2' }, coverage: 2 }
    applyTemplate(doc, t, match)
    expect(doc.nodes[0].freePos).toEqual({ x: 10, y: 10 })
    expect(doc.nodes[0].gridPos).toBeUndefined()
  })
})
