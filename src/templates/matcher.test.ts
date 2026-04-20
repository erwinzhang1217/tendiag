import { describe, expect, it } from 'vitest'
import { findMatches } from './matcher'
import { emptyDocument } from '../types/document'
import type { Template } from '../types/template'

/** A tiny template: two corners joined by one bond. */
const twoCornerTemplate: Template = {
  id: 'two-corner',
  name: 'two-corner',
  source: 'shipped',
  nodes: [
    { id: 'a', type: 'corner' },
    { id: 'b', type: 'corner' },
  ],
  bonds: [{ src: 'a', dst: 'b' }],
  canonicalLayout: {
    a: { row: 0, col: 0 },
    b: { row: 0, col: 1 },
  },
  createdAt: '', updatedAt: '',
}

describe('findMatches', () => {
  it('returns no matches on an empty document', () => {
    const matches = findMatches(emptyDocument(), twoCornerTemplate)
    expect(matches).toEqual([])
  })

  it('finds a match between two corners joined by a bond', () => {
    const d = emptyDocument()
    d.nodes.push({ id: 'n1', type: 'corner', gridPos: { row: 0, col: 0 } })
    d.nodes.push({ id: 'n2', type: 'corner', gridPos: { row: 0, col: 1 } })
    d.bonds.push({ id: 'b1', src: 'n1', dst: 'n2' })
    const matches = findMatches(d, twoCornerTemplate)
    expect(matches.length).toBeGreaterThan(0)
    const m = matches[0]
    expect(new Set(Object.values(m.mapping))).toEqual(new Set(['n1', 'n2']))
    expect(m.coverage).toBe(2)
    expect(m.templateId).toBe('two-corner')
  })

  it('returns no match when node types differ', () => {
    const d = emptyDocument()
    d.nodes.push({ id: 'n1', type: 'corner', gridPos: { row: 0, col: 0 } })
    d.nodes.push({ id: 'n2', type: 'site',   gridPos: { row: 0, col: 1 } })
    d.bonds.push({ id: 'b1', src: 'n1', dst: 'n2' })
    const matches = findMatches(d, twoCornerTemplate)
    expect(matches).toEqual([])
  })

  it('returns no match when the required bond is missing', () => {
    const d = emptyDocument()
    d.nodes.push({ id: 'n1', type: 'corner', gridPos: { row: 0, col: 0 } })
    d.nodes.push({ id: 'n2', type: 'corner', gridPos: { row: 0, col: 1 } })
    const matches = findMatches(d, twoCornerTemplate)
    expect(matches).toEqual([])
  })

  it('treats bonds as undirected', () => {
    const d = emptyDocument()
    d.nodes.push({ id: 'n1', type: 'corner', gridPos: { row: 0, col: 0 } })
    d.nodes.push({ id: 'n2', type: 'corner', gridPos: { row: 0, col: 1 } })
    d.bonds.push({ id: 'b1', src: 'n2', dst: 'n1' })
    const matches = findMatches(d, twoCornerTemplate)
    expect(matches.length).toBeGreaterThan(0)
  })

  it('finds multiple matches when the document has multiple embeddings', () => {
    const d = emptyDocument()
    d.nodes.push({ id: 'n1', type: 'corner', gridPos: { row: 0, col: 0 } })
    d.nodes.push({ id: 'n2', type: 'corner', gridPos: { row: 0, col: 1 } })
    d.nodes.push({ id: 'n3', type: 'corner', gridPos: { row: 0, col: 2 } })
    d.bonds.push({ id: 'b1', src: 'n1', dst: 'n2' })
    d.bonds.push({ id: 'b2', src: 'n2', dst: 'n3' })
    d.bonds.push({ id: 'b3', src: 'n1', dst: 'n3' })
    const matches = findMatches(d, twoCornerTemplate)
    expect(matches.length).toBe(6)
  })
})
