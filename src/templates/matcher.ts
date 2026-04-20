import type { Document } from '../types/document'
import type { Match, Template } from '../types/template'

/**
 * Undirected-graph labelled subgraph isomorphism: find every way the
 * template's node set embeds into the document's node set such that
 * every template bond is realised by some document bond (ignoring
 * bond direction), and node types match.
 *
 * VF2-lite: recursive backtracking with two pruning rules —
 *   (1) candidate document node must share the type of the template node
 *   (2) every already-mapped template neighbour must be adjacent in the doc
 */
export function findMatches(doc: Document, template: Template): Match[] {
  const { nodes: tNodes, bonds: tBonds, id: templateId } = template
  if (tNodes.length === 0) return []

  const tAdj = buildAdj(tNodes.map(n => n.id), tBonds.map(b => [b.src, b.dst]))
  const dAdj = buildAdj(doc.nodes.map(n => n.id), doc.bonds.map(b => [b.src, b.dst]))

  const tTypeOf = new Map(tNodes.map(n => [n.id, n.type]))
  const dTypeOf = new Map(doc.nodes.map(n => [n.id, n.type]))

  const results: Match[] = []
  const mapping: Record<string, string> = {}
  const usedDocIds = new Set<string>()

  function compatible(tId: string, docId: string): boolean {
    if (usedDocIds.has(docId)) return false
    if (tTypeOf.get(tId) !== dTypeOf.get(docId)) return false
    const tNeighbours = tAdj.get(tId) ?? new Set()
    for (const tNeighbour of tNeighbours) {
      const dNeighbour = mapping[tNeighbour]
      if (dNeighbour === undefined) continue
      const dNeighbours = dAdj.get(docId) ?? new Set()
      if (!dNeighbours.has(dNeighbour)) return false
    }
    return true
  }

  function recurse(idx: number): void {
    if (idx === tNodes.length) {
      results.push({
        templateId,
        mapping: { ...mapping },
        coverage: tNodes.length,
      })
      return
    }
    const tId = tNodes[idx].id
    for (const dNode of doc.nodes) {
      if (!compatible(tId, dNode.id)) continue
      mapping[tId] = dNode.id
      usedDocIds.add(dNode.id)
      recurse(idx + 1)
      delete mapping[tId]
      usedDocIds.delete(dNode.id)
    }
  }

  recurse(0)
  return results
}

function buildAdj(ids: string[], edges: [string, string][]): Map<string, Set<string>> {
  const adj = new Map<string, Set<string>>()
  for (const id of ids) adj.set(id, new Set())
  for (const [a, b] of edges) {
    adj.get(a)?.add(b)
    adj.get(b)?.add(a)
  }
  return adj
}
