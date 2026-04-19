export type NodeType =
  | 'corner'
  | 'edge-h'
  | 'edge-v'
  | 'site'
  | 'projector-up'
  | 'projector-down'
  | 'projector-left'
  | 'projector-right'
  | 'matrix-block'

export type LabelPos =
  | 'outside-top'
  | 'outside-right'
  | 'outside-bottom'
  | 'outside-left'
  | 'inside'

export type BondStyle = 'thin' | 'thick' | 'dashed' | 'green'

export interface GridPos {
  row: number
  col: number
}

export interface FreePos {
  x: number
  y: number
}

export interface Node {
  id: string
  type: NodeType
  label?: string
  labelPosition?: LabelPos
  color?: string
  groupId?: string
  gridPos?: GridPos
  freePos?: FreePos
}

export interface Bond {
  id: string
  src: string
  dst: string
  style?: BondStyle
  label?: string
  waypoints?: FreePos[]
}

export interface Group {
  id: string
  label?: string
  pos: FreePos
  children: string[]
  localGridSize?: number
}

export type Annotation =
  | { kind: 'text'; id: string; pos: FreePos; text: string }
  | { kind: 'arrow'; id: string; from: FreePos; to: FreePos }
  | { kind: 'equation'; id: string; pos: FreePos; latex: string }

export interface DocumentMeta {
  title?: string
  createdAt?: string
  updatedAt?: string
}

export interface Canvas {
  width: number
  height: number
  gridSize: number
}

export interface Document {
  version: '1.0'
  canvas: Canvas
  nodes: Node[]
  bonds: Bond[]
  groups: Group[]
  annotations: Annotation[]
  metadata?: DocumentMeta
}

/** Empty (but structurally valid) document, handy for tests and fresh state. */
export function emptyDocument(): Document {
  return {
    version: '1.0',
    canvas: { width: 600, height: 600, gridSize: 40 },
    nodes: [],
    bonds: [],
    groups: [],
    annotations: [],
  }
}
