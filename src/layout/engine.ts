import type { Document, FreePos, Node, Shape, Size } from '../types/document'
import { defaultShape, defaultSize } from '../types/document'
import { routeBond } from './bondRouting'
import { anchorPoint } from './anchor'

export interface Geometry {
  /** Node id → canvas pixel center. Nodes without a position are absent. */
  nodes: Record<string, FreePos>
  /** Node id → resolved shape for rendering. */
  shapes: Record<string, Shape>
  /** Node id → resolved size for rendering. */
  sizes: Record<string, Size>
  /** Bond id → ordered waypoints (incl. endpoints). Missing if endpoints unpositioned. */
  bonds: Record<string, FreePos[]>
}

function nodePos(n: Node, gridSize: number): FreePos | undefined {
  if (n.gridPos) return { x: n.gridPos.col * gridSize, y: n.gridPos.row * gridSize }
  if (n.freePos) return { ...n.freePos }
  return undefined
}

export function layout(doc: Document): Geometry {
  const g: Geometry = { nodes: {}, shapes: {}, sizes: {}, bonds: {} }
  const gridSize = doc.canvas.gridSize

  for (const n of doc.nodes) {
    const p = nodePos(n, gridSize)
    if (p) {
      g.nodes[n.id] = p
      g.shapes[n.id] = n.shape ?? defaultShape(n.type)
      g.sizes[n.id] = n.size ?? defaultSize(n.type)
    }
  }

  // Index nodes by id so we can query their original grid state.
  const nodeById = new Map<string, Node>()
  for (const n of doc.nodes) nodeById.set(n.id, n)

  const isGridAligned = (p: FreePos | undefined): boolean =>
    !!p &&
    Math.abs(p.x - Math.round(p.x / gridSize) * gridSize) < 1e-6 &&
    Math.abs(p.y - Math.round(p.y / gridSize) * gridSize) < 1e-6

  for (const b of doc.bonds) {
    const srcCenter = g.nodes[b.src]
    if (!srcCenter) continue
    const srcNode = nodeById.get(b.src)
    const srcGrid = !!srcNode?.gridPos

    let dstCenter: FreePos | undefined
    let dstAnchor: FreePos
    let dstGrid = false
    if (b.dst !== undefined) {
      dstCenter = g.nodes[b.dst]
      if (!dstCenter) continue
      const dstNode = nodeById.get(b.dst)
      dstGrid = !!dstNode?.gridPos
      dstAnchor = anchorPoint(g.shapes[b.dst], g.sizes[b.dst], dstCenter, srcCenter)
    } else if (b.dstPos) {
      // Open-ended bond: far end is a bare point in canvas space.
      dstCenter = b.dstPos
      dstAnchor = b.dstPos
      dstGrid = isGridAligned(b.dstPos)
    } else {
      continue
    }

    const srcAnchor = anchorPoint(g.shapes[b.src], g.sizes[b.src], srcCenter, dstCenter)
    const preferAxisAligned = srcGrid && dstGrid
    g.bonds[b.id] = routeBond(srcAnchor, dstAnchor, preferAxisAligned)
  }

  return g
}
