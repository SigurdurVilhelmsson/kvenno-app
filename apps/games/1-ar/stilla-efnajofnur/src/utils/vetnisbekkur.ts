/**
 * The chemistry behind Vetnistilraunin, the class lab "Framleiðsla vetnis" as a bench.
 *
 * Nothing here is typed in as an answer. Whether a metal gives hydrogen in acid comes from
 * the book's electrode potentials (`@shared/data/electrode-potentials`), what a formula holds
 * from the shared formula reader, and the coefficients of the bench's two equations are found
 * by the game's own balance checker. The worksheet's row of metals is the lab's own, so it is
 * kept as printed and a test holds its order to the potentials.
 */
import { standardPotential, type Couple } from '@shared/data/electrode-potentials';
import { molarMassOf, parseFormula } from '@shared/utils';

import type { Molecule } from '../data/reactions';
import { checkBalance } from './balanceChecker';

/** The worksheet's row, left to right as it prints it. `[H]` stands for hydrogen. */
export const SERIES = [
  'Li',
  'K',
  'Ba',
  'Ca',
  'Na',
  'Mg',
  'Al',
  'Mn',
  'Zn',
  'Cr',
  'Fe',
  'Co',
  'Ni',
  'Sn',
  'Pb',
  '[H]',
  'Cu',
  'Hg',
  'Ag',
  'Au',
  'Pt',
] as const;

export type SeriesEntry = (typeof SERIES)[number];
export type Metal = Exclude<SeriesEntry, '[H]'>;

export const HYDROGEN: SeriesEntry = '[H]';

/**
 * The couple the book's table gives for an entry of the row. Mercury and platinum have no
 * row in the transcribed table, so the bench never asks about them: they are in the picture
 * only because the worksheet prints them.
 */
export const COUPLES: Partial<Record<SeriesEntry, Couple>> = {
  Li: 'Li+/Li',
  K: 'K+/K',
  Ba: 'Ba2+/Ba',
  Ca: 'Ca2+/Ca',
  Na: 'Na+/Na',
  Mg: 'Mg2+/Mg',
  Al: 'Al3+/Al',
  Mn: 'Mn2+/Mn',
  Zn: 'Zn2+/Zn',
  Cr: 'Cr3+/Cr',
  Fe: 'Fe2+/Fe',
  Co: 'Co2+/Co',
  Ni: 'Ni2+/Ni',
  Sn: 'Sn2+/Sn',
  Pb: 'Pb2+/Pb',
  '[H]': 'H+/H2',
  Cu: 'Cu2+/Cu',
  Ag: 'Ag+/Ag',
  Au: 'Au3+/Au',
};

function potentialOf(entry: SeriesEntry): number {
  const couple = COUPLES[entry];
  if (!couple) throw new Error(`The book's table has no electrode potential for ${entry}`);
  return standardPotential(couple);
}

/**
 * Whether the metal gives hydrogen in an acid: it does where H⁺ takes its electrons, which
 * is where the metal's couple has the lower reduction potential. On the worksheet this is
 * "the metal stands before hydrogen in the row".
 */
export function releasesHydrogen(metal: Metal): boolean {
  return potentialOf(metal) < potentialOf(HYDROGEN);
}

/** Whether the metal stands before hydrogen in the worksheet's row. */
export function beforeHydrogen(metal: Metal): boolean {
  return SERIES.indexOf(metal) < SERIES.indexOf(HYDROGEN);
}

// ------------------------------------------------------------ the equations

/** An equation as the bench is given it: the formulas of each side, and nothing else. */
export interface Skeleton {
  reactants: readonly string[];
  products: readonly string[];
}

/** The largest coefficient the game's steppers reach. */
const MAX_COEFFICIENT = 9;

function composition(formula: string): Record<string, number> {
  return Object.fromEntries(parseFormula(formula).map(({ symbol, count }) => [symbol, count]));
}

/** Every way to give `count` species a coefficient whose sum is `sum`. */
function* withSum(count: number, sum: number): Generator<number[]> {
  if (count === 1) {
    if (sum >= 1 && sum <= MAX_COEFFICIENT) yield [sum];
    return;
  }
  for (let first = 1; first <= Math.min(MAX_COEFFICIENT, sum - (count - 1)); first += 1) {
    for (const rest of withSum(count - 1, sum - first)) yield [first, ...rest];
  }
}

export interface BalancedEquation {
  reactants: Molecule[];
  products: Molecule[];
}

/**
 * The equation balanced in the lowest whole numbers, by the checker that grades the student.
 * Nobody types a coefficient, so the key cannot disagree with the grader; an equation the
 * steppers cannot balance throws on import instead of shipping.
 */
export function balance(skeleton: Skeleton): BalancedEquation {
  const side = (formulas: readonly string[]): Molecule[] =>
    formulas.map((formula) => ({ formula, elements: composition(formula), coefficient: 1 }));
  const reactants = side(skeleton.reactants);
  const products = side(skeleton.products);
  const count = reactants.length + products.length;
  for (let sum = count; sum <= count * MAX_COEFFICIENT; sum += 1) {
    for (const coefficients of withSum(count, sum)) {
      const left = coefficients.slice(0, reactants.length);
      const right = coefficients.slice(reactants.length);
      const result = checkBalance(reactants, products, left, right);
      if (result.isBalanced && result.isReduced) {
        return {
          reactants: reactants.map((molecule, i) => ({ ...molecule, coefficient: left[i] })),
          products: products.map((molecule, i) => ({ ...molecule, coefficient: right[i] })),
        };
      }
    }
  }
  throw new Error(
    `No coefficients up to ${MAX_COEFFICIENT} balance ${skeleton.reactants.join(' + ')} → ${skeleton.products.join(' + ')}`
  );
}

/** The acid of the lab as the worksheet has it: 2 M saltsýra over a piece of magnesium. */
export const ACID_MOLARITY = 2;

/** The reaction in tube A. */
export const IN_TUBE_A: Skeleton = { reactants: ['Mg', 'HCl'], products: ['MgCl₂', 'H₂'] };

/** What the match starts at the mouth of a tube of hydrogen. */
export const BURNING: Skeleton = { reactants: ['H₂', 'O₂'], products: ['H₂O'] };

/** An equation written out with its coefficients, a 1 left unwritten. */
export function written(equation: BalancedEquation): string {
  const side = (molecules: Molecule[]) =>
    molecules
      .map(({ formula, coefficient }) => (coefficient > 1 ? `${coefficient} ${formula}` : formula))
      .join(' + ');
  return `${side(equation.reactants)} → ${side(equation.products)}`;
}

/** The coefficients in the order they stand in the equation. */
export function coefficientsOf(equation: BalancedEquation): number[] {
  return [...equation.reactants, ...equation.products].map((molecule) => molecule.coefficient);
}

// ------------------------------------------------------------------ the ions

/**
 * The charge of the ion a metal of the row forms in acid, read off its couple in the book's
 * table: `Mg2+/Mg` gives 2.
 */
export function ionCharge(metal: Metal): number {
  const match = COUPLES[metal]?.match(/^[A-Z][a-z]?(\d*)\+\//);
  if (!match) throw new Error(`The book's table has no ion for ${metal}`);
  return match[1] === '' ? 1 : Number(match[1]);
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** An ion as it is written: Mg²⁺, Cl⁻. A charge of one shows its sign alone. */
export function ionText(symbol: string, charge: number): string {
  const size = Math.abs(charge);
  const digits =
    size === 1
      ? ''
      : String(size)
          .split('')
          .map((digit) => SUPERSCRIPTS[Number(digit)])
          .join('');
  return `${symbol}${digits}${charge > 0 ? '⁺' : '⁻'}`;
}

export interface Ion {
  symbol: string;
  charge: number;
  /** How many of it one formula unit holds. */
  count: number;
}

/** The metal of the lab and the salt it leaves in tube A, as the equation writes them. */
export const LAB_METAL: Metal = 'Mg';
export const SALT = IN_TUBE_A.products[0];

/**
 * The ions of the salt. The metal's charge is the book's, and the other ion's follows from the
 * formula being neutral, so a salt whose formula does not fit the metal's ion throws on import.
 */
export function saltIons(): { cation: Ion; anion: Ion } {
  const parts = parseFormula(SALT);
  const metal = parts.find((part) => part.symbol === LAB_METAL);
  const other = parts.find((part) => part.symbol !== LAB_METAL);
  if (!metal || !other || parts.length !== 2) {
    throw new Error(`${SALT} is not a salt of ${LAB_METAL} and one other element`);
  }
  const charge = ionCharge(LAB_METAL);
  const anionCharge = -(charge * metal.count) / other.count;
  if (!Number.isInteger(anionCharge)) {
    throw new Error(`${SALT} is not neutral with ${ionText(LAB_METAL, charge)}`);
  }
  return {
    cation: { symbol: LAB_METAL, charge, count: metal.count },
    anion: { symbol: other.symbol, charge: anionCharge, count: other.count },
  };
}

// ------------------------------------------------------- lighter than the air

/** The gas the lab makes, and the gas there is most of in the air it rises through. */
export const LAB_GAS = IN_TUBE_A.products[1];
export const MOST_OF_AIR = 'N₂';

/** How many times lighter a molecule of the lab's gas is than one of the air's main gas. */
export function timesLighterThanAir(): number {
  return molarMassOf(MOST_OF_AIR) / molarMassOf(LAB_GAS);
}
