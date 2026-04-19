import { describe, expect, it } from 'vitest'
import { layout } from './engine'
import { emptyDocument } from '../types/document'

describe('layout engine', () => {
  it('places a grid-anchored node at (col * gridSize, row * gridSize)', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({ id: 'n1', type: 'site', gridPos: { row: 2, col: 3 } })
    const g = layout(doc)
    expect(g.nodes['n1']).toEqual({ x: 120, y: 80 })
  })

  it('places a free-positioned node at its freePos directly', () => {
    const doc = emptyDocument()
    doc.nodes.push({ id: 'n1', type: 'matrix-block', freePos: { x: 55, y: 77 } })
    const g = layout(doc)
    expect(g.nodes['n1']).toEqual({ x: 55, y: 77 })
  })

  it('routes each bond through routeBond and keys by bond id', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({ id: 'a', type: 'corner', gridPos: { row: 0, col: 0 } })
    doc.nodes.push({ id: 'b', type: 'corner', gridPos: { row: 0, col: 2 } })
    doc.bonds.push({ id: 'e1', src: 'a', dst: 'b' })
    const g = layout(doc)
    expect(g.bonds['e1']).toEqual([{ x: 0, y: 0 }, { x: 80, y: 0 }])
  })

  it('skips bonds whose endpoints cannot be positioned', () => {
    const doc = emptyDocument()
    doc.nodes.push({ id: 'a', type: 'corner', gridPos: { row: 0, col: 0 } })
    // b has neither gridPos nor freePos
    doc.nodes.push({ id: 'b', type: 'corner' })
    doc.bonds.push({ id: 'e1', src: 'a', dst: 'b' })
    const g = layout(doc)
    expect(g.bonds['e1']).toBeUndefined()
  })
})
