import { formatDecimal } from '@shared/utils';

import {
  COMBUSTION_PROBLEMS,
  M_CO2,
  M_H2O,
  formulaText,
  solveCombustion,
  type CombustionProblem,
} from '../data/combustion';
import { ATOMIC_MASSES } from '../data/elements';
import { MOLECULAR_PROBLEMS, type MolecularProblem } from '../data/problems';
import { deriveEmpirical, formatFormula } from '../engine/empirical';

/**
 * What Beita asks, and what it says back: the four molecular formulas from a
 * measured molar mass, then the book's three combustion analyses
 * (`ch04/m68716`, Siggi's Phase 4 ruling of 2026-11-15). `BeitaScreen` runs
 * them as one practice. Nothing here draws anything.
 */

export type BeitaItem =
  | { kind: 'molecular'; id: string; problem: MolecularProblem }
  | { kind: 'combustion'; id: string; problem: CombustionProblem };

export const BEITA_ITEMS: BeitaItem[] = [
  ...MOLECULAR_PROBLEMS.map((problem) => ({ kind: 'molecular' as const, id: problem.id, problem })),
  ...COMBUSTION_PROBLEMS.map((problem) => ({
    kind: 'combustion' as const,
    id: problem.id,
    problem,
  })),
];

const fixed = (n: number, dp: number) => formatDecimal(n, dp);
const sig = (n: number, figures = 3): string => formatDecimal(Number(n.toPrecision(figures)));

// ---------------------------------------------------------------------------
// Sameindaformúla: the student enters n.
// ---------------------------------------------------------------------------

export function judgeMolecular(problem: MolecularProblem, given: number): boolean {
  return Math.abs(given - problem.n) < 0.01;
}

/**
 * Said after a wrong n, without giving the right one. Only a whole n builds a
 * formula whose mass can be set against the measured one. A fractional n
 * builds none: rounding each subscript on its own can land back on the right
 * formula — 1,5 on HO rounds to H₂O₂ at exactly the measured mass — which this
 * line would then call wrong. A safe integer, not merely an integer: `1e21`
 * parses as a whole number, but it prints in exponent form, which the
 * subscript writer turns into "undefined".
 */
export function molecularHint(problem: MolecularProblem, given: number): string {
  if (!(Number.isSafeInteger(given) && given >= 1)) {
    return 'n er alltaf heil tala. Deildu mælda mólmassanum með massa reynsluformúlunnar.';
  }
  const built = formatFormula(
    problem.empirical.map((e) => ({ ...e, subscript: e.subscript * given }))
  );
  return `Þitt n gaf ${built}, sem hefur mólmassa ${fixed(problem.empiricalMass * given, 2)} g/mól — ekki þann sem var mældur.`;
}

/** The working, shown with a right answer and after a second wrong one. */
export function molecularWorking(problem: MolecularProblem): string {
  return [
    `Massi reynsluformúlunnar er ${fixed(problem.empiricalMass, 2)} g/mól. n = ${fixed(problem.molarMass, 2)} ÷ ${fixed(problem.empiricalMass, 2)} = ${problem.n}.`,
    `Sameindaformúlan er ${problem.answer}.`,
    problem.context,
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Brunaefnagreining: the student writes the formula as counts of C and H.
// ---------------------------------------------------------------------------

/** What a student gets by forgetting that each H₂O carries two H atoms. */
function halfHydrogen(p: CombustionProblem): { C: number; H: number } | null {
  if (p.h2o === undefined) return null;
  const s = solveCombustion(p);
  try {
    const d = deriveEmpirical({ C: s.massC, H: s.massH / 2 }, { grams: true });
    const sub = (el: 'C' | 'H') => d.rows.find((r) => r.element === el)!.subscript;
    return { C: sub('C'), H: sub('H') };
  } catch {
    return null;
  }
}

export type CombustionVerdict = 'right' | 'empirical' | 'half-h' | 'swapped' | 'wrong';

export function judgeCombustion(p: CombustionProblem, c: number, h: number): CombustionVerdict {
  const s = solveCombustion(p);
  const target = s.molecular ?? s.empirical;
  if (c === target.C && h === target.H) return 'right';
  if (s.molecular && c === s.empirical.C && h === s.empirical.H) return 'empirical';
  const half = halfHydrogen(p);
  if (half && c === half.C && h === half.H) return 'half-h';
  if (c === target.H && h === target.C && target.C !== target.H) return 'swapped';
  return 'wrong';
}

/** What went wrong, where the answer shows it. None of them gives the formula. */
export const COMBUSTION_MESSAGES: Record<Exclude<CombustionVerdict, 'right'>, string> = {
  empirical:
    'Þetta er reynsluformúlan. Mólmassinn er gefinn: deildu honum með massa reynsluformúlunnar til að fá n.',
  'half-h':
    'Hver vatnssameind, H₂O, ber tvær vetnisfrumeindir, svo mól af vetni eru tvöföld mól af vatni.',
  swapped: 'Þú víxlaðir tölunum. Kolefnið kemur úr CO₂ og vetnið úr H₂O.',
  wrong: 'Farðu skref fyrir skref: massi C og H, síðan mól, síðan hlutfall.',
};

/** What the sample gave, as the problem states it. */
export function combustionStatement(p: CombustionProblem): string {
  const u = p.unit;
  return [
    `${sig(p.sample, 4)} ${u} sýnis gefa ${sig(p.co2)} ${u} af CO₂${
      p.h2o !== undefined ? ` og ${sig(p.h2o)} ${u} af H₂O` : ''
    }.`,
    p.h2o === undefined ? 'Vetnið er það sem eftir er af massa sýnisins.' : null,
    p.molarMass !== undefined ? `Mólmassi efnisins er um ${sig(p.molarMass, 5)} g/mól.` : null,
  ]
    .filter(Boolean)
    .join(' ');
}

/** The working from the measured masses, one numbered step a line. */
export function combustionSteps(p: CombustionProblem): string {
  const s = solveCombustion(p);
  const u = p.unit;
  const molC = s.massC / ATOMIC_MASSES.C!;
  const molH = s.massH / ATOMIC_MASSES.H!;
  const steps = [
    `Massi C = ${sig(p.co2)} ${u} × ${sig(ATOMIC_MASSES.C!, 5)} / ${sig(M_CO2, 5)} = ${sig(s.massC)} ${u}`,
    s.hByDifference
      ? `Massi H = ${sig(p.sample, 4)} − ${sig(s.massC)} = ${sig(s.massH)} ${u}`
      : `Massi H = ${sig(p.h2o!)} ${u} × 2 × ${sig(ATOMIC_MASSES.H!, 4)} / ${sig(M_H2O, 5)} = ${sig(s.massH)} ${u}`,
    `Mólhlutfall H : C = ${sig(molH)} : ${sig(molC)} = ${sig(molH / molC)} : 1, svo reynsluformúlan er ${formulaText(s.empirical)}.`,
  ];
  if (s.molecular) {
    steps.push(
      `n = ${sig(p.molarMass!, 5)} ÷ ${sig(
        s.empirical.C * ATOMIC_MASSES.C! + s.empirical.H * ATOMIC_MASSES.H!,
        4
      )} ≈ ${s.n}, svo sameindaformúlan er ${formulaText(s.molecular)}.`
    );
  }
  return steps.map((step, i) => `${i + 1}. ${step}`).join('\n');
}
