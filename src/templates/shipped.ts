import type { Template } from '../types/template'

/**
 * Hard-coded templates shipped with the app. Consumed by the library module
 * and treated as read-only. Templates the user saves live in localStorage.
 */
export const SHIPPED_TEMPLATES: Template[] = [
  {
    id: 'ctmrg-3x3',
    name: 'CTMRG 3×3',
    source: 'shipped',
    description: '4 corners, 4 edge transfer matrices, 1 site tensor in the middle',
    nodes: [
      { id: 'c00', type: 'corner' },
      { id: 'c02', type: 'corner' },
      { id: 'c20', type: 'corner' },
      { id: 'c22', type: 'corner' },
      { id: 't01', type: 'edge-h' },
      { id: 't21', type: 'edge-h' },
      { id: 't10', type: 'edge-v' },
      { id: 't12', type: 'edge-v' },
      { id: 'a11', type: 'site' },
    ],
    bonds: [
      { src: 'c00', dst: 't01' },
      { src: 't01', dst: 'c02' },
      { src: 'c20', dst: 't21' },
      { src: 't21', dst: 'c22' },
      { src: 'c00', dst: 't10' },
      { src: 't10', dst: 'c20' },
      { src: 'c02', dst: 't12' },
      { src: 't12', dst: 'c22' },
      { src: 't01', dst: 'a11' },
      { src: 't21', dst: 'a11' },
      { src: 't10', dst: 'a11' },
      { src: 't12', dst: 'a11' },
    ],
    canonicalLayout: {
      c00: { row: 0,  col: 0  },
      c02: { row: 0,  col: 10 },
      c20: { row: 10, col: 0  },
      c22: { row: 10, col: 10 },
      t01: { row: 0,  col: 5  },
      t21: { row: 10, col: 5  },
      t10: { row: 5,  col: 0  },
      t12: { row: 5,  col: 10 },
      a11: { row: 5,  col: 5  },
    },
    createdAt: '2026-04-20T00:00:00.000Z',
    updatedAt: '2026-04-20T00:00:00.000Z',
  },
]
