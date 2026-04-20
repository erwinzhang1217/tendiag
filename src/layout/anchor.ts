import type { FreePos, Shape, Size } from '../types/document'

/**
 * Compute the port on a shape's bounding box facing the given target.
 *
 * Port layouts:
 *   - circle, rect: 4 cardinal ports (N / S / E / W)
 *   - triangle-*: 9 ports (1 apex + 8 evenly-spaced along the opposite base)
 *
 * The selected port is the one facing the target. For triangles, a bond
 * in the apex direction uses the apex port; otherwise the base-port index
 * 0..7 closest to the target's projection along the base axis is chosen.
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

  if (shape === 'circle' || shape === 'rect') {
    if (Math.abs(dx) > Math.abs(dy)) {
      return { x: center.x + (dx > 0 ? hw : -hw), y: center.y }
    }
    return { x: center.x, y: center.y + (dy > 0 ? hh : -hh) }
  }

  return triangleAnchor(shape, size, center, target)
}

/**
 * Port-index-to-offset mapping: 8 base ports at midpoints of 8 equal segments
 * along the base. Ports are strictly interior — none lie at the base corners.
 * Offset from center = baseLength * ((k+0.5)/8 - 1/2) = baseLength * (2k - 7) / 16.
 */
export function trianglePortOffset(k: number, baseLength: number): number {
  return baseLength * (2 * k - 7) / 16
}

/** Pick base port index 0..7 for target offset `delta` along the base axis. */
export function pickTrianglePortIndex(delta: number, halfBaseLength: number): number {
  if (halfBaseLength <= 0) return 3
  // offset = halfBase * (2k-7)/8  →  k = (delta/halfBase * 8 + 7) / 2
  const approx = (delta / halfBaseLength * 8 + 7) / 2
  return Math.max(0, Math.min(7, Math.round(approx)))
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
      const k = pickTrianglePortIndex(dx, hw)
      return { x: center.x + trianglePortOffset(k, size.width), y: center.y + hh }
    }
    case 'triangle-down': {
      if (dy > 0 && Math.abs(dy) >= Math.abs(dx)) {
        return { x: center.x, y: center.y + hh }
      }
      const k = pickTrianglePortIndex(dx, hw)
      return { x: center.x + trianglePortOffset(k, size.width), y: center.y - hh }
    }
    case 'triangle-left': {
      if (dx < 0 && Math.abs(dx) >= Math.abs(dy)) {
        return { x: center.x - hw, y: center.y }
      }
      const k = pickTrianglePortIndex(dy, hh)
      return { x: center.x + hw, y: center.y + trianglePortOffset(k, size.height) }
    }
    case 'triangle-right': {
      if (dx > 0 && Math.abs(dx) >= Math.abs(dy)) {
        return { x: center.x + hw, y: center.y }
      }
      const k = pickTrianglePortIndex(dy, hh)
      return { x: center.x - hw, y: center.y + trianglePortOffset(k, size.height) }
    }
  }
}
