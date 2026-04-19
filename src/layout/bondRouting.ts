import type { FreePos } from '../types/document'

/**
 * Route an axis-aligned path between two canvas points.
 * - Same row or column: straight [src, dst].
 * - Otherwise: single L-bend, horizontal-first ([src, bend, dst]).
 */
export function routeBond(src: FreePos, dst: FreePos): FreePos[] {
  if (src.x === dst.x || src.y === dst.y) return [src, dst]
  const bend: FreePos = { x: dst.x, y: src.y }
  return [src, bend, dst]
}
