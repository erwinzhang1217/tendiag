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
