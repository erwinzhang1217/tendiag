#!/usr/bin/env bash
set -euo pipefail

# Compile the shipped CTMRG 3×3 fixture through pdflatex to verify that
# the TikZ output is valid LaTeX. Used by CI and can be run locally.

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

cd "$ROOT"

./node_modules/.bin/tsx scripts/emit-fixture-tikz.ts > "$TMP/fixture.tex"

if [ ! -s "$TMP/fixture.tex" ]; then
  echo "compile-tikz: empty TikZ output"
  exit 1
fi

cd "$TMP"
echo "compile-tikz: running pdflatex on $TMP/fixture.tex"
pdflatex -interaction=nonstopmode -halt-on-error fixture.tex > pdflatex.log 2>&1 || {
  echo "compile-tikz: pdflatex failed"
  tail -40 pdflatex.log
  exit 1
}

if [ ! -f "$TMP/fixture.pdf" ]; then
  echo "compile-tikz: no PDF produced"
  exit 1
fi

echo "compile-tikz: OK"
