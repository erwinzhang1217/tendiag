import type { Document, Node, Bond } from '../types/document'
import { createStore } from './store'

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
  }
}
