import type { Document, GridPos, Node } from '../types/document'

/**
 * Convert the user's rough sketch into a canonical grid-aligned layout.
 *
 * What it does:
 *  - any node whose position is `freePos` gets a `gridPos` assigned based
 *    on the nearest grid cell, and `freePos` is cleared.
 *  - nodes that already have `gridPos` are left alone.
 *
 * What it does NOT do (user choices, preserved):
 *  - sizes, shapes, label positions, fill colors, labels, label text.
 *
 * Pure: returns a new Document. Idempotent: f(f(d)) == f(d).
 */
export function standardize(doc: Document): Document {
  const g = doc.canvas.gridSize
  const next: Document = structuredClone(doc)

  for (const n of next.nodes) {
    if (n.freePos) {
      const gridPos: GridPos = {
        row: Math.round(n.freePos.y / g),
        col: Math.round(n.freePos.x / g),
      }
      n.gridPos = gridPos
      delete (n as Partial<Node>).freePos
    }
  }

  return next
}
