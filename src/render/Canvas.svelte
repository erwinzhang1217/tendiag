<script lang="ts">
  import type { Document, NodeType } from '../types/document'
  import type { Geometry } from '../layout/engine'
  import type { DocumentState } from '../document/state.svelte'
  import type { SelectionState } from '../selection.svelte'

  interface Props {
    doc: Document
    geometry: Geometry
    state: DocumentState
    selection: SelectionState
  }

  let { doc, geometry, state, selection }: Props = $props()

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

  let svgEl: SVGSVGElement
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
    const id = state.addNode({ type, gridPos: { row, col } })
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
    state.updateNode(nodeDrag.nodeId, { gridPos: { row, col }, freePos: undefined })
    nodeDrag = null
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
      <path
        d={pathD(pts)}
        fill="none"
        stroke={s.stroke}
        stroke-width={s.width}
        stroke-dasharray={s.dash} />
    {/if}
  {/each}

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
        onpointerdown={(e) => onNodePointerDown(e, node.id)}
        onpointermove={onNodePointerMove}
        onpointerup={onNodePointerUp}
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
