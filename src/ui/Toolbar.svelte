<script lang="ts">
  import type { DocumentState } from '../document/state.svelte'
  import type { SelectionState } from '../selection.svelte'
  import type { TemplateLibrary } from '../templates/library.svelte'
  import type { GridPos } from '../types/document'

  interface Props {
    docState: DocumentState
    selection: SelectionState
    library: TemplateLibrary
  }

  let { docState, selection, library }: Props = $props()

  /** True when nothing is off-grid — the Standardize button should be disabled. */
  let alreadyCanonical = $derived.by(() => {
    for (const n of docState.doc.nodes) if (n.freePos) return false
    const g = docState.doc.canvas.gridSize
    for (const b of docState.doc.bonds) {
      if (b.dstPos && b.dst === undefined) {
        if (Math.abs(b.dstPos.x - Math.round(b.dstPos.x / g) * g) > 1e-6) return false
        if (Math.abs(b.dstPos.y - Math.round(b.dstPos.y / g) * g) > 1e-6) return false
      }
    }
    return true
  })

  function deleteSelected() {
    const s = selection.current
    if (!s) return
    if (s.kind === 'node') docState.removeNode(s.id)
    else docState.removeBond(s.id)
    selection.clear()
  }

  function saveAsTemplate() {
    const name = window.prompt('Name for this template?', 'my template')
    if (!name) return
    const doc = docState.doc
    if (doc.nodes.length === 0) {
      window.alert('Nothing to save — the document is empty.')
      return
    }
    const canonicalLayout: Record<string, GridPos> = {}
    for (const n of doc.nodes) {
      if (!n.gridPos) {
        window.alert('Standardize the document first — all nodes must have gridPos.')
        return
      }
      canonicalLayout[n.id] = { row: n.gridPos.row, col: n.gridPos.col }
    }
    library.saveUser(name, {
      nodes: doc.nodes.map(n => ({
        id: n.id, type: n.type, shape: n.shape, size: n.size,
      })),
      bonds: doc.bonds
        .filter(b => b.dst !== undefined)
        .map(b => ({ src: b.src, dst: b.dst!, style: b.style, label: b.label })),
      canonicalLayout,
    })
  }
</script>

<header class="toolbar" data-testid="toolbar">
  <strong class="brand">tendiag</strong>
  <div class="spacer"></div>
  <button
    data-testid="btn-undo"
    disabled={!docState.canUndo}
    onclick={() => docState.undo()}
  >Undo</button>
  <button
    data-testid="btn-redo"
    disabled={!docState.canRedo}
    onclick={() => docState.redo()}
  >Redo</button>
  <div class="sep"></div>
  <button
    data-testid="btn-standardize"
    class="primary"
    disabled={alreadyCanonical}
    onclick={() => docState.standardize()}
  >Standardize</button>
  <button
    data-testid="btn-save-template"
    onclick={saveAsTemplate}
  >Save as template…</button>
  <div class="sep"></div>
  <button
    data-testid="btn-delete"
    disabled={selection.current === null}
    onclick={deleteSelected}
  >Delete</button>
</header>

<style>
  .toolbar {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 12px;
    background: #f5f5f5;
    border-bottom: 1px solid #ddd;
    font-family: -apple-system, system-ui, sans-serif;
    font-size: 12px;
  }
  .brand {
    font-size: 13px;
    letter-spacing: 0.3px;
  }
  .spacer { flex: 1; }
  .sep { width: 1px; height: 18px; background: #ccc; margin: 0 2px; }
  .toolbar button {
    padding: 4px 10px;
    font-size: 11px;
    background: white;
    border: 1px solid #ccc;
    border-radius: 4px;
    cursor: pointer;
  }
  .toolbar button:hover:not(:disabled) { background: #f0f4ff; }
  .toolbar button:disabled { opacity: 0.4; cursor: not-allowed; }
  .toolbar button.primary {
    background: #2a6fb6;
    color: white;
    border-color: #1f5a95;
  }
  .toolbar button.primary:hover:not(:disabled) { background: #3582cf; }
</style>
