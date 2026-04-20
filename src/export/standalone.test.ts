import { describe, expect, it } from 'vitest'
import { tikzToStandalone } from './standalone'
import { tikzToString } from './tikz'
import { emptyDocument } from '../types/document'

describe('tikzToStandalone', () => {
  it('wraps a tikzpicture snippet in a standalone document', () => {
    const tikz = tikzToString(emptyDocument())
    const out = tikzToStandalone(tikz)
    expect(out).toMatch(/\\documentclass\[tikz,border=2pt\]\{standalone\}/)
    expect(out).toMatch(/\\usepackage\{tikz\}/)
    expect(out).toContain('\\begin{document}')
    expect(out).toContain('\\end{document}')
    expect(out).toContain(tikz)
  })
})
