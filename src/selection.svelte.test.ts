import { describe, expect, it } from 'vitest'
import { createSelection } from './selection.svelte'

describe('createSelection', () => {
  it('starts with no selection', () => {
    const sel = createSelection()
    expect(sel.current).toBeNull()
  })

  it('select stores a node selection', () => {
    const sel = createSelection()
    sel.select({ kind: 'node', id: 'n1' })
    expect(sel.current).toEqual({ kind: 'node', id: 'n1' })
  })

  it('select stores a bond selection and overwrites previous', () => {
    const sel = createSelection()
    sel.select({ kind: 'node', id: 'n1' })
    sel.select({ kind: 'bond', id: 'b2' })
    expect(sel.current).toEqual({ kind: 'bond', id: 'b2' })
  })

  it('clear returns to null', () => {
    const sel = createSelection()
    sel.select({ kind: 'node', id: 'n1' })
    sel.clear()
    expect(sel.current).toBeNull()
  })

  it('isSelected checks kind+id against current', () => {
    const sel = createSelection()
    expect(sel.isSelected('node', 'n1')).toBe(false)
    sel.select({ kind: 'node', id: 'n1' })
    expect(sel.isSelected('node', 'n1')).toBe(true)
    expect(sel.isSelected('node', 'n2')).toBe(false)
    expect(sel.isSelected('bond', 'n1')).toBe(false)
  })
})
