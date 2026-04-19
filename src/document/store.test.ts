import { beforeEach, describe, expect, it } from 'vitest'
import { createStore, __resetIdsForTests } from './store'
import { emptyDocument } from '../types/document'

beforeEach(() => { __resetIdsForTests() })

describe('createStore', () => {
  it('starts empty when given no initial document', () => {
    const s = createStore()
    expect(s.get().nodes).toEqual([])
    expect(s.get().bonds).toEqual([])
  })

  it('accepts an initial document and exposes it via get()', () => {
    const init = emptyDocument()
    init.metadata = { title: 'hello' }
    const s = createStore(init)
    expect(s.get().metadata?.title).toBe('hello')
  })

  it('emits a change event after a mutation', () => {
    const s = createStore()
    let fired = 0
    s.subscribe(() => { fired++ })
    s.commit(doc => { doc.metadata = { title: 'x' } })
    expect(fired).toBe(1)
  })
})

describe('node mutations', () => {
  it('addNode assigns a stable id and appends the node', () => {
    const s = createStore()
    const id = s.addNode({ type: 'corner', gridPos: { row: 0, col: 0 } })
    expect(id).toMatch(/^n\d+$/)
    expect(s.get().nodes).toHaveLength(1)
    expect(s.get().nodes[0].type).toBe('corner')
  })

  it('updateNode merges fields onto the existing node', () => {
    const s = createStore()
    const id = s.addNode({ type: 'site', gridPos: { row: 1, col: 1 } })
    s.updateNode(id, { label: 'a', color: '#abcdef' })
    const n = s.get().nodes.find(x => x.id === id)!
    expect(n.label).toBe('a')
    expect(n.color).toBe('#abcdef')
    expect(n.type).toBe('site')
  })

  it('removeNode cascades to incident bonds', () => {
    const s = createStore()
    const a = s.addNode({ type: 'corner' })
    const b = s.addNode({ type: 'site' })
    const c = s.addNode({ type: 'corner' })
    s.addBond({ src: a, dst: b })
    s.addBond({ src: b, dst: c })
    s.addBond({ src: a, dst: c })  // unrelated to b
    expect(s.get().bonds).toHaveLength(3)
    s.removeNode(b)
    expect(s.get().nodes.map(n => n.id)).toEqual([a, c])
    expect(s.get().bonds).toHaveLength(1)
    expect(s.get().bonds[0].src).toBe(a)
    expect(s.get().bonds[0].dst).toBe(c)
  })
})
