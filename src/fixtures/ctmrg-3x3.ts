import type { Document } from '../types/document'

/**
 * A CTMRG 3×3 environment: 4 corners, 4 edge transfer matrices
 * (two horizontal on top/bottom, two vertical on left/right), and
 * one site tensor in the middle. 12 bonds connect them.
 *
 * Grid positions:
 *   (0,0) C   (0,1) T-h   (0,2) C
 *   (1,0) T-v (1,1) a     (1,2) T-v
 *   (2,0) C   (2,1) T-h   (2,2) C
 */
export const ctmrg3x3: Document = {
  version: '1.0',
  canvas: { width: 320, height: 320, gridSize: 80 },
  nodes: [
    { id: 'c00', type: 'corner', label: 'C', labelPosition: 'outside-top', gridPos: { row: 0, col: 0 } },
    { id: 'c02', type: 'corner', label: 'C', labelPosition: 'outside-top', gridPos: { row: 0, col: 2 } },
    { id: 'c20', type: 'corner', label: 'C', labelPosition: 'outside-bottom', gridPos: { row: 2, col: 0 } },
    { id: 'c22', type: 'corner', label: 'C', labelPosition: 'outside-bottom', gridPos: { row: 2, col: 2 } },
    { id: 't01', type: 'edge-h', label: 'T', labelPosition: 'outside-top', gridPos: { row: 0, col: 1 } },
    { id: 't21', type: 'edge-h', label: 'T', labelPosition: 'outside-bottom', gridPos: { row: 2, col: 1 } },
    { id: 't10', type: 'edge-v', label: 'T', labelPosition: 'outside-left', gridPos: { row: 1, col: 0 } },
    { id: 't12', type: 'edge-v', label: 'T', labelPosition: 'outside-right', gridPos: { row: 1, col: 2 } },
    { id: 'a11', type: 'site', label: 'a', labelPosition: 'outside-right', gridPos: { row: 1, col: 1 } },
  ],
  bonds: [
    // top row
    { id: 'b1', src: 'c00', dst: 't01' },
    { id: 'b2', src: 't01', dst: 'c02' },
    // bottom row
    { id: 'b3', src: 'c20', dst: 't21' },
    { id: 'b4', src: 't21', dst: 'c22' },
    // left column
    { id: 'b5', src: 'c00', dst: 't10' },
    { id: 'b6', src: 't10', dst: 'c20' },
    // right column
    { id: 'b7', src: 'c02', dst: 't12' },
    { id: 'b8', src: 't12', dst: 'c22' },
    // center cross
    { id: 'b9', src: 't01', dst: 'a11' },
    { id: 'b10', src: 't21', dst: 'a11' },
    { id: 'b11', src: 't10', dst: 'a11' },
    { id: 'b12', src: 't12', dst: 'a11' },
  ],
  groups: [],
  annotations: [],
}
