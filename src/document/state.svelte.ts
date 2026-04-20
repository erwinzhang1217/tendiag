import type { Document, Node, Bond } from '../types/document'
import { createStore } from './store'
import { standardize as standardizeDoc } from '../standardize/standardize'
import { findMatches } from '../templates/matcher'
import { applyTemplate as applyTemplateFn } from '../templates/apply'
import type { Match, Template } from '../types/template'

export interface DocumentState {
  readonly doc: Document
  readonly canUndo: boolean
  readonly canRedo: boolean
  addNode(node: Omit<Node, 'id'>): string
  updateNode(id: string, patch: Partial<Omit<Node, 'id'>>): void
  removeNode(id: string): void
  addBond(bond: Omit<Bond, 'id'>): string
  updateBond(id: string, patch: Partial<Omit<Bond, 'id'>>): void
  removeBond(id: string): void
  undo(): void
  redo(): void
  /** Snap freeform positions to grid. No-op if already canonical. */
  standardize(): void
  /** Replace the full document as one undo step. */
  replaceDocument(next: Document): void
  /** Highest-coverage match in the given library, or null. */
  findTopMatch(library: { all: readonly Template[] }): Match | null
  /** Commit the template's canonical layout through the store (one undo step). */
  applyTopMatch(library: { all: readonly Template[] }, match: Match): void
}

export function createDocumentState(initial?: Document): DocumentState {
  const store = createStore(initial)
  let doc = $state(store.get())
  let canUndo = $state(store.canUndo())
  let canRedo = $state(store.canRedo())

  store.subscribe(next => {
    doc = next
    canUndo = store.canUndo()
    canRedo = store.canRedo()
  })

  return {
    get doc() { return doc },
    get canUndo() { return canUndo },
    get canRedo() { return canRedo },
    addNode: store.addNode,
    updateNode: store.updateNode,
    removeNode: store.removeNode,
    addBond: store.addBond,
    updateBond: store.updateBond,
    removeBond: store.removeBond,
    undo: store.undo,
    redo: store.redo,
    standardize: () => {
      const current = store.get()
      const next = standardizeDoc(current)
      // No-op detection: deep-equal via JSON means no new undo step is created.
      if (JSON.stringify(next) === JSON.stringify(current)) return
      store.commit(d => {
        d.nodes = next.nodes
        d.bonds = next.bonds
      })
    },
    findTopMatch(library) {
      let best: Match | null = null
      for (const t of library.all) {
        const found = findMatches(store.get(), t)
        for (const m of found) {
          if (!best || m.coverage > best.coverage) best = m
        }
      }
      return best
    },
    applyTopMatch(library, match) {
      const template = library.all.find(t => t.id === match.templateId)
      if (!template) return
      const next = applyTemplateFn(store.get(), template, match)
      store.commit(d => {
        d.nodes = next.nodes
        d.bonds = next.bonds
      })
    },
    replaceDocument(next) {
      store.commit(d => {
        d.version = next.version
        d.canvas = structuredClone(next.canvas)
        d.nodes = structuredClone(next.nodes)
        d.bonds = structuredClone(next.bonds)
        d.groups = structuredClone(next.groups)
        d.annotations = structuredClone(next.annotations)
        d.metadata = next.metadata ? structuredClone(next.metadata) : undefined
      })
    },
  }
}
