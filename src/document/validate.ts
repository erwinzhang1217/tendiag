import type { Document, NodeType } from '../types/document'

const NODE_TYPES: readonly NodeType[] = [
  'corner', 'edge-h', 'edge-v', 'site',
  'projector-up', 'projector-down', 'projector-left', 'projector-right',
  'matrix-block',
]

export interface ValidationResult {
  ok: boolean
  errors: string[]
}

export function validateDocument(value: unknown): ValidationResult {
  const errors: string[] = []
  if (typeof value !== 'object' || value === null) {
    return { ok: false, errors: ['document must be an object'] }
  }
  const d = value as Partial<Document>

  if (d.version !== '1.0') {
    errors.push(`version must be "1.0" (got ${JSON.stringify(d.version)})`)
  }
  if (!d.canvas || typeof d.canvas.gridSize !== 'number') {
    errors.push('canvas.gridSize must be a number')
  }

  const nodes = d.nodes ?? []
  const ids = new Set<string>()
  for (const n of nodes) {
    if (ids.has(n.id)) errors.push(`duplicate node id: ${n.id}`)
    ids.add(n.id)
    if (!NODE_TYPES.includes(n.type)) {
      errors.push(`node ${n.id} has invalid type: ${n.type}`)
    }
  }

  const bonds = d.bonds ?? []
  for (const b of bonds) {
    if (!ids.has(b.src)) errors.push(`bond ${b.id} references missing src ${b.src}`)
    if (b.dst !== undefined) {
      if (!ids.has(b.dst)) errors.push(`bond ${b.id} references missing dst ${b.dst}`)
    } else if (!b.dstPos) {
      errors.push(`bond ${b.id} has neither dst nor dstPos (open bonds need a dstPos)`)
    }
  }

  return { ok: errors.length === 0, errors }
}
