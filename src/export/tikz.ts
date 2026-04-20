import type { Document, FreePos, Shape, Size } from '../types/document'
import { defaultShape, defaultSize } from '../types/document'
import { layout } from '../layout/engine'

const STYLE_PREAMBLE = `\\tikzset{
  tensor/.style={draw=black, line width=0.8pt},
  tensor-label/.style={font=\\itshape\\small},
  bond/.style={draw=black, line width=0.6pt},
  bond-thick/.style={draw=black, line width=1.2pt},
  bond-dashed/.style={draw=black, line width=0.6pt, dashed},
  bond-green/.style={draw=green!60!black, line width=0.8pt},
}`

/**
 * Render the document as a self-contained tikzpicture.
 *
 * The output uses pixel-equivalent coordinates with `x=1pt, y=-1pt` so our
 * internal y-down convention becomes TikZ's y-up render order. Consumers
 * can rescale by wrapping in `\scalebox` or adjusting the `x=` / `y=`
 * values per-figure.
 */
export function tikzToString(doc: Document): string {
  const g = layout(doc)
  const lines: string[] = []
  lines.push('\\begin{tikzpicture}[x=1pt, y=-1pt]')
  lines.push('  ' + STYLE_PREAMBLE.replace(/\n/g, '\n  '))

  for (const node of doc.nodes) {
    const center = g.nodes[node.id]
    if (!center) continue
    const shape: Shape = node.shape ?? defaultShape(node.type)
    const size: Size = node.size ?? defaultSize(node.type)
    const fill = tikzFill(node.color)
    lines.push('  ' + emitShape(shape, center, size, fill))
    if (node.label) {
      lines.push('  ' + emitLabel(center, size, node.label, node.labelPosition))
    }
  }

  for (const bond of doc.bonds) {
    const pts = g.bonds[bond.id]
    if (!pts || pts.length < 2) continue
    const styleKey = bondStyleKey(bond.style)
    const pathStr = pts.map(p => `(${p.x}, ${p.y})`).join(' -- ')
    const labelStr = bond.label
      ? ` node[midway, above=1pt, font=\\footnotesize] {${escapeLatex(bond.label)}}`
      : ''
    lines.push(`  \\draw[${styleKey}] ${pathStr}${labelStr};`)
  }

  lines.push('\\end{tikzpicture}')
  return lines.join('\n')
}

/** Emit `fill={HTML}{RRGGBB}` if a custom color is set, else `fill=white`. */
function tikzFill(color?: string): string {
  if (!color || color === 'white') return 'fill=white'
  const hex = normalizeHex(color)
  if (hex) return `fill={HTML}{${hex.toUpperCase()}}`
  return 'fill=white'
}

function normalizeHex(color: string): string | null {
  const m = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.exec(color.trim())
  if (!m) return null
  return m[1].length === 3
    ? m[1].split('').map(c => c + c).join('')
    : m[1]
}

function emitShape(shape: Shape, c: FreePos, size: Size, fill: string): string {
  const hw = size.width / 2
  const hh = size.height / 2
  switch (shape) {
    case 'circle':
      return `\\filldraw[tensor, ${fill}] (${c.x}, ${c.y}) circle (${hw}pt);`
    case 'rect':
      return `\\filldraw[tensor, ${fill}] (${c.x - hw}, ${c.y - hh}) rectangle (${c.x + hw}, ${c.y + hh});`
    case 'rounded-rect': {
      const r = Math.min(size.width, size.height) / 4
      return `\\filldraw[tensor, rounded corners=${r}pt, ${fill}] (${c.x - hw}, ${c.y - hh}) rectangle (${c.x + hw}, ${c.y + hh});`
    }
    default: {
      const pts = trianglePoints(shape, c, hw, hh)
      const joined = pts.map(p => `(${p.x}, ${p.y})`).join(' -- ')
      return `\\filldraw[tensor, ${fill}] ${joined} -- cycle;`
    }
  }
}

function trianglePoints(
  shape: 'triangle-up' | 'triangle-down' | 'triangle-left' | 'triangle-right',
  c: FreePos, hw: number, hh: number,
): FreePos[] {
  switch (shape) {
    case 'triangle-up':
      return [{ x: c.x, y: c.y - hh }, { x: c.x - hw, y: c.y + hh }, { x: c.x + hw, y: c.y + hh }]
    case 'triangle-down':
      return [{ x: c.x, y: c.y + hh }, { x: c.x - hw, y: c.y - hh }, { x: c.x + hw, y: c.y - hh }]
    case 'triangle-left':
      return [{ x: c.x - hw, y: c.y }, { x: c.x + hw, y: c.y - hh }, { x: c.x + hw, y: c.y + hh }]
    case 'triangle-right':
      return [{ x: c.x + hw, y: c.y }, { x: c.x - hw, y: c.y - hh }, { x: c.x - hw, y: c.y + hh }]
  }
}

function emitLabel(
  c: FreePos, size: Size, text: string, position?: string,
): string {
  const hw = size.width / 2
  const hh = size.height / 2
  const pad = 4
  let anchor = 'west'
  let pos = { x: c.x + hw + pad, y: c.y }
  switch (position) {
    case 'outside-top':    anchor = 'south'; pos = { x: c.x, y: c.y - hh - pad }; break
    case 'outside-bottom': anchor = 'north'; pos = { x: c.x, y: c.y + hh + pad }; break
    case 'outside-left':   anchor = 'east';  pos = { x: c.x - hw - pad, y: c.y }; break
    case 'outside-right':  anchor = 'west';  pos = { x: c.x + hw + pad, y: c.y }; break
    case 'inside':         anchor = 'center'; pos = c; break
  }
  return `\\node[tensor-label, anchor=${anchor}] at (${pos.x}, ${pos.y}) {${escapeLatex(text)}};`
}

function bondStyleKey(style?: string): string {
  switch (style) {
    case 'thick':  return 'bond-thick'
    case 'dashed': return 'bond-dashed'
    case 'green':  return 'bond-green'
    default:       return 'bond'
  }
}

/**
 * Escape the characters LaTeX treats specially. Uses sentinels so characters
 * introduced in one pass aren't re-escaped by later passes.
 */
function escapeLatex(s: string): string {
  const BACKSLASH = '\x00'
  const CARET = '\x01'
  const TILDE = '\x02'
  return s
    .replace(/\\/g, BACKSLASH)
    .replace(/\^/g, CARET)
    .replace(/~/g, TILDE)
    .replace(/([&%$#_{}])/g, '\\$1')
    .replace(new RegExp(BACKSLASH, 'g'), '\\textbackslash{}')
    .replace(new RegExp(CARET, 'g'), '\\^{}')
    .replace(new RegExp(TILDE, 'g'), '\\textasciitilde{}')
}
