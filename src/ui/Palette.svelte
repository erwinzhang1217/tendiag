<script lang="ts">
  import type { NodeType } from '../types/document'

  interface PaletteEntry {
    type: NodeType
    label: string
    letter: string
  }

  const entries: PaletteEntry[] = [
    { type: 'corner',       label: 'Corner',       letter: 'C' },
    { type: 'edge-h',       label: 'Edge (horiz)', letter: 'T' },
    { type: 'edge-v',       label: 'Edge (vert)',  letter: 'T' },
    { type: 'site',         label: 'Site',         letter: 'a' },
    { type: 'projector-up', label: 'Projector',    letter: 'P' },
    { type: 'matrix-block', label: 'Matrix block', letter: 'M' },
  ]

  function onDragStart(e: DragEvent, type: NodeType) {
    if (!e.dataTransfer) return
    e.dataTransfer.setData('application/x-tendiag-nodetype', type)
    e.dataTransfer.effectAllowed = 'copy'
  }
</script>

<aside class="palette" data-testid="palette">
  <h2>Tensors</h2>
  <ul>
    {#each entries as entry (entry.type)}
      <li
        data-testid={'palette-' + entry.type}
        draggable="true"
        ondragstart={(e) => onDragStart(e, entry.type)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="6" fill="white" stroke="black" stroke-width="1.5" />
          <text x="12" y="15"
                font-family="serif" font-style="italic"
                font-size="9" text-anchor="middle" fill="#222">
            {entry.letter}
          </text>
        </svg>
        <span>{entry.label}</span>
      </li>
    {/each}
  </ul>
</aside>

<style>
  .palette {
    width: 180px;
    padding: 12px 8px;
    background: #fafafa;
    border-right: 1px solid #eee;
    overflow-y: auto;
  }
  .palette h2 {
    margin: 0 0 8px 0;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: #777;
    padding: 0 4px;
  }
  .palette ul { list-style: none; margin: 0; padding: 0; }
  .palette li {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 8px;
    cursor: grab;
    border-radius: 4px;
    font-size: 12px;
  }
  .palette li:hover { background: #eef; }
  .palette li:active { cursor: grabbing; }
  .palette svg { width: 22px; height: 22px; flex: 0 0 auto; }
</style>
