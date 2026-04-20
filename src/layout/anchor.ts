import type { FreePos, Shape, Size } from '../types/document'

/**
 * Compute the port on a shape's bounding box facing the given target.
 *
 * Port layouts:
 *   - circle, rect: 4 cardinal ports (N / S / E / W) at the bounding-box
 *     midpoints.
 *   - triangle-*: 1 apex port + continuous base: the base port's position
 *     tracks the target's projection along the base axis, clamped to the
 *     base length. This guarantees vertical (or horizontal) bonds
 *     whenever the triangle's base extends far enough to reach the target.
 *     Standardize is responsible for rescaling the triangle so all connected
 *     targets land inside the base.
 */
export function anchorPoint(
  shape: Shape,
  size: Size,
  center: FreePos,
  target: FreePos,
): FreePos {
  const dx = target.x - center.x
  const dy = target.y - center.y
  if (dx === 0 && dy === 0) return { ...center }

  const hw = size.width / 2
  const hh = size.height / 2

  if (shape === 'circle' || shape === 'rect' || shape === 'rounded-rect') {
    if (Math.abs(dx) > Math.abs(dy)) {
      return { x: center.x + (dx > 0 ? hw : -hw), y: center.y }
    }
    return { x: center.x, y: center.y + (dy > 0 ? hh : -hh) }
  }

  return triangleAnchor(shape, size, center, target)
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}

function triangleAnchor(
  shape: 'triangle-up' | 'triangle-down' | 'triangle-left' | 'triangle-right',
  size: Size,
  center: FreePos,
  target: FreePos,
): FreePos {
  const hw = size.width / 2
  const hh = size.height / 2
  const dx = target.x - center.x
  const dy = target.y - center.y

  switch (shape) {
    case 'triangle-up': {
      if (dy < 0 && Math.abs(dy) >= Math.abs(dx)) {
        return { x: center.x, y: center.y - hh }
      }
      const portX = clamp(target.x, center.x - hw, center.x + hw)
      return { x: portX, y: center.y + hh }
    }
    case 'triangle-down': {
      if (dy > 0 && Math.abs(dy) >= Math.abs(dx)) {
        return { x: center.x, y: center.y + hh }
      }
      const portX = clamp(target.x, center.x - hw, center.x + hw)
      return { x: portX, y: center.y - hh }
    }
    case 'triangle-left': {
      if (dx < 0 && Math.abs(dx) >= Math.abs(dy)) {
        return { x: center.x - hw, y: center.y }
      }
      const portY = clamp(target.y, center.y - hh, center.y + hh)
      return { x: center.x + hw, y: portY }
    }
    case 'triangle-right': {
      if (dx > 0 && Math.abs(dx) >= Math.abs(dy)) {
        return { x: center.x + hw, y: center.y }
      }
      const portY = clamp(target.y, center.y - hh, center.y + hh)
      return { x: center.x - hw, y: portY }
    }
  }
}
