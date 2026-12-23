/**
 * The chemistry behind Málmabekkurinn, the class lab Tilraun 3 as a bench.
 *
 * Nothing here is typed in as an answer. Whether a metal reacts comes from the
 * book's electrode potentials (`@shared/data/electrode-potentials`), and the
 * mass a group weighs out from the shared atomic masses. The worksheet's row of
 * metals is the lab's own, so it is kept as printed and a test holds its order
 * to the potentials.
 */
import { standardPotential, type Couple } from '@shared/data/electrode-potentials';
import { ATOMIC_MASSES, type ElementSymbol } from '@shared/data/elements';
import { formulaParts, molarMassOf } from '@shared/utils';

/** The worksheet's row, left to right as it prints it. `[H]` stands for hydrogen. */
export const SERIES = [
  'Li',
  'K',
  'Ba',
  'Ca',
  'Na',
  'Mg',
  'Al',
  'Zn',
  'Fe',
  'Sn',
  'Pb',
  '[H]',
  'Cu',
  'Ag',
  'Hg',
  'Au',
  'Pt',
] as const;

export type SeriesEntry = (typeof SERIES)[number];

/**
 * The couple the book's table gives for an entry of the row. Mercury and
 * platinum have no row in the transcribed table, so the bench never asks about
 * them: they are in the picture only because the worksheet prints them.
 */
export const COUPLES: Partial<Record<SeriesEntry, Couple>> = {
  Li: 'Li+/Li',
  K: 'K+/K',
  Ba: 'Ba2+/Ba',
  Ca: 'Ca2+/Ca',
  Na: 'Na+/Na',
  Mg: 'Mg2+/Mg',
  Al: 'Al3+/Al',
  Zn: 'Zn2+/Zn',
  Fe: 'Fe2+/Fe',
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
 * Whether the solid `metal` gives the ions of `ion` its electrons: it does
 * where the ion's couple has the higher reduction potential. On the worksheet
 * this is "the ion stands to the right of the metal in the row".
 */
export function reacts(metal: SeriesEntry, ion: SeriesEntry): boolean {
  return potentialOf(ion) > potentialOf(metal);
}

/** How far apart the two couples are, in volts: what drives the reaction. */
export function drive(metal: SeriesEntry, ion: SeriesEntry): number {
  return potentialOf(ion) - potentialOf(metal);
}

/** Whether `a` stands to the left of `b` in the worksheet's row. */
export function leftOf(a: SeriesEntry, b: SeriesEntry): boolean {
  return SERIES.indexOf(a) < SERIES.indexOf(b);
}

// ------------------------------------------------------------- the solution

/** The two salts of the lab. Each group makes up a solution of one of them. */
export type SaltId = 'bacl2' | 'cucl2';

/**
 * The salts as the worksheet and the equations write them, and as they are in
 * the solution: with no water of crystallisation.
 */
export const SALT_FORMULA: Record<SaltId, string> = {
  bacl2: 'BaCl₂',
  cucl2: 'CuCl₂',
};

/**
 * The salts as the jars on the shelf hold them, which is what the balance
 * weighs: both are dihydrates (Siggi, 2026-12-23; docs/REVIEW-QUEUE.md C43).
 * Kept in this one place, and every mass follows from it. The crystal water
 * goes into the solution, so a mole of the hydrate gives a mole of the salt.
 */
export const WEIGHED_FORMULA: Record<SaltId, string> = {
  bacl2: 'BaCl₂·2H₂O',
  cucl2: 'CuCl₂·2H₂O',
};

/** The solution of Tilraun 3: 100 mL of 0,1 M. */
export const VOLUME_ML = 100;
export const CONCENTRATION = 0.1;

export interface Atom {
  symbol: ElementSymbol;
  count: number;
  mass: number;
}

/** A part of the weighed formula: the salt itself, or its water with the number before it. */
export interface FormulaPart {
  formula: string;
  /** How many of the part one formula unit holds: 1 for the salt, 2 for its water. */
  times: number;
  atoms: Atom[];
}

/** The weighed formula part by part, each atom with its atomic mass, in the formula's order. */
export function partsOf(salt: SaltId): FormulaPart[] {
  return formulaParts(WEIGHED_FORMULA[salt]).map(({ formula, times, atoms }) => ({
    formula,
    times,
    atoms: atoms.map(({ symbol, count }) => ({ symbol, count, mass: ATOMIC_MASSES[symbol] })),
  }));
}

/** g/mól of the salt as weighed, from the shared atomic masses. */
export function molarMass(salt: SaltId): number {
  return molarMassOf(WEIGHED_FORMULA[salt]);
}

/** g/mól of the salt without its water: what a student gets who reads the worksheet's formula. */
export function dryMolarMass(salt: SaltId): number {
  return molarMassOf(SALT_FORMULA[salt]);
}

/** Mól of salt in the flask: n = c · V. */
export function molesNeeded(): number {
  return (CONCENTRATION * VOLUME_ML) / 1000;
}

/** Grams of the hydrate to weigh out: m = n · M. */
export function gramsNeeded(salt: SaltId): number {
  return molesNeeded() * molarMass(salt);
}
