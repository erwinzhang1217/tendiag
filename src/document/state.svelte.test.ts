import { describe, expect, it, beforeEach } from 'vitest'
import { createDocumentState } from './state.svelte'
import { __resetIdsForTests } from './store'
import { SHIPPED_TEMPLATES } from '../templates/shipped'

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

describe('replaceDocument', () => {
  it('replaces the full document in one undo step', () => {
    const s = createDocumentState()
    s.addNode({ type: 'site' })
    // JSON round-trip to unwrap the reactive proxy that $state wraps around s.doc.
    const replacement = JSON.parse(JSON.stringify(s.doc))
    replacement.nodes.push({ id: 'extra', type: 'corner', gridPos: { row: 5, col: 5 } })
    s.replaceDocument(replacement)
    expect(s.doc.nodes.length).toBe(2)
    s.undo()
    expect(s.doc.nodes.length).toBe(1)
  })
})

describe('template integration', () => {
  const testLibrary = { all: SHIPPED_TEMPLATES } as const

  it('findTopMatch returns null when no template matches', () => {
    const s = createDocumentState()
    s.addNode({ type: 'site' })
    expect(s.findTopMatch(testLibrary)).toBeNull()
  })

  it('findTopMatch finds the CTMRG 3x3 shipped template on the fixture', async () => {
    const { ctmrg3x3 } = await import('../fixtures/ctmrg-3x3')
    const s = createDocumentState(structuredClone(ctmrg3x3))
    const match = s.findTopMatch(testLibrary)
    expect(match).not.toBeNull()
    expect(match!.templateId).toBe('ctmrg-3x3')
    expect(match!.coverage).toBe(9)
  })

  it('applyTopMatch commits canonical layout as one undo step', async () => {
    const { ctmrg3x3 } = await import('../fixtures/ctmrg-3x3')
    const initial = structuredClone(ctmrg3x3)
    const targetNode = initial.nodes.find(n => n.id === 'c00')!
    delete targetNode.gridPos
    targetNode.freePos = { x: 17, y: 23 }
    const s = createDocumentState(initial)
    const match = s.findTopMatch(testLibrary)!
    s.applyTopMatch(testLibrary, match)
    const c00 = s.doc.nodes.find(n => n.id === 'c00')!
    expect(c00.gridPos).toEqual({ row: 0, col: 0 })
    expect(c00.freePos).toBeUndefined()
    s.undo()
    expect(s.doc.nodes.find(n => n.id === 'c00')!.freePos).toEqual({ x: 17, y: 23 })
  })
})
