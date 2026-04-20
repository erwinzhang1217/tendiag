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

let userIdCounter = 0

export function createLibrary(): TemplateLibrary {
  let user = $state<Template[]>(loadUserTemplates())
  for (const t of user) {
    const m = /^user-(\d+)$/.exec(t.id)
    if (m) userIdCounter = Math.max(userIdCounter, Number(m[1]))
  }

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
  }
}
