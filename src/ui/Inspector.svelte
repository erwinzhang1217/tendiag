<script lang="ts">
  import type { Document, Node, Bond } from '../types/document'
  import type { DocumentState } from '../document/state.svelte'
  import type { SelectionState } from '../selection.svelte'

  interface Props {
    doc: Document
    docState: DocumentState
    selection: SelectionState
  }

  let { doc, docState, selection }: Props = $props()

  let selected = $derived.by((): Node | Bond | null => {
    const s = selection.current
    if (!s) return null
    if (s.kind === 'node') return doc.nodes.find(n => n.id === s.id) ?? null
    return doc.bonds.find(b => b.id === s.id) ?? null
  })

  function isNode(x: Node | Bond): x is Node {
    return (x as Node).type !== undefined
  }
</script>

<aside class="inspector" data-testid="inspector">
  <h2>Inspector</h2>

  {#if !selected}
    <p class="empty">Nothing selected.</p>
  {:else if isNode(selected)}
    {@const node = selected}
    <div class="field">
      <label>Type<code>{node.type}</code></label>
    </div>
    <div class="field">
      <label for="label">Label</label>
      <input
        id="label"
        type="text"
        value={node.label ?? ''}
        oninput={(e) => docState.updateNode(node.id, { label: (e.currentTarget as HTMLInputElement).value || undefined })}
      />
    </div>
    <div class="field">
      <label for="labelpos">Label position</label>
      <select
        id="labelpos"
        value={node.labelPosition ?? 'outside-right'}
        onchange={(e) => docState.updateNode(node.id, { labelPosition: (e.currentTarget as HTMLSelectElement).value as typeof node.labelPosition })}
      >
        <option value="outside-top">outside-top</option>
        <option value="outside-right">outside-right</option>
        <option value="outside-bottom">outside-bottom</option>
        <option value="outside-left">outside-left</option>
        <option value="inside">inside</option>
      </select>
    </div>
    <div class="field">
      <label for="color">Fill</label>
      <div class="swatches">
        {#each ['white', '#DDEBF7', '#F7E7DD', '#E7F7DD', '#F7DDE7'] as c (c)}
          <button
            type="button"
            class:swatch-selected={(node.color ?? 'white') === c}
            style:background={c}
            title={c}
            aria-label={'color ' + c}
            onclick={() => docState.updateNode(node.id, { color: c === 'white' ? undefined : c })}
          ></button>
        {/each}
      </div>
    </div>
    <div class="field">
      <label>Grid pos</label>
      <span>{node.gridPos ? `(${node.gridPos.row}, ${node.gridPos.col})` : '—'}</span>
    </div>
  {:else}
    {@const bond = selected}
    <div class="field">
      <label>Src / Dst</label>
      <span><code>{bond.src} → {bond.dst}</code></span>
    </div>
    <div class="field">
      <label for="bondstyle">Style</label>
      <select
        id="bondstyle"
        value={bond.style ?? 'thin'}
        onchange={(e) => docState.updateBond(bond.id, { style: (e.currentTarget as HTMLSelectElement).value as typeof bond.style })}
      >
        <option value="thin">thin</option>
        <option value="thick">thick</option>
        <option value="dashed">dashed</option>
        <option value="green">green</option>
      </select>
    </div>
    <div class="field">
      <label for="bondlabel">Label</label>
      <input
        id="bondlabel"
        type="text"
        value={bond.label ?? ''}
        oninput={(e) => docState.updateBond(bond.id, { label: (e.currentTarget as HTMLInputElement).value || undefined })}
      />
    </div>
  {/if}
</aside>

<style>
  .inspector {
    width: 220px;
    padding: 12px;
    background: #fafafa;
    border-left: 1px solid #eee;
    font-size: 12px;
    overflow-y: auto;
  }
  .inspector h2 {
    margin: 0 0 8px 0;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: #777;
  }
  .empty { color: #999; font-style: italic; }
  .field { display: flex; flex-direction: column; gap: 2px; margin: 8px 0; }
  .field label { font-size: 10px; color: #888; text-transform: uppercase; letter-spacing: 0.3px; }
  .field input, .field select {
    font-size: 12px;
    padding: 3px 6px;
    border: 1px solid #ccc;
    border-radius: 3px;
    background: white;
  }
  .field span { font-size: 12px; }
  code { font-family: ui-monospace, monospace; font-size: 11px; color: #555; }
  .swatches { display: flex; gap: 4px; }
  .swatches button {
    width: 20px; height: 20px;
    border: 1px solid #999;
    border-radius: 3px;
    padding: 0;
    cursor: pointer;
  }
  .swatches button.swatch-selected {
    outline: 2px solid #2a6fb6;
    outline-offset: 1px;
  }
</style>
