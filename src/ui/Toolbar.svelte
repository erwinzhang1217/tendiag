<script lang="ts">
  import type { DocumentState } from '../document/state.svelte'
  import type { SelectionState } from '../selection.svelte'

  interface Props {
    docState: DocumentState
    selection: SelectionState
  }

  let { docState, selection }: Props = $props()

  function deleteSelected() {
    const s = selection.current
    if (!s) return
    if (s.kind === 'node') docState.removeNode(s.id)
    else docState.removeBond(s.id)
    selection.clear()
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
</style>
