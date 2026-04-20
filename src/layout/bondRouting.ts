import type { FreePos } from '../types/document'

/**
 * Route a straight two-point path between two anchor points.
 *
 * Bonds are always rendered as a direct line from the source port to the
 * destination port. L-shape / multi-segment routing is intentionally not
 * supported — the grid-aligned aesthetic is enforced by the port selection
 * (see `anchorPoint`) plus Standardize snapping nodes so that connected
 * tensors share a row or column.
 */
export function routeBond(src: FreePos, dst: FreePos): FreePos[] {
  return [src, dst]
}
