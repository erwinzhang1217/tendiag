<script lang="ts">
  import type { Document } from '../types/document'
  import type { Geometry } from '../layout/engine'

  interface Props {
    doc: Document
    geometry: Geometry
  }

  let { doc, geometry }: Props = $props()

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
</script>

<svg class="canvas" {viewBox} preserveAspectRatio="xMidYMid meet">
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
      <circle
        data-testid={'node-' + node.id}
        cx={pos.x} cy={pos.y}
        r={NODE_RADIUS}
        fill={node.color ?? 'white'}
        stroke="black"
        stroke-width="1.2" />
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
