import type { Document, FreePos, Node } from '../types/document'
import { routeBond } from './bondRouting'

export interface Geometry {
  /** Node id → canvas pixel center. Nodes without a position are absent. */
  nodes: Record<string, FreePos>
  /** Bond id → ordered waypoints (incl. endpoints). Missing if endpoints unpositioned. */
  bonds: Record<string, FreePos[]>
}

function nodePos(n: Node, gridSize: number): FreePos | undefined {
  if (n.gridPos) return { x: n.gridPos.col * gridSize, y: n.gridPos.row * gridSize }
  if (n.freePos) return { ...n.freePos }
  return undefined
}

export function layout(doc: Document): Geometry {
  const g: Geometry = { nodes: {}, bonds: {} }
  const gridSize = doc.canvas.gridSize

  for (const n of doc.nodes) {
    const p = nodePos(n, gridSize)
    if (p) g.nodes[n.id] = p
  }

  for (const b of doc.bonds) {
    const src = g.nodes[b.src]
    const dst = g.nodes[b.dst]
    if (!src || !dst) continue
    g.bonds[b.id] = routeBond(src, dst)
  }

  return g
}
