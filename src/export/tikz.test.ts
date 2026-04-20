import { describe, expect, it } from 'vitest'
import { tikzToString } from './tikz'
import { emptyDocument } from '../types/document'

describe('tikzToString — scaffold', () => {
  it('returns a standalone tikzpicture with inline styles', () => {
    const out = tikzToString(emptyDocument())
    expect(out).toMatch(/\\begin\{tikzpicture\}/)
    expect(out).toMatch(/\\end\{tikzpicture\}/)
    expect(out).toContain('tensor/.style')
    expect(out).toContain('tensor-label/.style')
    expect(out).toContain('bond/.style')
    expect(out).toContain('bond-thick/.style')
    expect(out).toContain('bond-dashed/.style')
    expect(out).toContain('bond-green/.style')
  })

  it('flips y-axis so pixel-down coords render as TikZ-up', () => {
    const out = tikzToString(emptyDocument())
    expect(out).toContain('y=-1pt')
    expect(out).toContain('x=1pt')
  })
})

describe('tikzToString — node rendering', () => {
  it('renders a circle node with \\filldraw ... circle', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({ id: 'n1', type: 'site', gridPos: { row: 0, col: 0 },
      label: 'a', labelPosition: 'outside-right' })
    const out = tikzToString(doc)
    expect(out).toContain('\\filldraw[tensor, fill=white] (0, 0) circle (10pt)')
    expect(out).toContain('\\node[tensor-label')
    expect(out).toContain('{a}')
  })

  it('renders a rect node with \\filldraw ... rectangle', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({ id: 'n1', type: 'edge-h', gridPos: { row: 0, col: 0 } })
    const out = tikzToString(doc)
    expect(out).toContain('\\filldraw[tensor, fill=white] (-14, -8) rectangle (14, 8)')
  })

  it('renders a triangle node with polygon points and cycle', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({
      id: 'n1', type: 'projector-up',
      size: { width: 24, height: 20 },
      gridPos: { row: 0, col: 0 },
    })
    const out = tikzToString(doc)
    expect(out).toContain('\\filldraw[tensor, fill=white]')
    expect(out).toContain('(0, -10) -- (-12, 10) -- (12, 10) -- cycle')
  })

  it('applies per-node fill color in TikZ HTML notation', () => {
    const doc = emptyDocument()
    doc.nodes.push({ id: 'n1', type: 'site', gridPos: { row: 0, col: 0 },
      color: '#ff0000' })
    const out = tikzToString(doc)
    expect(out).toContain('fill={HTML}{FF0000}')
  })
})

describe('tikzToString — bond rendering', () => {
  it('renders a closed bond with \\draw[bond] from src anchor to dst anchor', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({ id: 'a', type: 'corner', gridPos: { row: 0, col: 0 } })
    doc.nodes.push({ id: 'b', type: 'corner', gridPos: { row: 0, col: 2 } })
    doc.bonds.push({ id: 'e1', src: 'a', dst: 'b' })
    const out = tikzToString(doc)
    expect(out).toContain('\\draw[bond] (10, 0) -- (70, 0)')
  })

  it('maps bond style "thick" to bond-thick', () => {
    const doc = emptyDocument()
    doc.nodes.push({ id: 'a', type: 'site', gridPos: { row: 0, col: 0 } })
    doc.nodes.push({ id: 'b', type: 'site', gridPos: { row: 0, col: 1 } })
    doc.bonds.push({ id: 'e1', src: 'a', dst: 'b', style: 'thick' })
    const out = tikzToString(doc)
    expect(out).toContain('\\draw[bond-thick]')
  })

  it('maps "dashed" and "green" bond styles correctly', () => {
    const doc = emptyDocument()
    doc.nodes.push({ id: 'a', type: 'site', gridPos: { row: 0, col: 0 } })
    doc.nodes.push({ id: 'b', type: 'site', gridPos: { row: 0, col: 1 } })
    doc.nodes.push({ id: 'c', type: 'site', gridPos: { row: 1, col: 0 } })
    doc.bonds.push({ id: 'e1', src: 'a', dst: 'b', style: 'dashed' })
    doc.bonds.push({ id: 'e2', src: 'a', dst: 'c', style: 'green' })
    const out = tikzToString(doc)
    expect(out).toContain('\\draw[bond-dashed]')
    expect(out).toContain('\\draw[bond-green]')
  })

  it('renders an open bond from src anchor to dstPos', () => {
    const doc = emptyDocument()
    doc.canvas.gridSize = 40
    doc.nodes.push({ id: 'a', type: 'site', gridPos: { row: 0, col: 0 } })
    doc.bonds.push({ id: 'e1', src: 'a', dstPos: { x: 120, y: 0 } })
    const out = tikzToString(doc)
    expect(out).toContain('\\draw[bond] (10, 0) -- (120, 0)')
  })

  it('renders a bond label at the midpoint', () => {
    const doc = emptyDocument()
    doc.nodes.push({ id: 'a', type: 'site', gridPos: { row: 0, col: 0 } })
    doc.nodes.push({ id: 'b', type: 'site', gridPos: { row: 0, col: 2 } })
    doc.bonds.push({ id: 'e1', src: 'a', dst: 'b', label: 'χ' })
    const out = tikzToString(doc)
    expect(out).toContain('node[midway, above=1pt, font=\\footnotesize]')
    expect(out).toContain('{χ}')
  })
})

describe('tikzToString — escape in labels', () => {
  it('escapes a literal backslash as \\textbackslash{}', () => {
    const doc = emptyDocument()
    doc.nodes.push({ id: 'n1', type: 'site', gridPos: { row: 0, col: 0 }, label: 'a\\b' })
    const out = tikzToString(doc)
    expect(out).toContain('{a\\textbackslash{}b}')
    expect(out).not.toContain('\\textbackslash\\{\\}')
  })

  it('escapes caret and tilde', () => {
    const doc = emptyDocument()
    doc.nodes.push({ id: 'n1', type: 'site', gridPos: { row: 0, col: 0 }, label: 'a^2~3' })
    const out = tikzToString(doc)
    expect(out).toContain('\\^{}')
    expect(out).toContain('\\textasciitilde{}')
  })

  it('escapes the simple set: & % $ # _ { }', () => {
    const doc = emptyDocument()
    doc.nodes.push({
      id: 'n1', type: 'site', gridPos: { row: 0, col: 0 },
      label: '&%$#_{}',
    })
    const out = tikzToString(doc)
    expect(out).toContain('\\&\\%\\$\\#\\_\\{\\}')
  })
})
