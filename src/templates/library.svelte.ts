import type { Template, TemplateBond, TemplateNode } from '../types/template'
import type { GridPos } from '../types/document'
import { SHIPPED_TEMPLATES } from './shipped'

const USER_KEY = 'tendiag.user-templates'

export interface SaveUserPayload {
  nodes: TemplateNode[]
  bonds: TemplateBond[]
  canonicalLayout: Record<string, GridPos>
  description?: string
}

export interface TemplateLibrary {
  readonly all: readonly Template[]
  saveUser(name: string, payload: SaveUserPayload): Template
  /** Add templates from an import, skipping any whose id already exists. */
  addUserTemplates(imports: readonly Template[]): number
}

function loadUserTemplates(): Template[] {
  try {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return []
    const arr = JSON.parse(raw)
    if (!Array.isArray(arr)) return []
    return arr.filter((t): t is Template => t && typeof t === 'object' && t.source === 'user')
  } catch {
    return []
  }
}

export function createLibrary(): TemplateLibrary {
  // Seed from saved templates first, then wrap in $state so the counter
  // doesn't capture the reactive value (avoids a Svelte HMR warning and
  // keeps each library instance fully isolated).
  const initial = loadUserTemplates()
  let userIdCounter = 0
  for (const t of initial) {
    const m = /^user-(\d+)$/.exec(t.id)
    if (m) userIdCounter = Math.max(userIdCounter, Number(m[1]))
  }
  let user = $state<Template[]>(initial)

  function persist(): void {
    try { localStorage.setItem(USER_KEY, JSON.stringify(user)) } catch { /* quota */ }
  }

  return {
    get all(): readonly Template[] {
      return [...SHIPPED_TEMPLATES, ...user]
    },
    saveUser(name, payload) {
      const now = new Date().toISOString()
      const entry: Template = {
        id: `user-${++userIdCounter}`,
        name,
        source: 'user',
        description: payload.description,
        nodes: payload.nodes,
        bonds: payload.bonds,
        canonicalLayout: payload.canonicalLayout,
        createdAt: now,
        updatedAt: now,
      }
      user = [...user, entry]
      persist()
      return entry
    },
    addUserTemplates(imports) {
      let added = 0
      const existingIds = new Set(user.map(t => t.id))
      const toAdd: Template[] = []
      for (const t of imports) {
        if (t.source !== 'user') continue
        if (existingIds.has(t.id)) continue
        toAdd.push(t)
        existingIds.add(t.id)
        added++
      }
      if (added > 0) {
        user = [...user, ...toAdd]
        // Advance the id counter past every imported id so subsequent saveUser
        // calls don't generate a colliding id.
        for (const t of toAdd) {
          const m = /^user-(\d+)$/.exec(t.id)
          if (m) userIdCounter = Math.max(userIdCounter, Number(m[1]))
        }
        persist()
      }
      return added
    },
  }
}
