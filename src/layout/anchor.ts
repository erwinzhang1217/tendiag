import type { FreePos, Shape, Size } from '../types/document'

/**
 * Compute the port on a shape's bounding box facing the given target.
 *
 * Each shape exposes four fixed cardinal ports — N, S, E, W — at the
 * midpoints of its bounding-box sides. The chosen port is the one whose
 * cardinal direction is most aligned with the ray from `center` to `target`:
 *
 *   - |dx| > |dy|  →  E (if dx > 0) or W (if dx < 0)
 *   - else         →  S (if dy > 0) or N (if dy < 0)
 *
 * All shapes share the same four ports relative to the bounding box, so
 * circles, rects, and triangles all snap to the same cardinal positions.
 * For triangles this means the apex is always one of the four ports.
 */
export function anchorPoint(
  _shape: Shape,
  size: Size,
  center: FreePos,
  target: FreePos,
): FreePos {
  const dx = target.x - center.x
  const dy = target.y - center.y
  if (dx === 0 && dy === 0) return { ...center }

  const hw = size.width / 2
  const hh = size.height / 2

  if (Math.abs(dx) > Math.abs(dy)) {
    return { x: center.x + (dx > 0 ? hw : -hw), y: center.y }
  }
  return { x: center.x, y: center.y + (dy > 0 ? hh : -hh) }
}
