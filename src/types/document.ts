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

export type Shape =
  | 'circle'
  | 'rect'
  | 'rounded-rect'
  | 'triangle-up'
  | 'triangle-down'
  | 'triangle-left'
  | 'triangle-right'

export interface GridPos {
  row: number
  col: number
}

export interface FreePos {
  x: number
  y: number
}

export interface Size {
  width: number
  height: number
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
  shape?: Shape
  size?: Size
}

/** Default shape for a tensor type when `node.shape` is unset. */
export function defaultShape(type: NodeType): Shape {
  switch (type) {
    case 'corner':          return 'circle'
    case 'edge-h':          return 'rect'
    case 'edge-v':          return 'rect'
    case 'site':            return 'circle'
    case 'projector-up':    return 'triangle-up'
    case 'projector-down':  return 'triangle-down'
    case 'projector-left':  return 'triangle-left'
    case 'projector-right': return 'triangle-right'
    case 'matrix-block':    return 'rounded-rect'
  }
}

/** Default size for a tensor type when `node.size` is unset. */
export function defaultSize(type: NodeType): Size {
  switch (type) {
    case 'corner':          return { width: 20, height: 20 }
    case 'edge-h':          return { width: 28, height: 16 }
    case 'edge-v':          return { width: 16, height: 28 }
    case 'site':            return { width: 20, height: 20 }
    case 'projector-up':
    case 'projector-down':  return { width: 24, height: 20 }
    case 'projector-left':
    case 'projector-right': return { width: 20, height: 24 }
    case 'matrix-block':    return { width: 36, height: 24 }
  }
}

export interface Bond {
  id: string
  /** Node id of the source endpoint. Always anchored to a node. */
  src: string
  /**
   * Node id of the destination endpoint. If absent, the bond is "open" —
   * the far end is placed at `dstPos` in empty canvas space, representing an
   * external / uncontracted tensor leg.
   */
  dst?: string
  /** Required when `dst` is absent. Ignored when `dst` is set. */
  dstPos?: FreePos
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
    canvas: { width: 600, height: 600, gridSize: 8 },
    nodes: [],
    bonds: [],
    groups: [],
    annotations: [],
  }
}
