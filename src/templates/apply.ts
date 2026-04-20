import type { Document, Node } from '../types/document'
import type { Match, Template } from '../types/template'

/**
 * Return a new Document with the template's canonical layout applied to the
 * document nodes named in the match. User-set properties that the template
 * doesn't override (labels, colors, label positions) are preserved.
 */
export function applyTemplate(doc: Document, template: Template, match: Match): Document {
  const next: Document = structuredClone(doc)
  const inverse = new Map<string, string>()
  for (const [tId, dId] of Object.entries(match.mapping)) inverse.set(dId, tId)

  for (const n of next.nodes) {
    const tId = inverse.get(n.id)
    if (!tId) continue
    const tNode = template.nodes.find(x => x.id === tId)
    if (!tNode) continue
    const pos = template.canonicalLayout[tId]
    if (pos) {
      n.gridPos = { row: pos.row, col: pos.col }
      delete (n as Partial<Node>).freePos
    }
    if (tNode.shape) n.shape = tNode.shape
    if (tNode.size)  n.size = { width: tNode.size.width, height: tNode.size.height }
  }

  return next
}
