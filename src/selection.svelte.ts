export type SelectionKind = 'node' | 'bond'

export type Selection =
  | { kind: SelectionKind; id: string }
  | null

export interface SelectionState {
  readonly current: Selection
  select(s: NonNullable<Selection>): void
  clear(): void
  isSelected(kind: SelectionKind, id: string): boolean
}

export function createSelection(): SelectionState {
  let current = $state<Selection>(null)
  return {
    get current() { return current },
    select(s) { current = s },
    clear() { current = null },
    isSelected(kind, id) {
      return current !== null && current.kind === kind && current.id === id
    },
  }
}
