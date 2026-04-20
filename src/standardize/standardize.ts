import type { Bond, Document, FreePos, GridPos, Node, Shape } from '../types/document'
import { defaultShape, defaultSize } from '../types/document'

/**
 * Convert the user's rough sketch into a canonical grid-aligned layout.
 *
 * What it does:
 *  - any node whose position is `freePos` gets a `gridPos` assigned based
 *    on the nearest grid cell, and `freePos` is cleared.
 *  - if two nodes round to the same cell, the one later in the array is
 *    bumped to the nearest free neighboring cell (spiral search).
 *  - nodes that already have `gridPos` are left alone (and reserve their
 *    cell before freePos nodes are placed).
 *  - open-bond `dstPos` values are snapped to grid cell centers.
 *  - triangle nodes with base bonds have their base dimension (width for
 *    triangle-up/down, height for triangle-left/right) rescaled so that
 *    the 8 base ports align with connected bond targets.
 *
 * What it does NOT do (user choices, preserved):
 *  - shape, label positions, fill colors, labels, label text.
 *  - non-triangle sizes.
 *
 * Pure: returns a new Document. Idempotent: f(f(d)) == f(d).
 */
export function standardize(doc: Document): Document {
  const g = doc.canvas.gridSize
  const next: Document = structuredClone(doc)

  const cellKey = (p: GridPos): string => `${p.row},${p.col}`
  const occupied = new Set<string>()

  // Reserve cells of already-gridded nodes first.
  for (const n of next.nodes) {
    if (n.gridPos) occupied.add(cellKey(n.gridPos))
  }

  for (const n of next.nodes) {
    if (!n.freePos) continue
    // + 0 normalizes -0 to 0; Math.round(small negative / g) returns -0.
    const target: GridPos = {
      row: Math.round(n.freePos.y / g) + 0,
      col: Math.round(n.freePos.x / g) + 0,
    }
    const free = nearestFreeCell(target, occupied)
    occupied.add(cellKey(free))
    n.gridPos = free
    delete (n as Partial<Node>).freePos
  }

  for (const b of next.bonds) {
    if (b.dstPos && b.dst === undefined) {
      // + 0 normalizes -0 to 0 so deep-equals on coordinates work consistently.
      b.dstPos = {
        x: Math.round(b.dstPos.x / g) * g + 0,
        y: Math.round(b.dstPos.y / g) * g + 0,
      }
    }
  }

  rescaleTriangles(next)

  return next
}

const TRIANGLE_SHAPES: ReadonlySet<Shape> = new Set([
  'triangle-up', 'triangle-down', 'triangle-left', 'triangle-right',
])

/** Minimum triangle dimension to avoid degenerate zero-size shapes. */
const MIN_TRIANGLE_DIM = 10

/**
 * Rescale triangle base dimensions so their 8 base ports line up with
 * connected bond targets. Runs in-place on the provided document.
 */
function rescaleTriangles(doc: Document): void {
  const g = doc.canvas.gridSize

  const centerOf = (n: Node): FreePos | undefined => {
    if (n.gridPos) return { x: n.gridPos.col * g, y: n.gridPos.row * g }
    if (n.freePos) return { ...n.freePos }
    return undefined
  }

  const nodeById = new Map<string, Node>()
  for (const n of doc.nodes) nodeById.set(n.id, n)

  const bondTargetFrom = (b: Bond, selfId: string): FreePos | undefined => {
    if (b.src === selfId) {
      if (b.dst !== undefined) {
        const dstNode = nodeById.get(b.dst)
        return dstNode ? centerOf(dstNode) : undefined
      }
      return b.dstPos ? { ...b.dstPos } : undefined
    }
    if (b.dst === selfId) {
      const srcNode = nodeById.get(b.src)
      return srcNode ? centerOf(srcNode) : undefined
    }
    return undefined
  }

  for (const node of doc.nodes) {
    const shape: Shape = node.shape ?? defaultShape(node.type)
    if (!TRIANGLE_SHAPES.has(shape)) continue

    const center = centerOf(node)
    if (!center) continue

    const currentSize = node.size ?? defaultSize(node.type)
    const horizontal = shape === 'triangle-up' || shape === 'triangle-down'

    // Collect base bond deltas along the base axis.
    const deltas: number[] = []
    for (const b of doc.bonds) {
      if (b.src !== node.id && b.dst !== node.id) continue
      const target = bondTargetFrom(b, node.id)
      if (!target) continue
      const dx = target.x - center.x
      const dy = target.y - center.y

      // Skip apex-side bonds.
      let onApex = false
      switch (shape) {
        case 'triangle-up':    onApex = dy < 0 && Math.abs(dy) >= Math.abs(dx); break
        case 'triangle-down':  onApex = dy > 0 && Math.abs(dy) >= Math.abs(dx); break
        case 'triangle-left':  onApex = dx < 0 && Math.abs(dx) >= Math.abs(dy); break
        case 'triangle-right': onApex = dx > 0 && Math.abs(dx) >= Math.abs(dy); break
      }
      if (onApex) continue

      deltas.push(horizontal ? dx : dy)
    }

    if (deltas.length === 0) continue

    // Shift the triangle center to the midpoint of its base bond range so
    // that the outermost ports end up equidistant from the two base corners.
    // The shift is snapped to the grid to keep the triangle grid-aligned.
    const minD = Math.min(...deltas)
    const maxD = Math.max(...deltas)
    const idealShift = (minD + maxD) / 2
    const snappedShift = Math.round(idealShift / g) * g

    if (snappedShift !== 0 && node.gridPos) {
      const shiftCells = Math.round(snappedShift / g)
      if (horizontal) node.gridPos = { row: node.gridPos.row, col: node.gridPos.col + shiftCells }
      else            node.gridPos = { row: node.gridPos.row + shiftCells, col: node.gridPos.col }
    }

    // Recompute max |delta| relative to the new (post-shift) center and add
    // a uniform margin on each side so base ports never touch the corners.
    const newDeltas = deltas.map(d => d - snappedShift)
    const newMaxAbs = newDeltas.reduce((m, d) => Math.max(m, Math.abs(d)), 0)
    const MARGIN = g / 2
    const newBase = Math.max(MIN_TRIANGLE_DIM, 2 * (newMaxAbs + MARGIN))

    if (horizontal) {
      node.size = { width: newBase, height: currentSize.height }
    } else {
      node.size = { width: currentSize.width, height: newBase }
    }
  }
}

/**
 * Spiral search for the nearest unoccupied cell starting at `target`.
 * Searches at increasing Chebyshev radius; within each radius, the loop
 * visits the top/bottom edges (column-major) then the left/right edges.
 * Deterministic but order-sensitive — only rely on it returning *some* free
 * cell, not a specific one.
 */
function nearestFreeCell(target: GridPos, occupied: Set<string>): GridPos {
  const key = (r: number, c: number) => `${r},${c}`
  if (!occupied.has(key(target.row, target.col))) return target
  for (let r = 1; r < 100; r++) {
    for (let dc = -r; dc <= r; dc++) {
      for (const dr of [-r, r]) {
        const row = target.row + dr
        const col = target.col + dc
        if (!occupied.has(key(row, col))) return { row, col }
      }
    }
    for (let dr = -r + 1; dr < r; dr++) {
      for (const dc of [-r, r]) {
        const row = target.row + dr
        const col = target.col + dc
        if (!occupied.has(key(row, col))) return { row, col }
      }
    }
  }
  return target
}
