import { deriveEmpirical, formatFormula, type Derivation } from '../engine/empirical';
import { ATOMIC_MASSES } from './elements';

/**
 * Brunagreining (combustion analysis), book ch04/m68716 — Siggi's Phase 4
 * ruling (2026-11-15) puts it here, in part 3. All the carbon in the burned
 * sample leaves as koldíoxíð and all the hydrogen as water, so their masses
 * give the masses of C and H, and the rest is the empirical table the game
 * already teaches. The book's three hydrocarbon problems; everything after the
 * measured masses is derived.
 */

export interface CombustionProblem {
  id: string;
  name: string;
  context: string;
  /** Sample and product masses as the book gives them, in `unit`. */
  unit: 'g' | 'mg';
  sample: number;
  co2: number;
  /** Absent where the book gives only CO₂: hydrogen is then the mass left over. */
  h2o?: number;
  /** A measured molar mass, where the book asks for the molecular formula too. */
  molarMass?: number;
}

const M_C = ATOMIC_MASSES.C!;
const M_H = ATOMIC_MASSES.H!;
const M_O = ATOMIC_MASSES.O!;
export const M_CO2 = M_C + 2 * M_O;
export const M_H2O = 2 * M_H + M_O;

export const COMBUSTION_PROBLEMS: CombustionProblem[] = [
  {
    id: 'polyetylen',
    name: 'Pólýetýlen',
    context: 'Plastið í matarpokum. Aðeins úr kolefni og vetni.',
    unit: 'g',
    sample: 0.00126,
    co2: 0.00394,
    h2o: 0.00161,
  },
  {
    id: 'polystyren',
    name: 'Pólýstýren',
    context: 'Efnið í frauðplasti. Aðeins úr kolefni og vetni.',
    unit: 'g',
    sample: 0.00215,
    co2: 0.00726,
    h2o: 0.00148,
  },
  {
    id: 'naftalen',
    name: 'Naftalen',
    context: 'Aðalefnið í mölkúlum. Aðeins úr kolefni og vetni.',
    unit: 'mg',
    sample: 3.0,
    co2: 10.3,
    molarMass: 128.17,
  },
];

/**
 * The masses that burning `sample` of a compound of C and H gives, to three figures, as the book
 * prints its own.
 */
function burnt(c: number, h: number, sample: number): { co2: number; h2o: number } {
  const moles = sample / (c * M_C + h * M_H);
  return {
    co2: Number((moles * c * M_CO2).toPrecision(3)),
    h2o: Number((((moles * h) / 2) * M_H2O).toPrecision(3)),
  };
}

/** The next run's three. Their masses are worked out from the formula. */
const SECOND_COMBUSTION_PROBLEMS: CombustionProblem[] = [
  {
    id: 'metan-bruni',
    name: 'Metan',
    context: 'Aðalefnið í jarðgasi. Aðeins úr kolefni og vetni.',
    unit: 'g',
    sample: 0.00215,
    ...burnt(1, 4, 0.00215),
  },
  {
    id: 'etan-bruni',
    name: 'Etan',
    context: 'Gas sem er líka í jarðgasi. Aðeins úr kolefni og vetni.',
    unit: 'g',
    sample: 0.00148,
    ...burnt(2, 6, 0.00148),
  },
  {
    id: 'butan-bruni',
    name: 'Bútan',
    context: 'Gasið í mörgum kveikjurum. Aðeins úr kolefni og vetni.',
    unit: 'mg',
    sample: 4,
    co2: burnt(4, 10, 4).co2,
    molarMass: 58.12,
  },
];

/** One set for each run, and round again. */
export const COMBUSTION_ROUNDS: CombustionProblem[][] = [
  COMBUSTION_PROBLEMS,
  SECOND_COMBUSTION_PROBLEMS,
];

export interface CombustionSolution {
  massC: number;
  massH: number;
  /** True where H is the sample's mass less the carbon's. */
  hByDifference: boolean;
  derivation: Derivation;
  empirical: { C: number; H: number };
  /** n and the molecular formula, where a molar mass is given. */
  n?: number;
  molecular?: { C: number; H: number };
}

export function solveCombustion(p: CombustionProblem): CombustionSolution {
  const massC = (p.co2 * M_C) / M_CO2;
  const hByDifference = p.h2o === undefined;
  const massH = hByDifference ? p.sample - massC : (p.h2o! * 2 * M_H) / M_H2O;
  const derivation = deriveEmpirical({ C: massC, H: massH }, { grams: true });
  const sub = (el: 'C' | 'H') => derivation.rows.find((r) => r.element === el)!.subscript;
  const empirical = { C: sub('C'), H: sub('H') };
  if (p.molarMass === undefined) return { massC, massH, hByDifference, derivation, empirical };
  const n = Math.round(p.molarMass / (empirical.C * M_C + empirical.H * M_H));
  return {
    massC,
    massH,
    hByDifference,
    derivation,
    empirical,
    n,
    molecular: { C: empirical.C * n, H: empirical.H * n },
  };
}

export const formulaText = (f: { C: number; H: number }): string =>
  formatFormula([
    { element: 'C', subscript: f.C },
    { element: 'H', subscript: f.H },
  ]);
