import type { DocumentState } from '../document/state.svelte'
import type { Document } from '../types/document'
import { documentToJson, jsonToDocument } from './fileio'

const KEY = 'tendiag.document'
export const AUTOSAVE_DEBOUNCE_MS = 300

/**
 * Subscribe to document mutations and persist the serialized form to
 * localStorage after a debounce window. Returns a teardown function to
 * remove the subscription.
 */
export function installAutosave(state: DocumentState): () => void {
  let pending: ReturnType<typeof setTimeout> | null = null
  let lastSerialized = ''

  function flush() {
    pending = null
    const current = documentToJson(state.doc)
    if (current === lastSerialized) return
    try {
      localStorage.setItem(KEY, current)
      lastSerialized = current
    } catch { /* quota exhausted — silent */ }
  }

  const stopEffect = $effect.root(() => {
    $effect(() => {
      // Reading state.doc makes this re-run on every document change.
      void state.doc
      if (pending) clearTimeout(pending)
      pending = setTimeout(flush, AUTOSAVE_DEBOUNCE_MS)
    })
  })

  return () => {
    if (pending) { clearTimeout(pending); pending = null }
    stopEffect()
  }
}

/** Read the saved document from localStorage, or null. */
export function loadInitial(): Document | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const result = jsonToDocument(raw)
    return result.ok ? result.doc! : null
  } catch {
    return null
  }
}
