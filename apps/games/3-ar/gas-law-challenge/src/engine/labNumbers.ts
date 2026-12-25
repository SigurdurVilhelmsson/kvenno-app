/**
 * Arithmetic every lab screen of this game shares: rounding as on paper, and a formula's
 * atoms with their masses as the class's table prints them.
 */
import { ATOMIC_MASSES, type ElementSymbol } from '@shared/data/elements';
import { parseFormula } from '@shared/utils';

/** Half-way values round up, as on paper; a float holds them a hair under. */
const NUDGE = 1 + 1e-12;
/** A value rounded to a number of decimals, half up. */
export const rounded = (value: number, decimals: number): number =>
  Number((value * NUDGE).toFixed(decimals));

/** An atomic mass as the class's table prints it: two decimals, three under 10 g/mól. */
export const atomDecimals = (mass: number): number => (mass < 10 ? 3 : 2);

export interface AtomCount {
  symbol: ElementSymbol;
  count: number;
  /** The atomic mass as the table prints it. */
  mass: number;
}

/** The atoms of a formula, each with its count and its mass from the table. */
export function atomsOf(formula: string): AtomCount[] {
  return parseFormula(formula).map(({ symbol, count }) => {
    const mass = ATOMIC_MASSES[symbol];
    return { symbol, count, mass: rounded(mass, atomDecimals(mass)) };
  });
}
