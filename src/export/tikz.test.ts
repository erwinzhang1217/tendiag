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
