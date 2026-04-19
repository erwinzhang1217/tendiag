import type { Document, Node, Bond } from '../types/document'
import { emptyDocument } from '../types/document'

export type Unsubscribe = () => void
export type Listener = (doc: Document) => void

export interface Store {
  get(): Document
  subscribe(fn: Listener): Unsubscribe
  commit(mutator: (draft: Document) => void): void
  addNode(node: Omit<Node, 'id'>): string
  updateNode(id: string, patch: Partial<Omit<Node, 'id'>>): void
  removeNode(id: string): void
  addBond(bond: Omit<Bond, 'id'>): string
  updateBond(id: string, patch: Partial<Omit<Bond, 'id'>>): void
  removeBond(id: string): void
}

let idCounter = 0
const nextId = (prefix: 'n' | 'b'): string => `${prefix}${++idCounter}`

export function createStore(initial?: Document): Store {
  let doc: Document = initial ?? emptyDocument()
  const listeners = new Set<Listener>()
  const notify = () => { for (const l of listeners) l(doc) }
  const commit = (mutator: (draft: Document) => void) => {
    const next = structuredClone(doc)
    mutator(next)
    doc = next
    notify()
  }

  return {
    get: () => doc,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    commit,
    addNode(node) {
      const id = nextId('n')
      commit(d => { d.nodes.push({ ...node, id }) })
      return id
    },
    updateNode(id, patch) {
      commit(d => {
        const n = d.nodes.find(x => x.id === id)
        if (!n) throw new Error(`updateNode: no node ${id}`)
        Object.assign(n, patch)
      })
    },
    removeNode(id) {
      commit(d => {
        d.nodes = d.nodes.filter(n => n.id !== id)
        d.bonds = d.bonds.filter(b => b.src !== id && b.dst !== id)
      })
    },
    addBond(bond) {
      const id = nextId('b')
      commit(d => { d.bonds.push({ ...bond, id }) })
      return id
    },
    updateBond(id, patch) {
      commit(d => {
        const b = d.bonds.find(x => x.id === id)
        if (!b) throw new Error(`updateBond: no bond ${id}`)
        Object.assign(b, patch)
      })
    },
    removeBond(id) {
      commit(d => { d.bonds = d.bonds.filter(b => b.id !== id) })
    },
  }
}

export function __resetIdsForTests(): void {
  idCounter = 0
}
