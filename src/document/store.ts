import type { Document } from '../types/document'
import { emptyDocument } from '../types/document'

export type Unsubscribe = () => void
export type Listener = (doc: Document) => void

export interface Store {
  get(): Document
  subscribe(fn: Listener): Unsubscribe
  /** Apply a mutation via a callback that receives a mutable draft. */
  commit(mutator: (draft: Document) => void): void
}

export function createStore(initial?: Document): Store {
  let doc: Document = initial ?? emptyDocument()
  const listeners = new Set<Listener>()

  return {
    get: () => doc,
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    commit(mutator) {
      // Clone-on-write keeps consumers safe from accidental external mutation.
      const next = structuredClone(doc)
      mutator(next)
      doc = next
      for (const l of listeners) l(doc)
    },
  }
}
