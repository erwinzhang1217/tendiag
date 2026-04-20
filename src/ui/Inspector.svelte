<script lang="ts">
  import type { Document, Node, Bond } from '../types/document'
  import { defaultShape, defaultSize } from '../types/document'
  import type { DocumentState } from '../document/state.svelte'
  import type { SelectionState } from '../selection.svelte'
  import type { TemplateLibrary } from '../templates/library.svelte'

  interface Props {
    doc: Document
    docState: DocumentState
    selection: SelectionState
    library: TemplateLibrary
  }

  let { doc, docState, selection, library }: Props = $props()

  let selected = $derived.by((): Node | Bond | null => {
    const s = selection.current
    if (!s) return null
    if (s.kind === 'node') return doc.nodes.find(n => n.id === s.id) ?? null
    return doc.bonds.find(b => b.id === s.id) ?? null
  })

  let topMatch = $derived(docState.findTopMatch(library))
  let topMatchTemplate = $derived(
    topMatch ? library.all.find(t => t.id === topMatch!.templateId) ?? null : null,
  )

  function isNode(x: Node | Bond): x is Node {
    return (x as Node).type !== undefined
  }

  /** Preset swatches for the fill picker. White is "no fill / default". */
  const SWATCHES = [
    'white',
    '#000000', '#555555', '#aaaaaa',
    '#e74c3c', '#f39c12', '#f1c40f',
    '#2ecc71', '#1abc9c', '#3498db',
    '#9b59b6', '#e91e63',
    '#DDEBF7', '#F7E7DD', '#E7F7DD', '#F7DDE7',
  ] as const

  /**
   * Accept any string the browser resolves to a valid CSS color. We validate
   * by assigning to a sacrificial Option element's style and checking whether
   * it survives. Runs only on user input (cheap).
   */
  function isValidCssColor(s: string): boolean {
    const el = document.createElement('div')
    el.style.color = ''
    el.style.color = s
    return el.style.color !== ''
  }
</script>

<aside class="inspector" data-testid="inspector">
  {#if topMatch && topMatchTemplate}
    <div class="match-callout" data-testid="match-callout">
      <div class="match-name">Detected: <b>{topMatchTemplate.name}</b></div>
      <button
        type="button"
        data-testid="btn-apply-template"
        onclick={() => docState.applyTopMatch(library, topMatch!)}
      >Apply canonical style</button>
    </div>
  {/if}
  <h2>Inspector</h2>

  {#if !selected}
    <p class="empty">Nothing selected.</p>
  {:else if isNode(selected)}
    {@const node = selected}
    {@const resolvedSize = node.size ?? defaultSize(node.type)}
    <div class="field">
      <label>Type<code>{node.type}</code></label>
    </div>
    <div class="field">
      <label for="shape">Shape</label>
      <select
        id="shape"
        value={node.shape ?? defaultShape(node.type)}
        onchange={(e) => docState.updateNode(node.id, { shape: (e.currentTarget as HTMLSelectElement).value as import('../types/document').Shape })}
      >
        <option value="circle">circle</option>
        <option value="rect">rect</option>
        <option value="rounded-rect">rounded-rect</option>
        <option value="triangle-up">triangle-up</option>
        <option value="triangle-down">triangle-down</option>
        <option value="triangle-left">triangle-left</option>
        <option value="triangle-right">triangle-right</option>
      </select>
    </div>
    <div class="field">
      <label>Size</label>
      <div class="size-row">
        <input
          type="number" min="4" step="2"
          value={resolvedSize.width}
          oninput={(e) => {
            const w = Number((e.currentTarget as HTMLInputElement).value)
            if (!Number.isFinite(w) || w < 4) return
            docState.updateNode(node.id, { size: { width: w, height: resolvedSize.height } })
          }}
        />
        <span>×</span>
        <input
          type="number" min="4" step="2"
          value={resolvedSize.height}
          oninput={(e) => {
            const h = Number((e.currentTarget as HTMLInputElement).value)
            if (!Number.isFinite(h) || h < 4) return
            docState.updateNode(node.id, { size: { width: resolvedSize.width, height: h } })
          }}
        />
      </div>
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
        {#each SWATCHES as c (c)}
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
      <div class="color-hex">
        <input
          type="text"
          placeholder="#rrggbb or name"
          spellcheck="false"
          value={node.color ?? ''}
          oninput={(e) => {
            const raw = (e.currentTarget as HTMLInputElement).value.trim()
            if (raw === '') {
              docState.updateNode(node.id, { color: undefined })
              return
            }
            if (isValidCssColor(raw)) {
              docState.updateNode(node.id, { color: raw })
            }
          }}
        />
        <span
          class="color-preview"
          style:background={node.color ?? 'white'}
          aria-hidden="true"
        ></span>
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
      <span><code>{bond.src} → {bond.dst ?? '(open)'}</code></span>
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
  .swatches {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 4px;
    margin-bottom: 6px;
  }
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
  .color-hex {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .color-hex input {
    flex: 1;
    font-size: 11px;
    padding: 3px 6px;
    border: 1px solid #ccc;
    border-radius: 3px;
    font-family: ui-monospace, monospace;
  }
  .color-preview {
    width: 20px; height: 20px;
    border: 1px solid #999;
    border-radius: 3px;
    flex-shrink: 0;
  }
  .match-callout {
    background: #f4f9f0;
    border-left: 3px solid #4a9a3a;
    padding: 8px 10px;
    margin-bottom: 10px;
    font-size: 12px;
  }
  .match-name { margin-bottom: 6px; }
  .match-callout button {
    font-size: 11px;
    padding: 3px 8px;
    border: 1px solid #4a9a3a;
    background: white;
    border-radius: 3px;
    cursor: pointer;
  }
  .match-callout button:hover { background: #edf5e7; }
  .size-row { display: flex; align-items: center; gap: 6px; }
  .size-row input { width: 60px; }
  .size-row span { color: #888; }
</style>
