// Level 3: Design Constraints with Stock Solutions
// Students work with pre-made stock solutions and calculate volumes

import { solveStockRecipe } from '../engine/buffer';
import { printedMoles, printedVolume } from '../engine/worked';
import type { BufferProblem } from '../types';
import { CALCULATOR_HINT, SPLIT_HINT } from './level2-puzzles';
import { BUFFER_PROBLEMS } from './problems';

/** The three steps of a part 3 puzzle, in order. */
export type Level3Step = 'hlutfall' | 'mol' | 'rummal';

/**
 * A Level 3 puzzle as the level renders it.
 *
 * **Every number in `stepHints` and `explanationIs` is derived, not written** —
 * the same arrangement `level2-puzzles.ts` has had since 2026-09-22. Until
 * 2026-09-23 this file stored `correctAcidVolume`, `correctBaseVolume` and
 * `correctWaterVolume` and typed every hint by hand. The ammonium puzzle had been
 * worked from pKa 9,25; when Appendix D moved it to 9,26 only the pKa in the
 * text changed, so its hints went on teaching `10^(0,25) = 1,78` for a
 * pH − pKa of 0,24, and the level graded volumes worked from the old ratio.
 * The prose below is authored; the numbers it quotes come from the same
 * `solveStockRecipe` the level grades with, so the two cannot disagree again.
 *
 * **The hints belong to a step and never give its answer** (2026-12-22), as in
 * part 2: the worked solution is printed by the level once the answer is out.
 */
export interface Level3Puzzle {
  id: number;
  problemId: number; // Reference to BUFFER_PROBLEMS
  taskIs: string; // Icelandic task description
  stockAcidConc: number; // Stock solution concentration for acid (M)
  stockBaseConc: number; // Stock solution concentration for base (M)
  targetVolume: number; // Target final volume (mL)
  targetConcentration: number; // Target buffer concentration (M)
  volumeTolerance: number; // Relative tolerance for volumes (e.g., 0.05 = +/-5%)
  /** Opened one at a time with "Vísbending", for the step being worked. */
  stepHints: Record<Level3Step, string[]>;
  explanationIs: string;
}

/** The numbers a puzzle's prose may quote, already written the way a student reads them. */
interface RecipeText {
  pH: string;
  /** |pH − pKa|. */
  absDiff: string;
  /** The ratio to three decimals, as the level prints it. */
  ratio: string;
  acidVolume: string;
  baseVolume: string;
}

/** What a puzzle's author writes: the inputs and the prose, never a computed number. */
type Level3PuzzleSource = Omit<Level3Puzzle, 'stepHints' | 'explanationIs'> & {
  explanationIs: (n: RecipeText) => string;
};

/** Icelandic decimal comma, which is what the answer fields accept. */
const fmt = (n: number, dp: number) => n.toFixed(dp).replace('.', ',');

function findProblem(id: number): BufferProblem {
  const problem = BUFFER_PROBLEMS.find((p) => p.id === id);
  if (!problem) throw new Error(`Level 3 puzzle points at missing problem ${id}`);
  return problem;
}

function build(source: Level3PuzzleSource): Level3Puzzle {
  const problem = findProblem(source.problemId);

  // The prose describes drawing an acid stock and a base stock and topping up
  // with water. A pH-adjustment problem (#25) starts from the acid alone and a
  // range question has no target pH, so neither can be described this way.
  if (problem.phAdjustment || problem.rangeQuestion) {
    throw new Error(
      `Level 3 puzzle ${source.id} points at problem ${problem.id}, which is not a ` +
        'two-stock recipe; its hints would need their own wording.'
    );
  }

  const r = solveStockRecipe(problem, source);
  const diff = problem.targetPH - problem.pKa;
  const print = printedMoles(r.ratio, r.totalMoles);
  const n: RecipeText = {
    pH: fmt(problem.targetPH, 2),
    absDiff: fmt(Math.abs(diff), 2),
    ratio: fmt(print.ratio, 3),
    acidVolume: fmt(printedVolume(print.acid, source.stockAcidConc), 1),
    baseVolume: fmt(printedVolume(print.base, source.stockBaseConc), 1),
  };

  const { explanationIs, ...inputs } = source;
  const side = diff > 0 ? 'hærra' : diff < 0 ? 'lægra' : null;
  const stepHints: Record<Level3Step, string[]> = {
    hlutfall: [
      'Fyrsta skrefið er eins og í 2. hluta: hlutfallið ræðst aðeins af pH og pKa, ekki af rúmmáli eða styrk.',
      side
        ? `Markmiðs-pH er ${side} en pKa, svo hlutfallið á að vera ${diff > 0 ? 'stærra' : 'minna'} en 1.`
        : 'Markmiðs-pH er jafnt pKa, svo veldisvísirinn er 0.',
      CALCULATOR_HINT,
    ],
    mol: [SPLIT_HINT],
    rummal: [
      'Deildu mólum hvors efnis með styrk þeirrar stofnlausnar sem efnið er tekið úr. Þá fæst rúmmálið í lítrum.',
      'Breyttu í millilítra: 1 L = 1000 mL.',
    ],
  };

  return { ...inputs, stepHints, explanationIs: explanationIs(n) };
}

const SOURCES: Level3PuzzleSource[] = [
  {
    id: 1,
    problemId: 11, // Phosphate pH 7.40 - Blood buffer
    taskIs: 'Búðu til 100 mL af fosfatstuðpúða með sama pH og blóð, 7,40, úr tveimur stofnlausnum.',
    stockAcidConc: 0.5, // 0.5 M NaH2PO4
    stockBaseConc: 0.5, // 0.5 M Na2HPO4
    targetVolume: 100, // 100 mL final
    targetConcentration: 0.1, // 0.1 M total
    volumeTolerance: 0.05,
    explanationIs: (n) =>
      `Báðar stofnlausnirnar hafa sama styrk. Þess vegna eru rúmmálin í sama hlutfalli og mólin: [Basi]/[Sýra] = ${n.ratio}.`,
  },
  {
    id: 2,
    problemId: 14, // Acetate pH 5.00
    taskIs: 'Búðu til 250 mL af asetatstuðpúða við pH 5,00 úr tveimur stofnlausnum.',
    stockAcidConc: 1.0, // 1.0 M acetic acid
    stockBaseConc: 1.0, // 1.0 M sodium acetate
    targetVolume: 250, // 250 mL final
    targetConcentration: 0.1,
    volumeTolerance: 0.05,
    explanationIs: (n) =>
      `Hlutfallið er ${n.ratio}, svo rúmmál basans, ${n.baseVolume} mL, er næstum tvöfalt rúmmál sýrunnar, ${n.acidVolume} mL.`,
  },
  {
    id: 4,
    problemId: 21, // Phosphate pH 7.00
    taskIs: 'Búðu til 500 mL af fosfatstuðpúða við hlutlaust pH, 7,00, úr tveimur stofnlausnum.',
    stockAcidConc: 1.0,
    stockBaseConc: 1.0,
    targetVolume: 500,
    targetConcentration: 0.05,
    volumeTolerance: 0.05,
    explanationIs: (n) =>
      `Við pH ${n.pH} er hlutfallið ${n.ratio}, minna en 1. Mól sýru eru þá um 60 % fleiri en mól basa.`,
  },
  {
    id: 5,
    problemId: 17, // Ammonia pH 9.50
    taskIs: 'Búðu til 200 mL af ammóníumstuðpúða við pH 9,50 úr tveimur stofnlausnum.',
    stockAcidConc: 2.0, // 2.0 M NH4Cl
    stockBaseConc: 2.0, // 2.0 M NH3
    targetVolume: 200,
    targetConcentration: 0.2,
    volumeTolerance: 0.05,
    explanationIs: (n) =>
      `Við pH ${n.pH} er hlutfallið ${n.ratio}. Mól NH₃ eru þá næstum tvöfalt fleiri en mól NH₄Cl.`,
  },
  {
    id: 6,
    problemId: 15, // Phosphate pH 6.80
    taskIs: 'Búðu til 1000 mL (1 L) af fosfatstuðpúða við pH 6,80 úr tveimur stofnlausnum.',
    stockAcidConc: 0.5,
    stockBaseConc: 0.5,
    targetVolume: 1000,
    targetConcentration: 0.1,
    volumeTolerance: 0.05,
    explanationIs: (n) =>
      `pH ${n.pH} er ${n.absDiff} lægra en pKa og hlutfallið er aðeins ${n.ratio}. Mól sýru eru þá um 2,5 sinnum fleiri en mól basa.`,
  },
];

/** The second time through: another pH, volume and stock in each. */
const AGAIN: Level3PuzzleSource[] = [
  {
    id: 11,
    problemId: 31, // Phosphate pH 7.60
    taskIs: 'Búðu til 200 mL af fosfatstuðpúða við pH 7,60 úr tveimur stofnlausnum.',
    stockAcidConc: 0.5,
    stockBaseConc: 0.5,
    targetVolume: 200,
    targetConcentration: 0.1,
    volumeTolerance: 0.05,
    explanationIs: (n) =>
      `Báðar stofnlausnirnar hafa sama styrk. Þess vegna eru rúmmálin í sama hlutfalli og mólin: [Basi]/[Sýra] = ${n.ratio}.`,
  },
  {
    id: 12,
    problemId: 32, // Acetate pH 4.50
    taskIs: 'Búðu til 500 mL af asetatstuðpúða við pH 4,50 úr tveimur stofnlausnum.',
    stockAcidConc: 1.0,
    stockBaseConc: 1.0,
    targetVolume: 500,
    targetConcentration: 0.1,
    volumeTolerance: 0.05,
    explanationIs: (n) =>
      `Hlutfallið er ${n.ratio}, minna en 1, svo rúmmál sýrunnar, ${n.acidVolume} mL, er meira en rúmmál basans, ${n.baseVolume} mL.`,
  },
  {
    id: 14,
    problemId: 35, // Phosphate pH 6.90
    taskIs: 'Búðu til 250 mL af fosfatstuðpúða við pH 6,90 úr tveimur stofnlausnum.',
    stockAcidConc: 0.5,
    stockBaseConc: 0.5,
    targetVolume: 250,
    targetConcentration: 0.1,
    volumeTolerance: 0.05,
    explanationIs: (n) =>
      `Við pH ${n.pH} er hlutfallið ${n.ratio}, minna en 1. Mól sýru eru þá um tvöfalt fleiri en mól basa.`,
  },
  {
    id: 15,
    problemId: 36, // Ammonia pH 9.00
    taskIs: 'Búðu til 150 mL af ammóníumstuðpúða við pH 9,00 úr tveimur stofnlausnum.',
    stockAcidConc: 1.0,
    stockBaseConc: 1.0,
    targetVolume: 150,
    targetConcentration: 0.2,
    volumeTolerance: 0.05,
    explanationIs: (n) =>
      `Við pH ${n.pH} er hlutfallið ${n.ratio}. Mól NH₄Cl eru þá næstum tvöfalt fleiri en mól NH₃.`,
  },
  {
    id: 16,
    problemId: 37, // Phosphate pH 7.80
    taskIs: 'Búðu til 500 mL af fosfatstuðpúða við pH 7,80 úr tveimur stofnlausnum.',
    stockAcidConc: 0.5,
    stockBaseConc: 0.5,
    targetVolume: 500,
    targetConcentration: 0.1,
    volumeTolerance: 0.05,
    explanationIs: (n) =>
      `pH ${n.pH} er ${n.absDiff} hærra en pKa og hlutfallið er ${n.ratio}. Mól basa eru þá um fjórum sinnum fleiri en mól sýru.`,
  },
];

/** What part 3 poses, the first time through and the next. */
export const LEVEL3_ROUNDS: Level3Puzzle[][] = [SOURCES, AGAIN].map((round) => round.map(build));
export const LEVEL3_PUZZLES: Level3Puzzle[] = LEVEL3_ROUNDS[0];
