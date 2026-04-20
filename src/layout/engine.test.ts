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

  it('routes each bond between shape-boundary anchors, keyed by bond id', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    // corners default to 20x20 rects; centers at (0,0) and (80,0); anchors at
    // (10,0) and (70,0).
    doc.nodes.push({ id: 'a', type: 'corner', gridPos: { row: 0, col: 0 } })
    doc.nodes.push({ id: 'b', type: 'corner', gridPos: { row: 0, col: 2 } })
    doc.bonds.push({ id: 'e1', src: 'a', dst: 'b' })
    const g = layout(doc)
    expect(g.bonds['e1']).toEqual([{ x: 10, y: 0 }, { x: 70, y: 0 }])
  })

  it('routes an open bond from src anchor to dstPos', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    // site default circle 20x20 at (0,0); anchor toward (120,0) is (10,0).
    doc.nodes.push({ id: 'n1', type: 'site', gridPos: { row: 0, col: 0 } })
    doc.bonds.push({ id: 'b1', src: 'n1', dstPos: { x: 120, y: 0 } })
    const g = layout(doc)
    expect(g.bonds['b1']).toEqual([{ x: 10, y: 0 }, { x: 120, y: 0 }])
  })

  it('exposes resolved shape and size per positioned node', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({ id: 'n1', type: 'site', gridPos: { row: 0, col: 0 } })
    doc.nodes.push({ id: 'n2', type: 'corner', gridPos: { row: 0, col: 1 },
      shape: 'triangle-up', size: { width: 30, height: 24 } })
    const g = layout(doc)
    expect(g.shapes['n1']).toBe('circle')
    expect(g.sizes['n1']).toEqual({ width: 20, height: 20 })
    expect(g.shapes['n2']).toBe('triangle-up')
    expect(g.sizes['n2']).toEqual({ width: 30, height: 24 })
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

describe('bonds are always straight two-point paths', () => {
  it('straight diagonal for a diagonal bond between grid-aligned nodes', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({ id: 'a', type: 'corner', gridPos: { row: 0, col: 0 } })
    doc.nodes.push({ id: 'b', type: 'corner', gridPos: { row: 1, col: 2 } })
    doc.bonds.push({ id: 'e1', src: 'a', dst: 'b' })
    const g = layout(doc)
    // Centers at (0,0) and (80,40). |dx|=80 > |dy|=40 → E/W ports.
    // Src E port: (10, 0). Dst W port: (70, 40). Straight line between them.
    expect(g.bonds['e1']).toEqual([{ x: 10, y: 0 }, { x: 70, y: 40 }])
  })

  it('straight line for an open bond, regardless of dstPos alignment', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({ id: 'a', type: 'corner', gridPos: { row: 0, col: 0 } })
    doc.bonds.push({ id: 'e1', src: 'a', dstPos: { x: 80, y: 40 } })
    const g = layout(doc)
    expect(g.bonds['e1']).toHaveLength(2)
  })
})
