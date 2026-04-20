import { describe, expect, it } from 'vitest'
import { documentToJson, jsonToDocument } from './fileio'
import { emptyDocument } from '../types/document'
import { ctmrg3x3 } from '../fixtures/ctmrg-3x3'

describe('documentToJson', () => {
  it('serializes a document to pretty-printed JSON', () => {
    const out = documentToJson(emptyDocument())
    expect(out).toContain('"version": "1.0"')
    expect(out).toContain('\n')
  })

  it('round-trips through jsonToDocument without loss', () => {
    const json = documentToJson(ctmrg3x3)
    const back = jsonToDocument(json)
    expect(back.ok).toBe(true)
    expect(back.doc).toEqual(ctmrg3x3)
  })
})

describe('jsonToDocument', () => {
  it('rejects malformed JSON', () => {
    const r = jsonToDocument('{ not json')
    expect(r.ok).toBe(false)
    expect(r.error).toMatch(/parse/i)
  })

  it('rejects JSON that fails schema validation', () => {
    const r = jsonToDocument(JSON.stringify({ version: '0.5', nodes: [], bonds: [] }))
    expect(r.ok).toBe(false)
    expect(r.error).toMatch(/version/)
  })

  it('accepts a valid empty document', () => {
    const r = jsonToDocument(documentToJson(emptyDocument()))
    expect(r.ok).toBe(true)
  })
})
