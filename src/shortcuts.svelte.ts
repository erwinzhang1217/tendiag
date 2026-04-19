import type { DocumentState } from './document/state.svelte'
import type { SelectionState } from './selection.svelte'

export interface ShortcutTargets {
  docState: DocumentState
  selection: SelectionState
}

/**
 * Install document-level keyboard shortcuts. Call inside an $effect in a
 * Svelte component so cleanup happens on unmount.
 *
 * Returns the teardown function.
 */
export function installShortcuts({ docState, selection }: ShortcutTargets): () => void {
  function handler(e: KeyboardEvent) {
    // Ignore key events that originate from inputs / selects / textareas so the
    // inspector's text field doesn't get hijacked.
    const t = e.target as HTMLElement | null
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) {
      return
    }

    const mod = e.metaKey || e.ctrlKey
    if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      if (e.shiftKey) docState.redo()
      else docState.undo()
      return
    }

    if (e.key === 'Delete' || e.key === 'Backspace') {
      const s = selection.current
      if (!s) return
      e.preventDefault()
      if (s.kind === 'node') docState.removeNode(s.id)
      else docState.removeBond(s.id)
      selection.clear()
    }
  }

  document.addEventListener('keydown', handler)
  return () => { document.removeEventListener('keydown', handler) }
}
