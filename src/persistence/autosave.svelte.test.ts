import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDocumentState } from '../document/state.svelte'
import { installAutosave, loadInitial, AUTOSAVE_DEBOUNCE_MS } from './autosave.svelte'

const KEY = 'tendiag.document'

beforeEach(() => { localStorage.clear() })
afterEach(()  => { localStorage.clear() })

describe('autosave', () => {
  it('loadInitial returns null when nothing is stored', () => {
    expect(loadInitial()).toBeNull()
  })

  it('writes the document to localStorage after the debounce window', async () => {
    const state = createDocumentState()
    const stop = installAutosave(state)
    state.addNode({ type: 'site' })
    await new Promise(r => setTimeout(r, AUTOSAVE_DEBOUNCE_MS + 50))
    const stored = localStorage.getItem(KEY)
    expect(stored).not.toBeNull()
    expect(stored!).toContain('"site"')
    stop()
  })

  it('coalesces bursts into a single write', async () => {
    const state = createDocumentState()
    const stop = installAutosave(state)
    const spy = vi.spyOn(Storage.prototype, 'setItem')
    state.addNode({ type: 'site' })
    state.addNode({ type: 'corner' })
    state.addNode({ type: 'site' })
    await new Promise(r => setTimeout(r, AUTOSAVE_DEBOUNCE_MS + 50))
    const writesForKey = spy.mock.calls.filter(([k]) => k === KEY).length
    expect(writesForKey).toBe(1)
    spy.mockRestore()
    stop()
  })

  it('loadInitial returns a valid saved document', async () => {
    const state = createDocumentState()
    const stop = installAutosave(state)
    state.addNode({ type: 'site' })
    await new Promise(r => setTimeout(r, AUTOSAVE_DEBOUNCE_MS + 50))
    const loaded = loadInitial()
    expect(loaded).not.toBeNull()
    expect(loaded!.nodes.length).toBe(1)
    stop()
  })

  it('loadInitial returns null on corrupt stored JSON', () => {
    localStorage.setItem(KEY, '{ not json')
    expect(loadInitial()).toBeNull()
  })
})
