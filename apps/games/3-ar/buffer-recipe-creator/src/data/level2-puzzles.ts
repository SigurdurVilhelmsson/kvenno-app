// Level 2: Henderson-Hasselbalch Calculations
// Students apply the formula to calculate ratios and masses

import { solveBuffer } from '../engine/buffer';
import { printedMoles } from '../engine/worked';
import type { BufferProblem } from '../types';
import { BUFFER_PROBLEMS } from './problems';

/** The three steps of a part 2 puzzle, in order. */
export type Level2Step = 'stefna' | 'hlutfall' | 'massi';

/**
 * A Level 2 puzzle as the level renders it.
 *
 * **Every number in `stepHints` and `explanationIs` is derived, not written.**
 * Until 2026-09-22 the hint tiers and the explanation were typed out by hand,
 * and they were never re-derived when `engine/buffer.ts` took over the grading
 * on 2026-09-19 or when Appendix D corrected ammonium's pKa to 9,26. So the
 * level graded against one set of numbers and handed out another: the worked
 * solution for the formate puzzle gave the ratio as 1,78 and the acid mass as
 * 2,58 g (the grader wants 1,82 and 1,63 g, and the acid and base moles were
 * swapped), the ammonium puzzle still taught pKa 9,25, and on three of the
 * five puzzles a student who copied the revealed solution was marked wrong.
 * Only the prose around the numbers is authored now; the numbers come from the
 * same `solveBuffer` the grader calls, so the two cannot disagree again.
 *
 * **The hints belong to a step and never give its answer** (2026-12-22,
 * `docs/game-ux-standard.md`). Until then a puzzle had four tiers for the whole
 * of it, the last of which was the worked solution; the level now prints that
 * itself, once the answer is out. Since 2026-12-27 none of them sets the
 * item's own numbers into a formula either, so every one is free: they say how
 * the step is worked, and the student does the arithmetic.
 */
export interface Level2Puzzle {
  id: number;
  problemId: number; // Reference to BUFFER_PROBLEMS
  taskIs: string; // Icelandic task description
  ratioTolerance: number; // Relative tolerance for ratio (e.g., 0.1 = ±10%)
  massTolerance: number; // Relative tolerance for mass (e.g., 0.05 = ±5%)
  /** Opened one at a time with "Vísbending", for the step being worked. */
  stepHints: Record<Level2Step, string[]>;
  explanationIs: string;
}

/** What a puzzle's author writes: the task and the prose, never a computed number. */
interface Level2PuzzleSource {
  id: number;
  problemId: number;
  taskIs: string;
  ratioTolerance: number;
  massTolerance: number;
  /** A sentence appended to the derived explanation — context, not arithmetic. */
  noteIs: string;
}

/** Icelandic decimal comma, which is what the answer fields accept. */
const fmt = (n: number, dp: number) => n.toFixed(dp).replace('.', ',');

/** A signed exponent the way the hints print it: 0,20 or −0,20. */
const signed = (n: number) => (n < 0 ? `−${fmt(-n, 2)}` : fmt(n, 2));

function findProblem(id: number): BufferProblem {
  const problem = BUFFER_PROBLEMS.find((p) => p.id === id);
  if (!problem) throw new Error(`Level 2 puzzle points at missing problem ${id}`);
  return problem;
}

/** Where the key for 10ˣ is, and what goes into it. Part 3 gives it too. */
export const CALCULATOR_HINT =
  'Á mörgum reiknivélum er 10ˣ slegið inn með SHIFT og log. Settu mismuninn pH − pKa þar inn, með formerki.';

/** How moles are split by a ratio, without a number of the item's. Part 3 gives it too. */
export const SPLIT_HINT =
  'Hlutfallið segir hve margir hlutar af basa koma á móti 1 hluta af sýru. Mól sýru = heildarmól ÷ (1 + hlutfall) og mól basa eru afgangurinn.';

function build(source: Level2PuzzleSource): Level2Puzzle {
  const problem = findProblem(source.problemId);

  // The sentences below describe mixing an acid and its conjugate base. A
  // pH-adjustment problem (#25) weighs out all the acid and adds NaOH, and a
  // range question has no target pH, so neither can be described this way.
  // No puzzle points at one today; refuse rather than print a false recipe.
  if (problem.phAdjustment || problem.rangeQuestion) {
    throw new Error(
      `Level 2 puzzle ${source.id} points at problem ${problem.id}, which is not a ` +
        'mix-two-salts recipe; its hints would need their own wording.'
    );
  }

  const r = solveBuffer(problem);
  const diff = problem.targetPH - problem.pKa;
  const pH = fmt(problem.targetPH, 2);
  const pKa = fmt(problem.pKa, 2);
  // To three decimals, as the level prints it.
  const ratio = fmt(printedMoles(r.ratio, problem.totalConcentration * problem.volume).ratio, 3);
  const [acidForm, baseForm] = problem.system.split(' / ');
  const from = (form: string, salt: string) => (form === salt ? form : `${form} (úr ${salt})`);

  const side = diff > 0 ? 'hærra' : diff < 0 ? 'lægra' : null;
  const stepHints: Record<Level2Step, string[]> = {
    stefna: [
      `Hér er sýran ${from(acidForm, problem.acidName)} og basinn ${from(baseForm, problem.baseName)}.`,
      `Berðu markmiðs-pH (${pH}) saman við pKa (${pKa}).`,
    ],
    hlutfall: [
      side
        ? `Markmiðs-pH er ${side} en pKa, svo hlutfallið á að vera ${diff > 0 ? 'stærra' : 'minna'} en 1.`
        : 'Markmiðs-pH er jafnt pKa, svo veldisvísirinn er 0.',
      CALCULATOR_HINT,
    ],
    massi: [
      'Heildarmól = heildarstyrkur × rúmmál í lítrum.',
      SPLIT_HINT,
      'Massi = mól × mólmassi. Mólmassi beggja efna stendur hér fyrir ofan.',
    ],
  };

  const offset =
    side === null
      ? `pH ${pH} er jafnt pKa`
      : `pH ${pH} er ${fmt(Math.abs(diff), 2)} ${side} en pKa (${pKa})`;
  const explanationIs =
    `${offset}, svo [Basi]/[Sýra] = 10^(${signed(diff)}) = ${ratio}. ` + source.noteIs;

  return {
    id: source.id,
    problemId: source.problemId,
    taskIs: source.taskIs,
    ratioTolerance: source.ratioTolerance,
    massTolerance: source.massTolerance,
    stepHints,
    explanationIs,
  };
}

const SOURCES: Level2PuzzleSource[] = [
  {
    id: 1,
    problemId: 11, // Phosphate pH 7.40 - Blood buffer
    taskIs: 'Búðu til fosfatstuðpúða með sama pH og blóð, 7,40, úr NaH₂PO₄ og Na₂HPO₄.',
    ratioTolerance: 0.1,
    massTolerance: 0.05,
    noteIs:
      'Þetta er pH blóðs. Inni í frumum, þar sem fosfat er helsti stuðpúðinn, er pH nálægt þessu.',
  },
  {
    id: 2,
    problemId: 14, // Acetate pH 5.00
    taskIs: 'Búðu til asetatstuðpúða við pH 5,00 úr ediksýru og natríumasetati.',
    ratioTolerance: 0.1,
    massTolerance: 0.05,
    noteIs: 'Mól basa eru þá næstum tvöfalt fleiri en mól sýru.',
  },
  {
    // Was problem 17, ammonium chloride and ammonia, until 2026-11-14: it asked
    // for a mass of NH₃, a gas, to weigh out. Both carbonate salts are solids.
    id: 3,
    problemId: 12, // Carbonate pH 9.80
    taskIs: 'Búðu til karbónatstuðpúða við pH 9,80 úr NaHCO₃ og Na₂CO₃.',
    ratioTolerance: 0.1,
    massTolerance: 0.05,
    noteIs: 'Hlutfallið er minna en 1, svo meira þarf af HCO₃⁻ en CO₃²⁻.',
  },
  {
    id: 5,
    problemId: 19, // Formic acid pH 4.00
    taskIs: 'Búðu til maurasýrustuðpúða við pH 4,00 úr maurasýru og natríumformati.',
    ratioTolerance: 0.1,
    massTolerance: 0.05,
    noteIs: 'Maurasýra er einfaldasta karboxýlsýran (HCOOH).',
  },
  {
    id: 6,
    problemId: 21, // Phosphate pH 7.00
    taskIs: 'Búðu til fosfatstuðpúða við hlutlaust pH, 7,00.',
    ratioTolerance: 0.1,
    massTolerance: 0.05,
    noteIs: 'Mól sýru eru þá um 60 % fleiri en mól basa.',
  },
];

/** The second time through: the same buffers at another pH, so each ratio is a new one. */
const AGAIN: Level2PuzzleSource[] = [
  {
    id: 11,
    problemId: 31, // Phosphate pH 7.60
    taskIs: 'Búðu til fosfatstuðpúða við pH 7,60 úr NaH₂PO₄ og Na₂HPO₄.',
    ratioTolerance: 0.1,
    massTolerance: 0.05,
    noteIs: 'Mól basa eru þá um 2,5 sinnum fleiri en mól sýru.',
  },
  {
    id: 12,
    problemId: 32, // Acetate pH 4.50
    taskIs: 'Búðu til asetatstuðpúða við pH 4,50 úr ediksýru og natríumasetati.',
    ratioTolerance: 0.1,
    massTolerance: 0.05,
    noteIs: 'Hlutfallið er minna en 1, svo meira þarf af ediksýru en natríumasetati.',
  },
  {
    id: 13,
    problemId: 33, // Carbonate pH 10.50
    taskIs: 'Búðu til karbónatstuðpúða við pH 10,50 úr NaHCO₃ og Na₂CO₃.',
    ratioTolerance: 0.1,
    massTolerance: 0.05,
    noteIs: 'Hlutfallið er stærra en 1, svo meira þarf af CO₃²⁻ en HCO₃⁻.',
  },
  {
    id: 15,
    problemId: 34, // Formic acid pH 3.50
    taskIs: 'Búðu til maurasýrustuðpúða við pH 3,50 úr maurasýru og natríumformati.',
    ratioTolerance: 0.1,
    massTolerance: 0.05,
    noteIs: 'Maurasýra er einfaldasta karboxýlsýran (HCOOH).',
  },
  {
    id: 16,
    problemId: 35, // Phosphate pH 6.90
    taskIs: 'Búðu til fosfatstuðpúða við pH 6,90.',
    ratioTolerance: 0.1,
    massTolerance: 0.05,
    noteIs: 'Mól sýru eru þá um tvöfalt fleiri en mól basa.',
  },
];

/** What part 2 poses, the first time through and the next. */
export const LEVEL2_ROUNDS: Level2Puzzle[][] = [SOURCES, AGAIN].map((round) => round.map(build));
export const LEVEL2_PUZZLES: Level2Puzzle[] = LEVEL2_ROUNDS[0];
