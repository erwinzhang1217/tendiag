<script lang="ts">
  import type { DocumentState } from '../document/state.svelte'
  import type { SelectionState } from '../selection.svelte'
  import type { TemplateLibrary } from '../templates/library.svelte'
  import type { GridPos } from '../types/document'
  import { tikzToString } from '../export/tikz'
  import { tikzToStandalone } from '../export/standalone'
  import { svgToString } from '../export/svg'
  import { pngFromSvg } from '../export/png'
  import { downloadText, downloadBlob } from '../export/download'
  import { documentToJson, jsonToDocument } from '../persistence/fileio'
  import { exportUserBundle, importBundle } from '../persistence/bundle'

  interface Props {
    docState: DocumentState
    selection: SelectionState
    library: TemplateLibrary
    svgRef: SVGSVGElement | undefined
  }

  let { docState, selection, library, svgRef }: Props = $props()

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

  // Save-as-template modal state.
  let saveOpen = $state(false)
  let saveName = $state('my template')
  let saveError = $state<string | null>(null)
  let nameInputEl: HTMLInputElement | undefined = $state(undefined)

  function openSaveDialog() {
    saveError = null
    saveName = 'my template'
    saveOpen = true
    // Focus the input on next microtask so it's rendered first.
    queueMicrotask(() => nameInputEl?.select())
  }

  function closeSaveDialog() {
    saveOpen = false
  }

  function confirmSave(e: Event) {
    e.preventDefault()
    const name = saveName.trim()
    if (!name) { saveError = 'Enter a name'; return }
    const doc = docState.doc
    if (doc.nodes.length === 0) {
      saveError = 'Nothing to save — the document is empty.'
      return
    }
    const canonicalLayout: Record<string, GridPos> = {}
    for (const n of doc.nodes) {
      if (!n.gridPos) {
        saveError = 'Standardize the document first — every node needs a grid position.'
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
    saveOpen = false
  }

  function onBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) closeSaveDialog()
  }

  function onDialogKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') closeSaveDialog()
  }

  let exportOpen = $state(false)

  function toggleExportMenu() { exportOpen = !exportOpen }

  /** Filename stem based on the detected template match, or 'tendiag'. */
  let exportBase = $derived.by(() => {
    const match = docState.findTopMatch(library)
    if (!match) return 'tendiag'
    const template = library.all.find(t => t.id === match.templateId)
    if (!template) return 'tendiag'
    return slugify(template.name)
  })

  function slugify(name: string): string {
    const s = name
      .normalize('NFKD')
      .toLowerCase()
      .replace(/×/g, 'x')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
    return s || 'tendiag'
  }

  function exportTikz() {
    exportOpen = false
    downloadText(`${exportBase}.tex`, tikzToString(docState.doc), 'text/x-tex')
  }

  function exportStandalone() {
    exportOpen = false
    const body = tikzToString(docState.doc)
    downloadText(`${exportBase}-standalone.tex`, tikzToStandalone(body), 'text/x-tex')
  }

  function exportSvg() {
    exportOpen = false
    if (!svgRef) return
    downloadText(`${exportBase}.svg`, svgToString(svgRef), 'image/svg+xml')
  }

  async function exportPng() {
    exportOpen = false
    if (!svgRef) return
    const blob = await pngFromSvg(svgRef, { scale: 2 })
    downloadBlob(`${exportBase}.png`, blob)
  }

  let fileInput: HTMLInputElement | undefined = $state(undefined)
  let fileMode = $state<'document' | 'bundle'>('document')

  function saveDocument() {
    downloadText(`${exportBase}.tend.json`, documentToJson(docState.doc), 'application/json')
  }

  function openDocument() {
    fileMode = 'document'
    fileInput?.click()
  }

  function exportTemplatesBundle() {
    exportOpen = false
    downloadText(`${exportBase}.tend-templates.json`, exportUserBundle(library), 'application/json')
  }

  function importTemplatesBundle() {
    exportOpen = false
    fileMode = 'bundle'
    fileInput?.click()
  }

  async function onFileChosen(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const f = input.files?.[0]
    if (!f) return
    const text = await f.text()
    if (fileMode === 'document') {
      const result = jsonToDocument(text)
      if (!result.ok) {
        window.alert(`Could not open document: ${result.error}`)
      } else if (result.doc) {
        docState.replaceDocument(result.doc)
        selection.clear()
      }
    } else {
      const result = importBundle(library, text)
      if (!result.ok) window.alert(`Could not import bundle: ${result.error}`)
      else window.alert(`Imported ${result.added ?? 0} templates.`)
    }
    input.value = ''
  }
</script>

<header class="toolbar" data-testid="toolbar">
  <strong class="brand">tendiag</strong>
  <div class="spacer"></div>
  <button data-testid="btn-save-doc" onclick={saveDocument}>Save</button>
  <button data-testid="btn-open-doc" onclick={openDocument}>Open</button>
  <div class="sep"></div>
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
    onclick={openSaveDialog}
  >Save as template…</button>
  <div class="sep"></div>
  <div class="export-menu">
    <button
      data-testid="btn-export"
      class="primary"
      onclick={toggleExportMenu}
    >Export ▾</button>
    {#if exportOpen}
      <div class="export-dropdown" role="menu">
        <button data-testid="btn-export-tikz" onclick={exportTikz}>TikZ (.tex)</button>
        <button data-testid="btn-export-standalone" onclick={exportStandalone}>Standalone (.tex)</button>
        <button data-testid="btn-export-svg" onclick={exportSvg} disabled={!svgRef}>SVG</button>
        <button data-testid="btn-export-png" onclick={exportPng} disabled={!svgRef}>PNG</button>
        <div class="sep-horizontal"></div>
        <button data-testid="btn-export-templates" onclick={exportTemplatesBundle}>Export templates</button>
        <button data-testid="btn-import-templates" onclick={importTemplatesBundle}>Import templates…</button>
      </div>
    {/if}
  </div>
  <div class="sep"></div>
  <button
    data-testid="btn-delete"
    disabled={selection.current === null}
    onclick={deleteSelected}
  >Delete</button>
</header>

<input
  bind:this={fileInput}
  type="file"
  accept="application/json,.json"
  style="display: none"
  data-testid="file-input"
  onchange={onFileChosen}
/>

{#if saveOpen}
  <div
    class="modal-backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby="save-dialog-title"
    tabindex="-1"
    onclick={onBackdropClick}
    onkeydown={onDialogKeydown}
    data-testid="save-dialog"
  >
    <form class="modal" onsubmit={confirmSave}>
      <h3 id="save-dialog-title">Save as template</h3>
      <label for="tpl-name">Name</label>
      <input
        id="tpl-name"
        data-testid="save-name-input"
        type="text"
        bind:this={nameInputEl}
        bind:value={saveName}
        autocomplete="off"
      />
      {#if saveError}
        <p class="modal-error" data-testid="save-error">{saveError}</p>
      {/if}
      <div class="modal-actions">
        <button type="button" onclick={closeSaveDialog}>Cancel</button>
        <button type="submit" class="primary" data-testid="save-confirm">Save</button>
      </div>
    </form>
  </div>
{/if}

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

  .modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.35);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100;
  }
  .modal {
    background: white;
    border-radius: 6px;
    padding: 20px;
    min-width: 280px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
    font-family: -apple-system, system-ui, sans-serif;
  }
  .modal h3 { margin: 0 0 14px 0; font-size: 14px; }
  .modal label {
    display: block;
    font-size: 11px;
    color: #666;
    text-transform: uppercase;
    letter-spacing: 0.3px;
    margin-bottom: 4px;
  }
  .modal input {
    width: 100%;
    padding: 6px 8px;
    font-size: 13px;
    border: 1px solid #ccc;
    border-radius: 3px;
    box-sizing: border-box;
  }
  .modal-error {
    color: #c0392b;
    font-size: 11px;
    margin: 8px 0 0 0;
  }
  .modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 14px;
  }
  .modal-actions button {
    padding: 5px 12px;
    font-size: 12px;
    background: white;
    border: 1px solid #ccc;
    border-radius: 4px;
    cursor: pointer;
  }
  .modal-actions button.primary {
    background: #2a6fb6;
    color: white;
    border-color: #1f5a95;
  }
  .export-menu { position: relative; }
  .export-dropdown {
    position: absolute;
    top: 100%;
    right: 0;
    margin-top: 4px;
    background: white;
    border: 1px solid #ccc;
    border-radius: 4px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    display: flex;
    flex-direction: column;
    min-width: 160px;
    z-index: 50;
  }
  .export-dropdown button {
    border: none;
    background: transparent;
    text-align: left;
    padding: 6px 10px;
    font-size: 11px;
    border-radius: 0;
    cursor: pointer;
  }
  .export-dropdown button:hover:not(:disabled) { background: #f0f4ff; }
  .export-dropdown button:disabled { color: #aaa; cursor: not-allowed; }
  .sep-horizontal { height: 1px; background: #eee; margin: 2px 0; }
</style>
