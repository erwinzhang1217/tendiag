<script lang="ts">
  import type { Document, NodeType } from '../types/document'
  import type { Geometry } from '../layout/engine'
  import type { DocumentState } from '../document/state.svelte'
  import type { SelectionState } from '../selection.svelte'

  interface Props {
    doc: Document
    geometry: Geometry
    docState: DocumentState
    selection: SelectionState
  }

  let { doc, geometry, docState, selection }: Props = $props()

  const NODE_RADIUS = 10
  const LABEL_OFFSET = 14

  function labelPos(nodeX: number, nodeY: number, position?: string) {
    switch (position) {
      case 'outside-top':    return { x: nodeX, y: nodeY - LABEL_OFFSET, anchor: 'middle' }
      case 'outside-bottom': return { x: nodeX, y: nodeY + LABEL_OFFSET + 8, anchor: 'middle' }
      case 'outside-left':   return { x: nodeX - LABEL_OFFSET, y: nodeY + 4, anchor: 'end' }
      case 'outside-right':  return { x: nodeX + LABEL_OFFSET, y: nodeY + 4, anchor: 'start' }
      case 'inside':         return { x: nodeX, y: nodeY + 4, anchor: 'middle' }
      default:               return { x: nodeX + LABEL_OFFSET, y: nodeY + 4, anchor: 'start' }
    }
  }

  function bondStroke(style?: string): { stroke: string; width: number; dash: string } {
    switch (style) {
      case 'thick':  return { stroke: '#222',    width: 1.6, dash: '' }
      case 'dashed': return { stroke: '#222',    width: 1.0, dash: '4 3' }
      case 'green':  return { stroke: '#2a8a3a', width: 1.0, dash: '' }
      default:       return { stroke: '#222',    width: 1.0, dash: '' }
    }
  }

  function pathD(pts: { x: number; y: number }[]): string {
    if (pts.length === 0) return ''
    return 'M ' + pts.map(p => `${p.x} ${p.y}`).join(' L ')
  }

  let viewBox = $derived(
    `-40 -40 ${doc.canvas.width + 80} ${doc.canvas.height + 80}`
  )

  let svgEl: SVGSVGElement = undefined!
  const GRID_SIZE = () => doc.canvas.gridSize

  /** Convert a pointer client coord to canvas coords (inverse of viewBox scaling). */
  function clientToCanvas(clientX: number, clientY: number): { x: number; y: number } {
    const pt = svgEl.createSVGPoint()
    pt.x = clientX
    pt.y = clientY
    const ctm = svgEl.getScreenCTM()
    if (!ctm) return { x: 0, y: 0 }
    const local = pt.matrixTransform(ctm.inverse())
    return { x: local.x, y: local.y }
  }

  function nearestGridCell(x: number, y: number): { row: number; col: number } {
    const g = GRID_SIZE()
    return { row: Math.round(y / g), col: Math.round(x / g) }
  }

  function onDragOver(e: DragEvent) {
    // Allow drop if the dataTransfer carries our mime.
    if (e.dataTransfer?.types.includes('application/x-tendiag-nodetype')) {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
    }
  }

  function onDrop(e: DragEvent) {
    const type = e.dataTransfer?.getData('application/x-tendiag-nodetype') as NodeType | ''
    if (!type) return
    e.preventDefault()
    const { x, y } = clientToCanvas(e.clientX, e.clientY)
    const { row, col } = nearestGridCell(x, y)
    const id = docState.addNode({ type, gridPos: { row, col } })
    selection.select({ kind: 'node', id })
  }

  // Drag-node state — pixel offset so the node follows the cursor precisely.
  type NodeDrag = {
    nodeId: string
    offsetX: number
    offsetY: number
    live: { x: number; y: number }  // pixel, updated on pointermove
  }
  let nodeDrag = $state<NodeDrag | null>(null)

  function onNodePointerDown(e: PointerEvent, nodeId: string) {
    e.stopPropagation()
    const pos = geometry.nodes[nodeId]
    if (!pos) return
    ;(e.target as Element).setPointerCapture(e.pointerId)
    const { x, y } = clientToCanvas(e.clientX, e.clientY)
    nodeDrag = {
      nodeId,
      offsetX: x - pos.x,
      offsetY: y - pos.y,
      live: { x: pos.x, y: pos.y },
    }
    selection.select({ kind: 'node', id: nodeId })
  }

  function onNodePointerMove(e: PointerEvent) {
    if (!nodeDrag) return
    const { x, y } = clientToCanvas(e.clientX, e.clientY)
    nodeDrag = { ...nodeDrag, live: { x: x - nodeDrag.offsetX, y: y - nodeDrag.offsetY } }
  }

  function onNodePointerUp(e: PointerEvent) {
    if (!nodeDrag) return
    ;(e.target as Element).releasePointerCapture?.(e.pointerId)
    const { row, col } = nearestGridCell(nodeDrag.live.x, nodeDrag.live.y)
    docState.updateNode(nodeDrag.nodeId, { gridPos: { row, col }, freePos: undefined })
    nodeDrag = null
  }

  /**
   * Unified pointer handlers on the circle. Because setPointerCapture is
   * called on the circle, subsequent pointermove/pointerup events fire there
   * (not on the SVG root), so we must dispatch both cases from the circle.
   */
  function onCirclePointerMove(e: PointerEvent) {
    if (bondDraw) onCanvasPointerMove(e)
    else if (nodeDrag) onNodePointerMove(e)
  }
  function onCirclePointerUp(e: PointerEvent) {
    if (bondDraw) { onCanvasPointerUp(e); return }
    if (nodeDrag) onNodePointerUp(e)
  }

  // Bond-draw state — live endpoint tracks pointer until release.
  type BondDraw = {
    srcId: string
    srcPos: { x: number; y: number }
    live: { x: number; y: number }
  }
  let bondDraw = $state<BondDraw | null>(null)

  function onNodeShiftPointerDown(e: PointerEvent, nodeId: string) {
    if (!e.shiftKey) return false
    e.stopPropagation()
    const pos = geometry.nodes[nodeId]
    if (!pos) return false
    ;(e.target as Element).setPointerCapture(e.pointerId)
    bondDraw = { srcId: nodeId, srcPos: pos, live: pos }
    return true
  }

  function onCanvasPointerMove(e: PointerEvent) {
    if (!bondDraw) return
    const { x, y } = clientToCanvas(e.clientX, e.clientY)
    bondDraw = { ...bondDraw, live: { x, y } }
  }

  function onCanvasPointerUp(e: PointerEvent) {
    if (!bondDraw) return
    // Find whether we released over a node.
    const target = document.elementFromPoint(e.clientX, e.clientY)
    const testid = target?.getAttribute?.('data-testid') ?? ''
    const m = /^node-(.+)$/.exec(testid)
    const dstId = m?.[1]
    if (dstId && dstId !== bondDraw.srcId) {
      docState.addBond({ src: bondDraw.srcId, dst: dstId })
    }
    bondDraw = null
  }
</script>

<svg
  bind:this={svgEl}
  class="canvas"
  {viewBox}
  preserveAspectRatio="xMidYMid meet"
  ondragover={onDragOver}
  ondrop={onDrop}
  onclick={() => selection.clear()}
  onpointermove={onCanvasPointerMove}
  onpointerup={onCanvasPointerUp}
>
  <!-- light grid -->
  {#each Array(Math.ceil(doc.canvas.width / doc.canvas.gridSize) + 1) as _, i}
    <line
      x1={i * doc.canvas.gridSize} y1="0"
      x2={i * doc.canvas.gridSize} y2={doc.canvas.height}
      stroke="#eee" stroke-width="0.5" />
  {/each}
  {#each Array(Math.ceil(doc.canvas.height / doc.canvas.gridSize) + 1) as _, i}
    <line
      x1="0" y1={i * doc.canvas.gridSize}
      x2={doc.canvas.width} y2={i * doc.canvas.gridSize}
      stroke="#eee" stroke-width="0.5" />
  {/each}

  <!-- bonds -->
  {#each doc.bonds as bond (bond.id)}
    {@const pts = geometry.bonds[bond.id]}
    {#if pts}
      {@const s = bondStroke(bond.style)}
      {@const bondSelected = selection.isSelected('bond', bond.id)}
      <path
        data-testid={'bond-' + bond.id}
        d={pathD(pts)}
        fill="none"
        stroke={bondSelected ? '#2a6fb6' : s.stroke}
        stroke-width={bondSelected ? s.width + 0.8 : s.width}
        stroke-dasharray={s.dash}
        style="cursor: pointer"
        onclick={(e) => { e.stopPropagation(); selection.select({ kind: 'bond', id: bond.id }) }}
      />
    {/if}
  {/each}

  {#if bondDraw}
    <line
      x1={bondDraw.srcPos.x} y1={bondDraw.srcPos.y}
      x2={bondDraw.live.x}  y2={bondDraw.live.y}
      stroke="#2a6fb6" stroke-width="1.2"
      stroke-dasharray="4 3"
      pointer-events="none" />
  {/if}

  <!-- nodes -->
  {#each doc.nodes as node (node.id)}
    {@const pos = geometry.nodes[node.id]}
    {#if pos}
      {@const selected = selection.isSelected('node', node.id)}
      <circle
        data-testid={'node-' + node.id}
        class:selected
        cx={nodeDrag?.nodeId === node.id ? nodeDrag.live.x : pos.x}
        cy={nodeDrag?.nodeId === node.id ? nodeDrag.live.y : pos.y}
        r={NODE_RADIUS}
        fill={node.color ?? 'white'}
        stroke={selected ? '#2a6fb6' : 'black'}
        stroke-width={selected ? 2 : 1.2}
        onclick={(e) => { e.stopPropagation(); selection.select({ kind: 'node', id: node.id }) }}
        onpointerdown={(e) => {
          if (onNodeShiftPointerDown(e, node.id)) return
          onNodePointerDown(e, node.id)
        }}
        onpointermove={onCirclePointerMove}
        onpointerup={onCirclePointerUp}
        style="cursor: grab"
      />
      {#if node.label}
        {@const lp = labelPos(pos.x, pos.y, node.labelPosition)}
        <text
          x={lp.x} y={lp.y}
          font-family="serif"
          font-style="italic"
          font-size="14"
          text-anchor={lp.anchor}
          paint-order="stroke"
          stroke="white"
          stroke-width="3"
          stroke-linejoin="round"
          fill="#222">
          {node.label}
        </text>
      {/if}
    {/if}
  {/each}
</svg>

<style>
  .canvas {
    width: 100%;
    height: 100%;
    display: block;
    background: white;
  }
</style>
