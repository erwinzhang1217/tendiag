import type { Template } from '../types/template'
import type { TemplateLibrary } from '../templates/library.svelte'

export const BUNDLE_VERSION = '1.0'

export interface ImportResult {
  ok: boolean
  added?: number
  error?: string
}

/** Serialize the library's user templates as a shareable JSON bundle. */
export function exportUserBundle(library: TemplateLibrary): string {
  const templates = library.all.filter(t => t.source === 'user')
  return JSON.stringify({ version: BUNDLE_VERSION, templates }, null, 2)
}

/** Merge an external bundle into the library (duplicates by id are skipped). */
export function importBundle(library: TemplateLibrary, raw: string): ImportResult {
  let parsed: unknown
  try { parsed = JSON.parse(raw) }
  catch (e) { return { ok: false, error: `parse error: ${(e as Error).message}` } }
  if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'not an object' }
  const obj = parsed as { version?: unknown; templates?: unknown }
  if (obj.version !== BUNDLE_VERSION) {
    return { ok: false, error: `unsupported bundle version ${String(obj.version)}` }
  }
  if (!Array.isArray(obj.templates)) {
    return { ok: false, error: 'templates field is missing or not an array' }
  }
  const added = library.addUserTemplates(obj.templates as Template[])
  return { ok: true, added }
}
