// Helper for scripts/compile-tikz.sh. Emits the standalone .tex of the
// CTMRG 3×3 fixture to stdout. Run via tsx.
import { ctmrg3x3 } from '../src/fixtures/ctmrg-3x3'
import { tikzToString } from '../src/export/tikz'
import { tikzToStandalone } from '../src/export/standalone'

process.stdout.write(tikzToStandalone(tikzToString(ctmrg3x3)))
