import type { FreePos } from '../types/document'

/**
 * Route a path between two canvas points.
 *
 * When `preferAxisAligned` is false (default, sketch mode), return a straight
 * two-point path between the endpoints.
 *
 * When `preferAxisAligned` is true (grid-aligned mode, used post-Standardize),
 * return a straight path if endpoints share a row or column, else an L-bend
 * (horizontal-first).
 */
export function routeBond(
  src: FreePos,
  dst: FreePos,
  preferAxisAligned: boolean = false,
): FreePos[] {
  if (!preferAxisAligned) return [src, dst]
  if (src.x === dst.x || src.y === dst.y) return [src, dst]
  return [src, { x: dst.x, y: src.y }, dst]
}
