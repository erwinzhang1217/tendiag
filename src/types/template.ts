import type { BondStyle, GridPos, NodeType, Shape, Size } from './document'

/**
 * A template's node is like a Node but with no position — positions come
 * from the template's canonicalLayout, applied per match.
 */
export interface TemplateNode {
  id: string
  type: NodeType
  /** Optional canonical shape to apply when the template is used. */
  shape?: Shape
  /** Optional canonical size to apply when the template is used. */
  size?: Size
  /** Optional canonical label placement. */
  label?: string
}

/** Template bond: same as runtime Bond but without an id or dstPos. */
export interface TemplateBond {
  src: string   // TemplateNode.id
  dst: string   // TemplateNode.id — template bonds are always closed
  style?: BondStyle
  label?: string
}

export interface Template {
  id: string
  name: string
  /** Where this template came from. */
  source: 'shipped' | 'user'
  /** Short human-readable description. */
  description?: string
  nodes: TemplateNode[]
  bonds: TemplateBond[]
  /** Canonical grid positions, keyed by TemplateNode.id. */
  canonicalLayout: Record<string, GridPos>
  createdAt: string
  updatedAt: string
}

/** A match maps each TemplateNode id to a Document Node id. */
export interface Match {
  templateId: string
  /** TemplateNode.id → Document Node.id */
  mapping: Record<string, string>
  /** How many template nodes were successfully matched (= Object.keys(mapping).length). */
  coverage: number
}
