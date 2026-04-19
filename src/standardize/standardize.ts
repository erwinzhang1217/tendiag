import type { Document, GridPos, Node } from '../types/document'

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
 *
 * What it does NOT do (user choices, preserved):
 *  - sizes, shapes, label positions, fill colors, labels, label text.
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

  return next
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
