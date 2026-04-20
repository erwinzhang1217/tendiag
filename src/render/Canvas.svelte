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
    /** The parent binds this to reach the rendered SVG for exports. */
    svgRef?: SVGSVGElement
  }

  let { doc, geometry, docState, selection, svgRef = $bindable() }: Props = $props()

  const LABEL_PAD = 4

  /**
   * Position a node's label relative to its bounding box, with a small pad so
   * it sits clear of the shape's stroke. Size is the node's {width, height};
   * when unavailable we fall back to a 20×20 default.
   */
  function labelPos(
    nodeX: number, nodeY: number,
    position: string | undefined,
    size: { width: number; height: number },
  ) {
    const hw = size.width / 2
    const hh = size.height / 2
    switch (position) {
      case 'outside-top':    return { x: nodeX, y: nodeY - hh - LABEL_PAD, anchor: 'middle' }
      case 'outside-bottom': return { x: nodeX, y: nodeY + hh + LABEL_PAD + 10, anchor: 'middle' }
      case 'outside-left':   return { x: nodeX - hw - LABEL_PAD, y: nodeY + 4, anchor: 'end' }
      case 'outside-right':  return { x: nodeX + hw + LABEL_PAD, y: nodeY + 4, anchor: 'start' }
      case 'inside':         return { x: nodeX, y: nodeY + 4, anchor: 'middle' }
      default:               return { x: nodeX + hw + LABEL_PAD, y: nodeY + 4, anchor: 'start' }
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

  let svgEl: SVGSVGElement = $state(undefined!)
  $effect(() => { svgRef = svgEl })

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
    // Drop at the exact cursor position. Standardize will snap to grid later.
    const id = docState.addNode({ type, freePos: { x, y } })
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
    // Commit the exact pixel position; standardize is responsible for snapping.
    docState.updateNode(nodeDrag.nodeId, {
      freePos: { x: nodeDrag.live.x, y: nodeDrag.live.y },
      gridPos: undefined,
    })
    nodeDrag = null
  }

  // Resize-handle state. Only one node is resizable at a time (the selected one).
  type ResizeState = {
    nodeId: string
    centerX: number
    centerY: number
    liveW: number
    liveH: number
  }
  let resizeState = $state<ResizeState | null>(null)
  const MIN_SHAPE_SIZE = 10

  function onHandlePointerDown(e: PointerEvent, nodeId: string) {
    e.stopPropagation()
    const pos = geometry.nodes[nodeId]
    const size = geometry.sizes[nodeId]
    if (!pos || !size) return
    ;(e.target as Element).setPointerCapture(e.pointerId)
    resizeState = {
      nodeId,
      centerX: pos.x,
      centerY: pos.y,
      liveW: size.width,
      liveH: size.height,
    }
  }

  function onHandlePointerMove(e: PointerEvent) {
    if (!resizeState) return
    const { x, y } = clientToCanvas(e.clientX, e.clientY)
    const w = Math.max(MIN_SHAPE_SIZE, 2 * Math.abs(x - resizeState.centerX))
    const h = Math.max(MIN_SHAPE_SIZE, 2 * Math.abs(y - resizeState.centerY))
    resizeState = { ...resizeState, liveW: w, liveH: h }
  }

  function onHandlePointerUp(e: PointerEvent) {
    if (!resizeState) return
    ;(e.target as Element).releasePointerCapture?.(e.pointerId)
    docState.updateNode(resizeState.nodeId, {
      size: { width: resizeState.liveW, height: resizeState.liveH },
    })
    resizeState = null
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
    // Find whether we released over a node. elementFromPoint returns the
    // innermost SVG shape; walk up to find the node <g> via its data-testid.
    const hit = document.elementFromPoint(e.clientX, e.clientY)
    const container = hit?.closest?.('[data-testid]') as Element | null
    const testid = container?.getAttribute?.('data-testid') ?? ''
    const m = /^node-(.+)$/.exec(testid)
    const dstId = m?.[1]

    // Require a minimum drag distance before creating an open bond so a
    // shift-click that barely moves doesn't spawn a stray open leg.
    const OPEN_MIN = 12
    const moved = Math.hypot(
      bondDraw.live.x - bondDraw.srcPos.x,
      bondDraw.live.y - bondDraw.srcPos.y,
    )

    if (dstId && dstId !== bondDraw.srcId) {
      docState.addBond({ src: bondDraw.srcId, dst: dstId })
    } else if (!dstId && moved >= OPEN_MIN) {
      docState.addBond({
        src: bondDraw.srcId,
        dstPos: { x: bondDraw.live.x, y: bondDraw.live.y },
      })
    }
    bondDraw = null
  }

  /** Build the "points" attribute for a triangle of a given orientation. */
  function trianglePoints(
    shape: 'triangle-up' | 'triangle-down' | 'triangle-left' | 'triangle-right',
    cx: number, cy: number, w: number, h: number,
  ): string {
    const hw = w / 2, hh = h / 2
    switch (shape) {
      case 'triangle-up':
        return `${cx},${cy - hh} ${cx - hw},${cy + hh} ${cx + hw},${cy + hh}`
      case 'triangle-down':
        return `${cx},${cy + hh} ${cx - hw},${cy - hh} ${cx + hw},${cy - hh}`
      case 'triangle-left':
        return `${cx - hw},${cy} ${cx + hw},${cy - hh} ${cx + hw},${cy + hh}`
      case 'triangle-right':
        return `${cx + hw},${cy} ${cx - hw},${cy - hh} ${cx - hw},${cy + hh}`
    }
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
      {@const livePos = nodeDrag?.nodeId === node.id ? nodeDrag.live : pos}
      {@const shape = geometry.shapes[node.id]}
      {@const baseSize = geometry.sizes[node.id]}
      {@const size = resizeState?.nodeId === node.id
        ? { width: resizeState.liveW, height: resizeState.liveH }
        : baseSize}
      {@const fill = node.color ?? 'white'}
      {@const stroke = selected ? '#2a6fb6' : 'black'}
      {@const strokeW = selected ? 2 : 1.2}

      <g
        data-testid={'node-' + node.id}
        onclick={(e) => { e.stopPropagation(); selection.select({ kind: 'node', id: node.id }) }}
        onpointerdown={(e) => {
          if (onNodeShiftPointerDown(e, node.id)) return
          onNodePointerDown(e, node.id)
        }}
        onpointermove={onCirclePointerMove}
        onpointerup={onCirclePointerUp}
        style="cursor: grab"
      >
        {#if shape === 'circle'}
          <ellipse
            cx={livePos.x} cy={livePos.y}
            rx={size.width / 2} ry={size.height / 2}
            {fill} {stroke} stroke-width={strokeW} />
        {:else if shape === 'rect'}
          <rect
            x={livePos.x - size.width / 2} y={livePos.y - size.height / 2}
            width={size.width} height={size.height}
            {fill} {stroke} stroke-width={strokeW} />
        {:else if shape === 'rounded-rect'}
          <rect
            x={livePos.x - size.width / 2} y={livePos.y - size.height / 2}
            width={size.width} height={size.height}
            rx={Math.min(size.width, size.height) / 4}
            ry={Math.min(size.width, size.height) / 4}
            {fill} {stroke} stroke-width={strokeW} />
        {:else}
          <polygon
            points={trianglePoints(shape, livePos.x, livePos.y, size.width, size.height)}
            {fill} {stroke} stroke-width={strokeW} />
        {/if}
      </g>

      {#if node.label}
        {@const lp = labelPos(livePos.x, livePos.y, node.labelPosition, size)}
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
          fill="#222"
          pointer-events="none">
          {node.label}
        </text>
      {/if}
    {/if}
  {/each}

  <!-- resize handles for the currently selected node -->
  {#if selection.current?.kind === 'node'}
    {@const selId = selection.current.id}
    {@const selPos = nodeDrag?.nodeId === selId ? nodeDrag.live : geometry.nodes[selId]}
    {@const selBaseSize = geometry.sizes[selId]}
    {@const selSize = resizeState?.nodeId === selId
      ? { width: resizeState.liveW, height: resizeState.liveH }
      : selBaseSize}
    {#if selPos && selSize}
      {@const hs = 3.5}
      {@const corners = [
        { x: selPos.x - selSize.width / 2, y: selPos.y - selSize.height / 2, cursor: 'nwse-resize' },
        { x: selPos.x + selSize.width / 2, y: selPos.y - selSize.height / 2, cursor: 'nesw-resize' },
        { x: selPos.x - selSize.width / 2, y: selPos.y + selSize.height / 2, cursor: 'nesw-resize' },
        { x: selPos.x + selSize.width / 2, y: selPos.y + selSize.height / 2, cursor: 'nwse-resize' },
      ]}
      {#each corners as c, i (i)}
        <rect
          data-testid={'handle-' + i}
          x={c.x - hs} y={c.y - hs}
          width={hs * 2} height={hs * 2}
          fill="#2a6fb6" stroke="white" stroke-width="1"
          style="cursor: {c.cursor}"
          onpointerdown={(e) => onHandlePointerDown(e, selId)}
          onpointermove={onHandlePointerMove}
          onpointerup={onHandlePointerUp}
        />
      {/each}
    {/if}
  {/if}
</svg>

<style>
  .canvas {
    width: 100%;
    height: 100%;
    display: block;
    background: white;
  }
</style>
