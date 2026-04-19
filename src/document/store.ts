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
  undo(): void
  redo(): void
  canUndo(): boolean
  canRedo(): boolean
}

let idCounter = 0
const nextId = (prefix: 'n' | 'b'): string => `${prefix}${++idCounter}`

/** Advance idCounter past any numeric-suffix IDs in the loaded document. */
function hydrateIdCounter(d: Document): void {
  const pat = /^[nb](\d+)$/
  let max = idCounter
  for (const n of d.nodes) {
    const m = pat.exec(n.id)
    if (m) max = Math.max(max, Number(m[1]))
  }
  for (const b of d.bonds) {
    const m = pat.exec(b.id)
    if (m) max = Math.max(max, Number(m[1]))
  }
  idCounter = max
}

/** History snapshots share no references with the live doc; always clone on write. */
const HISTORY_LIMIT = 100

export function createStore(initial?: Document): Store {
  const start: Document = initial ?? emptyDocument()
  hydrateIdCounter(start)
  let history: Document[] = [start]
  let index = 0
  const listeners = new Set<Listener>()
  const doc = (): Document => history[index]
  const notify = () => { for (const l of listeners) l(doc()) }

  const commit = (mutator: (draft: Document) => void) => {
    const next = structuredClone(doc())
    mutator(next)
    // Truncate any redo tail, append, trim to limit.
    history = history.slice(0, index + 1)
    history.push(next)
    if (history.length > HISTORY_LIMIT) {
      history = history.slice(history.length - HISTORY_LIMIT)
    }
    index = history.length - 1
    notify()
  }

  return {
    get: () => doc(),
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
    undo() {
      if (index === 0) return
      index--
      notify()
    },
    redo() {
      if (index >= history.length - 1) return
      index++
      notify()
    },
    canUndo: () => index > 0,
    canRedo: () => index < history.length - 1,
  }
}

export function __resetIdsForTests(): void {
  idCounter = 0
}
