<script lang="ts">
  import { ctmrg3x3 } from './fixtures/ctmrg-3x3'
  import { layout } from './layout/engine'
  import { createDocumentState } from './document/state.svelte'
  import { createSelection } from './selection.svelte'
  import Canvas from './render/Canvas.svelte'

  const docState = createDocumentState(structuredClone(ctmrg3x3))
  const selection = createSelection()
  let geometry = $derived(layout(docState.doc))
</script>

<main>
  <header>
    <h1>tendiag</h1>
    <p class="subtitle">CTMRG 3×3 fixture</p>
  </header>
  <div class="canvas-wrap">
    <Canvas doc={docState.doc} {geometry} {docState} {selection} />
  </div>
</main>

<style>
  main {
    max-width: 720px;
    margin: 0 auto;
    padding: 24px;
    font-family: -apple-system, system-ui, sans-serif;
  }
  header h1 { margin: 0; font-size: 20px; }
  .subtitle { margin: 2px 0 16px; color: #666; font-size: 13px; }
  .canvas-wrap {
    border: 1px solid #ddd;
    border-radius: 6px;
    aspect-ratio: 1 / 1;
    overflow: hidden;
  }
</style>
