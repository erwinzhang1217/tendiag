import { describe, expect, it } from 'vitest'
import { createStore } from './store'
import { emptyDocument } from '../types/document'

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
