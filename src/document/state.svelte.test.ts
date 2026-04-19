import { describe, expect, it, beforeEach } from 'vitest'
import { createDocumentState } from './state.svelte'
import { __resetIdsForTests } from './store'

beforeEach(() => { __resetIdsForTests() })

describe('createDocumentState', () => {
  it('exposes the current document via state.doc', () => {
    const s = createDocumentState()
    expect(s.doc.nodes).toEqual([])
  })

  it('mutation via addNode updates state.doc', () => {
    const s = createDocumentState()
    s.addNode({ type: 'corner' })
    expect(s.doc.nodes).toHaveLength(1)
  })

  it('canUndo and canRedo reflect history state', () => {
    const s = createDocumentState()
    expect(s.canUndo).toBe(false)
    expect(s.canRedo).toBe(false)
    s.addNode({ type: 'corner' })
    expect(s.canUndo).toBe(true)
    s.undo()
    expect(s.canRedo).toBe(true)
  })

  it('undo and redo update state.doc', () => {
    const s = createDocumentState()
    s.addNode({ type: 'corner' })
    expect(s.doc.nodes).toHaveLength(1)
    s.undo()
    expect(s.doc.nodes).toHaveLength(0)
    s.redo()
    expect(s.doc.nodes).toHaveLength(1)
  })
})

describe('standardize integration', () => {
  it('standardize() snaps all freeform nodes to grid in one undo step', () => {
    const s = createDocumentState()
    const id = s.addNode({ type: 'site', freePos: { x: 85, y: 125 } })
    s.standardize()
    const n = s.doc.nodes.find(x => x.id === id)!
    // emptyDocument() gridSize is 8, so (85, 125) → col=11, row=16.
    expect(n.gridPos).toEqual({ row: 16, col: 11 })
    expect(n.freePos).toBeUndefined()
    s.undo()
    const n2 = s.doc.nodes.find(x => x.id === id)!
    expect(n2.freePos).toEqual({ x: 85, y: 125 })
    expect(n2.gridPos).toBeUndefined()
  })

  it('standardize() on an empty doc is a no-op (no new undo step)', () => {
    const s = createDocumentState()
    expect(s.canUndo).toBe(false)
    s.standardize()
    expect(s.canUndo).toBe(false)
  })

  it('standardize() on a canonical doc is a no-op', () => {
    const s = createDocumentState()
    s.addNode({ type: 'site', gridPos: { row: 0, col: 0 } })
    const beforeCount = s.doc.nodes.length
    s.standardize()
    expect(s.doc.nodes).toHaveLength(beforeCount)
    s.undo()
    expect(s.canUndo).toBe(false)
  })
})
