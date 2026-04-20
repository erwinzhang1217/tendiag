/**
 * Wrap a tikzpicture string in a standalone LaTeX document that compiles
 * without any preamble work on the user's side.
 */
export function tikzToStandalone(tikz: string): string {
  return [
    '\\documentclass[tikz,border=2pt]{standalone}',
    '\\usepackage{tikz}',
    '\\usepackage{amsmath,amssymb}',
    '\\begin{document}',
    tikz,
    '\\end{document}',
    '',
  ].join('\n')
}
