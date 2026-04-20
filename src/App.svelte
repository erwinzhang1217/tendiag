<script lang="ts">
  import { ctmrg3x3 } from './fixtures/ctmrg-3x3'
  import { layout } from './layout/engine'
  import { createDocumentState } from './document/state.svelte'
  import { createSelection } from './selection.svelte'
  import { createLibrary } from './templates/library.svelte'
  import { installShortcuts } from './shortcuts.svelte'
  import { loadInitial, installAutosave } from './persistence/autosave.svelte'
  import Canvas from './render/Canvas.svelte'
  import Palette from './ui/Palette.svelte'
  import Inspector from './ui/Inspector.svelte'
  import Toolbar from './ui/Toolbar.svelte'

  // Load saved work if present; fall back to the CTMRG fixture.
  const initial = loadInitial() ?? structuredClone(ctmrg3x3)
  const docState = createDocumentState(initial)
  const selection = createSelection()
  const library = createLibrary()
  let canvasSvg: SVGSVGElement | undefined = $state(undefined)

  let geometry = $derived(layout(docState.doc))

  $effect(() => {
    const stopShortcuts = installShortcuts({ docState, selection })
    const stopAutosave = installAutosave(docState)
    return () => { stopShortcuts(); stopAutosave() }
  })
</script>

<main>
  <Toolbar {docState} {selection} {library} svgRef={canvasSvg} />
  <div class="body">
    <Palette />
    <div class="canvas-wrap">
      <Canvas doc={docState.doc} {geometry} {docState} {selection} bind:svgRef={canvasSvg} />
    </div>
    <Inspector doc={docState.doc} {docState} {selection} {library} />
  </div>
</main>

<style>
  :global(html, body, #app) { height: 100%; margin: 0; }
  main {
    height: 100vh;
    display: flex;
    flex-direction: column;
    font-family: -apple-system, system-ui, sans-serif;
    background: white;
  }
  .body {
    flex: 1;
    display: flex;
    min-height: 0;
  }
  .canvas-wrap {
    flex: 1;
    min-width: 0;
    background:
      repeating-linear-gradient(to right,  #f8f8f8 0 1px, transparent 1px 8px),
      repeating-linear-gradient(to bottom, #f8f8f8 0 1px, transparent 1px 8px),
      white;
  }
</style>
