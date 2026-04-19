import type { FreePos } from '../types/document'

/**
 * Route a straight two-point path between two canvas points.
 *
 * In sketch mode (free-positioned nodes) this is what users expect.
 * Axis-aligned / L-shape routing is deferred to Plan 3's Standardize
 * pipeline, which runs after nodes have snapped to a grid.
 */
export function routeBond(src: FreePos, dst: FreePos): FreePos[] {
  return [src, dst]
}
