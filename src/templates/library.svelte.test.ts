import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createLibrary } from './library.svelte'
import { SHIPPED_TEMPLATES } from './shipped'

const USER_KEY = 'tendiag.user-templates'

beforeEach(() => { localStorage.clear() })
afterEach(()  => { localStorage.clear() })

describe('createLibrary', () => {
  it('exposes shipped templates by default', () => {
    const lib = createLibrary()
    expect(lib.all.map(t => t.id)).toEqual(SHIPPED_TEMPLATES.map(t => t.id))
  })

  it('saveUser adds a user template and exposes it in .all', () => {
    const lib = createLibrary()
    const before = lib.all.length
    lib.saveUser('my pattern', {
      nodes: [{ id: 'n1', type: 'corner' }],
      bonds: [],
      canonicalLayout: { n1: { row: 0, col: 0 } },
    })
    expect(lib.all.length).toBe(before + 1)
    const mine = lib.all.find(t => t.name === 'my pattern')!
    expect(mine.source).toBe('user')
    expect(mine.id).toMatch(/^user-\d+$/)
  })

  it('user templates persist across library instances via localStorage', () => {
    const lib1 = createLibrary()
    lib1.saveUser('persisted', {
      nodes: [{ id: 'n1', type: 'site' }],
      bonds: [],
      canonicalLayout: { n1: { row: 0, col: 0 } },
    })
    const lib2 = createLibrary()
    const found = lib2.all.find(t => t.name === 'persisted')
    expect(found).toBeDefined()
    expect(found!.source).toBe('user')
  })

  it('ignores a corrupted localStorage blob and falls back to shipped-only', () => {
    localStorage.setItem(USER_KEY, '{ not valid json')
    const lib = createLibrary()
    expect(lib.all).toEqual(SHIPPED_TEMPLATES)
  })

  it('ignores a non-array JSON payload and falls back to shipped-only', () => {
    localStorage.setItem(USER_KEY, '{"foo": 1}')
    const lib = createLibrary()
    expect(lib.all).toEqual(SHIPPED_TEMPLATES)
  })
})
