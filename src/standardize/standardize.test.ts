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
