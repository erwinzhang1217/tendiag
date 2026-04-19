import { describe, expect, it } from 'vitest'
import { validateDocument } from './validate'
import { emptyDocument } from '../types/document'

describe('validateDocument', () => {
  it('accepts a fresh empty document', () => {
    const r = validateDocument(emptyDocument())
    expect(r.ok).toBe(true)
    expect(r.errors).toEqual([])
  })

  it('rejects a document with the wrong version', () => {
    const d: any = { ...emptyDocument(), version: '0.5' }
    const r = validateDocument(d)
    expect(r.ok).toBe(false)
    expect(r.errors[0]).toMatch(/version/)
  })

  it('rejects a bond that references a missing node', () => {
    const d = emptyDocument()
    d.bonds.push({ id: 'b1', src: 'nonexistent', dst: 'also-missing' })
    const r = validateDocument(d)
    expect(r.ok).toBe(false)
    expect(r.errors.join('\n')).toMatch(/nonexistent/)
  })

  it('rejects a node with a disallowed type', () => {
    const d: any = emptyDocument()
    d.nodes.push({ id: 'n1', type: 'unicorn' })
    const r = validateDocument(d)
    expect(r.ok).toBe(false)
  })

  it('rejects non-unique node ids', () => {
    const d = emptyDocument()
    d.nodes.push({ id: 'n1', type: 'corner' })
    d.nodes.push({ id: 'n1', type: 'site' })
    const r = validateDocument(d)
    expect(r.ok).toBe(false)
    expect(r.errors.join('\n')).toMatch(/duplicate/i)
  })

  it('accepts an open-ended bond when dstPos is set and dst is absent', () => {
    const d = emptyDocument()
    d.nodes.push({ id: 'n1', type: 'site' })
    d.bonds.push({ id: 'b1', src: 'n1', dstPos: { x: 100, y: 100 } })
    const r = validateDocument(d)
    expect(r.ok).toBe(true)
    expect(r.errors).toEqual([])
  })

  it('rejects a bond with neither dst nor dstPos', () => {
    const d = emptyDocument()
    d.nodes.push({ id: 'n1', type: 'site' })
    d.bonds.push({ id: 'b1', src: 'n1' })
    const r = validateDocument(d)
    expect(r.ok).toBe(false)
    expect(r.errors.join('\n')).toMatch(/dstPos/)
  })
})
