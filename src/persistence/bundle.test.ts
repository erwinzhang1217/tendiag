import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createLibrary } from '../templates/library.svelte'
import { exportUserBundle, importBundle } from './bundle'

beforeEach(() => { localStorage.clear() })
afterEach(()  => { localStorage.clear() })

describe('exportUserBundle', () => {
  it('returns a JSON string listing only user templates', () => {
    const lib = createLibrary()
    lib.saveUser('a', {
      nodes: [{ id: 'n1', type: 'site' }],
      bonds: [],
      canonicalLayout: { n1: { row: 0, col: 0 } },
    })
    const json = exportUserBundle(lib)
    const parsed = JSON.parse(json)
    expect(parsed.version).toBe('1.0')
    expect(parsed.templates.length).toBe(1)
    expect(parsed.templates[0].source).toBe('user')
  })
})

describe('importBundle', () => {
  it('merges new user templates into the library', () => {
    const lib = createLibrary()
    const countBefore = lib.all.length
    const bundle = JSON.stringify({
      version: '1.0',
      templates: [{
        id: 'user-42',
        name: 'imported',
        source: 'user',
        nodes: [{ id: 'n1', type: 'site' }],
        bonds: [],
        canonicalLayout: { n1: { row: 0, col: 0 } },
        createdAt: '', updatedAt: '',
      }],
    })
    const r = importBundle(lib, bundle)
    expect(r.ok).toBe(true)
    expect(lib.all.length).toBe(countBefore + 1)
    expect(lib.all.find(t => t.name === 'imported')).toBeDefined()
  })

  it('rejects malformed JSON', () => {
    const lib = createLibrary()
    const r = importBundle(lib, '{ bad')
    expect(r.ok).toBe(false)
  })

  it('rejects a bundle with wrong version', () => {
    const lib = createLibrary()
    const r = importBundle(lib, JSON.stringify({ version: '9.0', templates: [] }))
    expect(r.ok).toBe(false)
  })

  it('skips existing templates with the same id', () => {
    const lib = createLibrary()
    const saved = lib.saveUser('orig', {
      nodes: [{ id: 'n1', type: 'site' }],
      bonds: [],
      canonicalLayout: { n1: { row: 0, col: 0 } },
    })
    const bundle = JSON.stringify({
      version: '1.0',
      templates: [{
        ...saved,
        name: 'different name',
      }],
    })
    const r = importBundle(lib, bundle)
    expect(r.ok).toBe(true)
    expect(lib.all.find(t => t.id === saved.id)!.name).toBe('orig')
  })

  it('advances the id counter past imported ids so saveUser does not collide', () => {
    const lib = createLibrary()
    const bundle = JSON.stringify({
      version: '1.0',
      templates: [{
        id: 'user-20', name: 'imported', source: 'user',
        nodes: [{ id: 'n1', type: 'site' }],
        bonds: [],
        canonicalLayout: { n1: { row: 0, col: 0 } },
        createdAt: '', updatedAt: '',
      }],
    })
    const r = importBundle(lib, bundle)
    expect(r.ok).toBe(true)
    const fresh = lib.saveUser('after-import', {
      nodes: [{ id: 'n1', type: 'site' }],
      bonds: [],
      canonicalLayout: { n1: { row: 0, col: 0 } },
    })
    // Counter must have been bumped past 20.
    const freshNum = Number(/^user-(\d+)$/.exec(fresh.id)![1])
    expect(freshNum).toBeGreaterThan(20)
  })
})
