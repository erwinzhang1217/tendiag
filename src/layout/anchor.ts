import type { FreePos, Shape, Size } from '../types/document'

/**
 * Compute the point on a shape's boundary along the ray from `center`
 * toward `target`. Used so bonds terminate at the shape edge, not at
 * the node center.
 *
 * Shapes:
 *   - circle: treated as an ellipse with semi-axes (w/2, h/2)
 *   - rect:   axis-aligned rectangle
 *   - triangle-*: approximated by its bounding rectangle (good enough
 *     for sketch mode; exact triangle clipping is deferred)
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

  const a = size.width / 2
  const b = size.height / 2

  if (shape === 'circle') {
    // Ray-ellipse intersection: t such that ((t·dx)/a)² + ((t·dy)/b)² = 1.
    const t = 1 / Math.sqrt((dx / a) ** 2 + (dy / b) ** 2)
    return { x: center.x + t * dx, y: center.y + t * dy }
  }

  // Rect or triangle (approximated as bounding box): clip ray at |x|=a or |y|=b.
  const tx = dx === 0 ? Infinity : a / Math.abs(dx)
  const ty = dy === 0 ? Infinity : b / Math.abs(dy)
  const t = Math.min(tx, ty)
  return { x: center.x + t * dx, y: center.y + t * dy }
}
