import { describe, expect, it } from 'vitest'
import { standardize } from './standardize'
import { emptyDocument } from '../types/document'

describe('standardize', () => {
  it('returns a new document (does not mutate input)', () => {
    const doc = emptyDocument()
    doc.nodes.push({ id: 'n1', type: 'site', freePos: { x: 25, y: 25 } })
    const out = standardize(doc)
    expect(out).not.toBe(doc)
    expect(doc.nodes[0].freePos).toEqual({ x: 25, y: 25 })
  })

  it('converts freePos to nearest gridPos', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    // (85, 125) → col 2, row 3 on a 40px grid
    doc.nodes.push({ id: 'n1', type: 'site', freePos: { x: 85, y: 125 } })
    const out = standardize(doc)
    expect(out.nodes[0].freePos).toBeUndefined()
    expect(out.nodes[0].gridPos).toEqual({ row: 3, col: 2 })
  })

  it('leaves an already-gridded node untouched', () => {
    const doc = emptyDocument()
    doc.nodes.push({ id: 'n1', type: 'corner', gridPos: { row: 1, col: 2 } })
    const out = standardize(doc)
    expect(out.nodes[0].gridPos).toEqual({ row: 1, col: 2 })
    expect(out.nodes[0].freePos).toBeUndefined()
  })

  it('is idempotent (running twice == running once)', () => {
    const doc = emptyDocument()
    doc.nodes.push({ id: 'n1', type: 'site', freePos: { x: 85, y: 125 } })
    doc.nodes.push({ id: 'n2', type: 'corner', freePos: { x: 12, y: -3 } })
    const once = standardize(doc)
    const twice = standardize(once)
    expect(twice).toEqual(once)
  })
})

describe('collision resolution', () => {
  it('bumps the second colliding node to a neighboring free cell', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({ id: 'a', type: 'site', freePos: { x: 3, y: 2 } })
    doc.nodes.push({ id: 'b', type: 'site', freePos: { x: -4, y: 5 } })
    const out = standardize(doc)
    expect(out.nodes[0].gridPos).toEqual({ row: 0, col: 0 })
    expect(out.nodes[1].gridPos).not.toEqual({ row: 0, col: 0 })
  })

  it('never leaves two nodes in the same cell', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    for (let i = 0; i < 5; i++) {
      doc.nodes.push({ id: 'n' + i, type: 'site', freePos: { x: 0, y: 0 } })
    }
    const out = standardize(doc)
    const keys = out.nodes.map(n => `${n.gridPos!.row},${n.gridPos!.col}`)
    expect(new Set(keys).size).toBe(5)
  })

  it('does not bump a node that lands on an unoccupied cell', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({ id: 'a', type: 'site', freePos: { x: 0, y: 0 } })
    doc.nodes.push({ id: 'b', type: 'site', freePos: { x: 85, y: 0 } })
    const out = standardize(doc)
    expect(out.nodes[0].gridPos).toEqual({ row: 0, col: 0 })
    expect(out.nodes[1].gridPos).toEqual({ row: 0, col: 2 })
  })
})

describe('open-bond dstPos snapping', () => {
  it('snaps dstPos to the nearest grid cell center', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({ id: 'a', type: 'site', gridPos: { row: 0, col: 0 } })
    doc.bonds.push({ id: 'b1', src: 'a', dstPos: { x: 85, y: -3 } })
    const out = standardize(doc)
    expect(out.bonds[0].dstPos).toEqual({ x: 80, y: 0 })
  })

  it('leaves a closed bond (dst set) untouched', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({ id: 'a', type: 'site', gridPos: { row: 0, col: 0 } })
    doc.nodes.push({ id: 'b', type: 'site', gridPos: { row: 0, col: 1 } })
    doc.bonds.push({ id: 'b1', src: 'a', dst: 'b' })
    const out = standardize(doc)
    expect(out.bonds[0].dst).toBe('b')
    expect(out.bonds[0].dstPos).toBeUndefined()
  })
})

describe('triangle rescale', () => {
  it('rescales a triangle-up width to align a single base bond', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({ id: 'tri', type: 'projector-up', gridPos: { row: 0, col: 0 } })
    doc.nodes.push({ id: 'n', type: 'site', gridPos: { row: 2, col: 1 } })
    doc.bonds.push({ id: 'b1', src: 'tri', dst: 'n' })
    const out = standardize(doc)
    // Target n at (40, 80). Triangle at (0, 0). delta_x = 40. m=1, k=7.
    // Required width such that port_7 = 40: w * 7/16 = 40 → w = 640/7 ≈ 91.43.
    expect(out.nodes[0].size?.width).toBeCloseTo(640 / 7)
  })

  it('leaves a triangle untouched when only the apex is connected', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({
      id: 'tri', type: 'projector-up',
      shape: 'triangle-up', size: { width: 24, height: 20 },
      gridPos: { row: 2, col: 0 },
    })
    // Target strictly above triangle-up — apex direction.
    doc.nodes.push({ id: 'n', type: 'site', gridPos: { row: 0, col: 0 } })
    doc.bonds.push({ id: 'b1', src: 'tri', dst: 'n' })
    const out = standardize(doc)
    expect(out.nodes[0].size).toEqual({ width: 24, height: 20 })
  })

  it('rescales a triangle-up to span its two base bonds symmetrically', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({ id: 'tri', type: 'projector-up', gridPos: { row: 0, col: 2 } })
    // Two targets below, one to the left and one to the right, symmetric.
    doc.nodes.push({ id: 'n1', type: 'site', gridPos: { row: 2, col: 0 } })
    doc.nodes.push({ id: 'n2', type: 'site', gridPos: { row: 2, col: 4 } })
    doc.bonds.push({ id: 'b1', src: 'tri', dst: 'n1' })
    doc.bonds.push({ id: 'b2', src: 'tri', dst: 'n2' })
    const out = standardize(doc)
    // Triangle at (80, 0). n1 at (0, 80), delta=-80. n2 at (160, 80), delta=+80.
    // m=2, sorted: [-80, 80]; k=[0, 7]. f=±7/16, denom=2*(7/16)^2=49/128.
    // numer = (-7/16)*(-80) + (7/16)*80 = 70. newBase = 70/(49/128) = 1280/7.
    expect(out.nodes[0].size?.width).toBeCloseTo(1280 / 7)
  })

  it('preserves triangle height when rescaling width', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({
      id: 'tri', type: 'projector-up',
      size: { width: 24, height: 28 },
      gridPos: { row: 0, col: 0 },
    })
    doc.nodes.push({ id: 'n', type: 'site', gridPos: { row: 2, col: 1 } })
    doc.bonds.push({ id: 'b1', src: 'tri', dst: 'n' })
    const out = standardize(doc)
    expect(out.nodes[0].size?.height).toBe(28)
  })

  it('rescales a triangle-left height from a single base bond to the right', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    // triangle-left has apex on left, base on right.
    doc.nodes.push({
      id: 'tri', type: 'projector-left',
      gridPos: { row: 0, col: 0 },
    })
    // Base bond: target is to the right and below (so base-side, below apex axis).
    doc.nodes.push({ id: 'n', type: 'site', gridPos: { row: 2, col: 2 } })
    doc.bonds.push({ id: 'b1', src: 'tri', dst: 'n' })
    const out = standardize(doc)
    // Vertical triangle; base is on right. base axis is y. delta_y = 80. k=7.
    // newBase = 80 * 16 / 7 ≈ 182.86.
    expect(out.nodes[0].size?.height).toBeCloseTo(80 * 16 / 7)
  })
})
