import type { Document } from '../types/document'
import { validateDocument } from '../document/validate'

export interface LoadResult {
  ok: boolean
  doc?: Document
  error?: string
}

/** Pretty-print a document as stable JSON. */
export function documentToJson(doc: Document): string {
  return JSON.stringify(doc, null, 2)
}

/** Parse + validate a document JSON payload. */
export function jsonToDocument(raw: string): LoadResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (e) {
    return { ok: false, error: `parse error: ${(e as Error).message}` }
  }
  const result = validateDocument(parsed)
  if (!result.ok) return { ok: false, error: result.errors.join('; ') }
  return { ok: true, doc: parsed as Document }
}
