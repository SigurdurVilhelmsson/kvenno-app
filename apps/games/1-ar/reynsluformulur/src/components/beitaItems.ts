import { formatDecimal } from '@shared/utils';

import {
  COMBUSTION_ROUNDS,
  M_CO2,
  M_H2O,
  formulaText,
  solveCombustion,
  type CombustionProblem,
} from '../data/combustion';
import { ATOMIC_MASSES } from '../data/elements';
import { MOLECULAR_ROUNDS, type MolecularProblem } from '../data/problems';
import { deriveEmpirical, formatFormula } from '../engine/empirical';

/**
 * What part 3 asks, and what it says back: the four molecular formulas from a
 * measured molar mass, which the part counts, and the book's three combustion
 * analyses (`ch04/m68716`), which are Ítarefni since 2026-12-31 (Siggi's
 * ruling: EFNA2MH03 does not teach them). Nothing here draws anything.
 */

export type BeitaItem =
  | { kind: 'molecular'; id: string; problem: MolecularProblem }
  | { kind: 'combustion'; id: string; problem: CombustionProblem };

/** The problems part 3 counts, `N af 4 rétt`: one list for each round, and round again. */
export const BEITA_TAUGHT_ROUNDS: BeitaItem[][] = MOLECULAR_ROUNDS.map((problems) =>
  problems.map((problem) => ({ kind: 'molecular' as const, id: problem.id, problem }))
);

/** The Ítarefni problems, opened from the result and never counted. */
export const BEITA_EXTRAS_ROUNDS: BeitaItem[][] = COMBUSTION_ROUNDS.map((problems) =>
  problems.map((problem) => ({ kind: 'combustion' as const, id: problem.id, problem }))
);

/** What the first run poses. */
export const BEITA_TAUGHT = BEITA_TAUGHT_ROUNDS[0];
export const BEITA_EXTRAS = BEITA_EXTRAS_ROUNDS[0];

/** Under the result of both practices. */
export const OTHER_COMPOUNDS_NOTE = 'Ef þú æfir aftur færðu önnur efni.';

/** The worked example on the page part 3 opens with. No problem asks for it. */
export const EXAMPLE = (() => {
  const empirical = [
    { element: 'C' as const, subscript: 1 },
    { element: 'H' as const, subscript: 3 },
  ];
  const n = 2;
  const empiricalMass = empirical.reduce(
    (sum, { element, subscript }) => sum + ATOMIC_MASSES[element] * subscript,
    0
  );
  return {
    empirical: formatFormula(empirical),
    empiricalMass,
    molarMass: n * empiricalMass,
    n,
    molecular: formatFormula(empirical.map((e) => ({ ...e, subscript: e.subscript * n }))),
  };
})();

const fixed = (n: number, dp: number) => formatDecimal(n, dp);
const FIGURES = 3;
/** A number as it is printed: three significant figures, a trailing zero kept (`3,00`). */
const rounded = (n: number) => Number(n.toPrecision(FIGURES));
const sig = (n: number): string =>
  formatDecimal(rounded(n), Math.max(0, FIGURES - 1 - Math.floor(Math.log10(rounded(n)))));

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
    return 'n er alltaf heil tala. Deildu mælda mólmassanum með mólmassa reynsluformúlunnar.';
  }
  const built = formatFormula(
    problem.empirical.map((e) => ({ ...e, subscript: e.subscript * given }))
  );
  return `Með n = ${given} verður formúlan ${built} og mólmassinn ${fixed(problem.empiricalMass * given, 2)} g/mól. Mældi mólmassinn er ${fixed(problem.molarMass, 2)} g/mól.`;
}

/** The working, shown with a right answer and after a second wrong one. */
export function molecularWorking(problem: MolecularProblem): string {
  return [
    `Mólmassi reynsluformúlunnar er ${fixed(problem.empiricalMass, 2)} g/mól.`,
    `n = ${fixed(problem.molarMass, 2)} / ${fixed(problem.empiricalMass, 2)} = ${problem.n}.`,
    `Sameindaformúlan er ${problem.answer}.`,
    problem.context,
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Brunagreining: the student writes the formula as counts of C and H.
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
    'Þetta er reynsluformúlan. Mólmassinn er gefinn: deildu honum með mólmassa reynsluformúlunnar til að fá n.',
  'half-h':
    'Í hverri vatnssameind, H₂O, eru tvö vetnisatóm. Mólin af vetni eru því tvöfalt fleiri en mólin af vatni.',
  swapped: 'Þú víxlaðir tölunum. Kolefnið kemur úr CO₂ og vetnið úr H₂O.',
  wrong:
    'Taktu eitt skref í einu. Finndu fyrst grömmin af C og H í sýninu, síðan mólin og loks hlutfallið.',
};

/** What the sample gave, as the problem states it. */
export function combustionStatement(p: CombustionProblem): string {
  const u = p.unit;
  return [
    `Þegar ${sig(p.sample)} ${u} af efninu brenna myndast ${sig(p.co2)} ${u} af CO₂${
      p.h2o !== undefined ? ` og ${sig(p.h2o)} ${u} af H₂O` : ''
    }.`,
    p.h2o === undefined ? 'Það sem er ekki kolefni í sýninu er vetni.' : null,
    p.molarMass !== undefined ? `Mólmassi efnisins er ${fixed(p.molarMass, 2)} g/mól.` : null,
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * The working from the measured masses, one numbered step a line. Every number is worked out from
 * the numbers printed above it, so a student who follows it on a calculator gets what is shown.
 */
export function combustionSteps(p: CombustionProblem): string {
  const s = solveCombustion(p);
  const u = p.unit;
  const mol = u === 'mg' ? 'mmól' : 'mól';
  const [C, H] = [ATOMIC_MASSES.C, ATOMIC_MASSES.H];
  const massC = rounded(s.massC);
  // Hydrogen by difference has the decimals of the two masses it comes from.
  const massH = s.hByDifference ? Number((p.sample - massC).toFixed(2)) : rounded(s.massH);
  const massHText = s.hByDifference ? fixed(massH, 2) : sig(massH);
  const molC = rounded(massC / C);
  const molH = rounded(massH / H);
  const least = Math.min(molC, molH);
  const ratio = (moles: number) => formatDecimal(rounded(moles / least));
  const { multiplier } = s.derivation;
  const found = `${ratio(molC)} : ${ratio(molH)}`;
  const whole = `${s.empirical.C} : ${s.empirical.H}`;
  const steps = [
    `Massi C = ${sig(p.co2)} ${u} × ${fixed(C, 3)} / ${fixed(M_CO2, 3)} = ${sig(massC)} ${u}`,
    s.hByDifference
      ? `Massi H = ${sig(p.sample)} ${u} − ${sig(massC)} ${u} = ${massHText} ${u}`
      : `Massi H = ${sig(p.h2o!)} ${u} × 2 × ${fixed(H, 3)} / ${fixed(M_H2O, 3)} = ${massHText} ${u}`,
    `Mól C = ${sig(massC)} / ${fixed(C, 3)} = ${sig(molC)} ${mol}`,
    `Mól H = ${massHText} / ${fixed(H, 3)} = ${sig(molH)} ${mol}`,
    `Hlutfall C : H = ${found}${
      multiplier > 1
        ? ` og sinnum ${multiplier} er það ${whole}`
        : found === whole
          ? ''
          : ` ≈ ${whole}`
    }. Reynsluformúlan er ${formulaText(s.empirical)}.`,
  ];
  if (s.molecular) {
    const empiricalMass = s.empirical.C * C + s.empirical.H * H;
    steps.push(
      `n = ${fixed(p.molarMass!, 2)} / ${fixed(empiricalMass, 2)} = ${s.n}. Sameindaformúlan er ${formulaText(s.molecular)}.`
    );
  }
  return steps.map((step, i) => `${i + 1}. ${step}`).join('\n');
}
