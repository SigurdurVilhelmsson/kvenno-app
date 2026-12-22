// Level 2: Henderson-Hasselbalch Calculations
// Students apply the formula to calculate ratios and masses

import { solveBuffer } from '../engine/buffer';
import type { BufferProblem } from '../types';
import { BUFFER_PROBLEMS } from './problems';

/** The three steps of a Stig 2 puzzle, in order. */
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
 * itself, once the answer is out. A hint may quote what an earlier step found.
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
  /** The first hint of the first step, naming the system. May quote the problem's pKa. */
  topicIs: (problem: BufferProblem) => string;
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
  const ratio = fmt(r.ratio, 2);
  const totalMoles = problem.totalConcentration * problem.volume;

  const side = diff > 0 ? 'hærra' : diff < 0 ? 'lægra' : null;
  const stepHints: Record<Level2Step, string[]> = {
    stefna: [source.topicIs(problem), `Berðu markmiðs-pH (${pH}) saman við pKa (${pKa}).`],
    hlutfall: [
      side
        ? `Markmiðs-pH er ${side} en pKa, svo hlutfallið á að vera ${diff > 0 ? 'stærra' : 'minna'} en 1.`
        : 'Markmiðs-pH er jafnt pKa, svo veldisvísirinn er 0.',
      `Notaðu 10ˣ á reiknivélinni: 10^(${signed(diff)}).`,
    ],
    massi: [
      `Heildarmól = ${fmt(problem.totalConcentration, 3)} M × ${fmt(problem.volume, 1)} L = ` +
        `${fmt(totalMoles, 4)} mól.`,
      `Mól sýru = heildarmól / (1 + hlutfall) = ${fmt(totalMoles, 4)} / (1 + ${ratio}). ` +
        'Mól basa eru afgangurinn.',
      `Massi = mól × mólmassi: ${fmt(problem.acidMolarMass, 2)} g/mól fyrir sýruna og ` +
        `${fmt(problem.baseMolarMass, 2)} g/mól fyrir basann.`,
    ],
  };

  const where = diff > 0 ? 'yfir' : diff < 0 ? 'undir' : 'jafnt';
  const offset =
    diff === 0
      ? `pH ${pH} er jafnt pKa`
      : `pH ${pH} er ${fmt(Math.abs(diff), 2)} einingum ${where} pKa (${pKa})`;
  const explanationIs =
    `${offset}, svo hlutfallið [Basi]/[Sýra] = 10^(${signed(diff)}) ≈ ${ratio}. ` + source.noteIs;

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
    taskIs: 'Búðu til fosfatstuðpúða við blóð-pH (7,40) úr NaH₂PO₄ og Na₂HPO₄.',
    ratioTolerance: 0.1,
    massTolerance: 0.05,
    topicIs: () => 'Þetta snýst um Henderson-Hasselbalch jöfnuna: pH = pKa + log([Basi]/[Sýra]).',
    noteIs:
      'Þetta er pH blóðs. Inni í frumum, þar sem fosfat er helsti stuðpúðinn, er pH nálægt þessu.',
  },
  {
    id: 2,
    problemId: 14, // Acetate pH 5.00
    taskIs: 'Búðu til asetatstuðpúða við pH 5,00 úr ediksýru og natríumasetati.',
    ratioTolerance: 0.1,
    massTolerance: 0.05,
    topicIs: (p) =>
      `Asetatstuðpúði notar Henderson-Hasselbalch jöfnuna með pKa = ${fmt(p.pKa, 2)}.`,
    noteIs: 'Þetta þýðir næstum tvöfalt meira af basa en sýru.',
  },
  {
    // Was problem 17, ammonium chloride and ammonia, until 2026-11-14: it asked
    // for a mass of NH₃, a gas, to weigh out. Both carbonate salts are solids.
    id: 3,
    problemId: 12, // Carbonate pH 9.80
    taskIs: 'Búðu til karbónatstuðpúða við pH 9,80 úr NaHCO₃ og Na₂CO₃.',
    ratioTolerance: 0.1,
    massTolerance: 0.05,
    topicIs: (p) =>
      `Í karbónatstuðpúða er sýran HCO₃⁻ (úr NaHCO₃) og basinn CO₃²⁻ (úr Na₂CO₃), pKa = ${fmt(p.pKa, 2)}.`,
    noteIs: 'pH er undir pKa, svo meira þarf af sýruforminu en basaforminu.',
  },
  {
    id: 5,
    problemId: 19, // Formic acid pH 4.00
    taskIs: 'Búðu til maurasýrustuðpúða við pH 4,00.',
    ratioTolerance: 0.1,
    massTolerance: 0.05,
    topicIs: (p) => `Maurasýra (HCOOH) hefur pKa = ${fmt(p.pKa, 2)}, lægra en ediksýra.`,
    noteIs: 'Maurasýra er einfaldasta karboxýlsýran (HCOOH).',
  },
  {
    id: 6,
    problemId: 21, // Phosphate pH 7.00
    taskIs: 'Búðu til fosfatstuðpúða við pH 7,00 (hlutlaust).',
    ratioTolerance: 0.1,
    massTolerance: 0.05,
    topicIs: (p) => `Í fosfatstuðpúða er sýran H₂PO₄⁻ og basinn HPO₄²⁻, pKa = ${fmt(p.pKa, 2)}.`,
    noteIs: 'Þetta þýðir um 60 % meira af sýru en basa.',
  },
];

export const LEVEL2_PUZZLES: Level2Puzzle[] = SOURCES.map(build);
