/**
 * Virk kjarnhleðsla: what is left of the nucleus's pull once the other electrons have screened
 * it, for an electron in the outermost shell. Worked out two ways from the configuration, never
 * stored per element.
 *
 * - `simpleCount`: protons minus core electrons, where every core electron screens one whole
 *   charge and the electrons in the same shell screen nothing.
 * - `slater`: Slater's rule as Brown's chapter 7 teaches it and the class works it: 0,35 for each
 *   other electron in the same shell, 0,85 for each in the next shell in, 1,00 for each further
 *   in. The electron itself is not counted.
 *
 * Slater's own rule treats d and f electrons apart, and 1s electrons too (0,30). Neither is
 * taught here, so `shells` refuses an atom whose outermost shell is the first one or which has
 * d electrons at all.
 */

import { elementAt, elementOf } from '@shared/data/periodic-table';
import { atomConfig, ionConfig, superscript } from '@shared/engine/electrons';

/** An atom, or an ion by its charge. */
export interface Species {
  symbol: string;
  charge: number;
}

export const atom = (symbol: string): Species => ({ symbol, charge: 0 });
export const ion = (symbol: string, charge: number): Species => ({ symbol, charge });

export const protons = (species: Species): number => elementOf(species.symbol).z;
export const electrons = (species: Species): number => protons(species) - species.charge;

const configOf = (species: Species) =>
  species.charge === 0 ? atomConfig(protons(species)) : ionConfig(protons(species), species.charge);

/** `Mg²⁺`, `Cl⁻`, `Na`. */
export function speciesText({ symbol, charge }: Species): string {
  if (charge === 0) return symbol;
  const size = Math.abs(charge) === 1 ? '' : String(Math.abs(charge));
  return symbol + superscript(size + (charge > 0 ? '+' : '-'));
}

export interface Shells {
  /** The outermost shell with electrons in it. */
  outer: number;
  /** All the electrons in it. */
  inOuter: number;
  /** The electrons in the shell inside that one. */
  inNext: number;
  /** All further in. */
  deeper: number;
}

export function shells(species: Species): Shells {
  const config = configOf(species);
  const outer = Math.max(...config.map((s) => s.n));
  if (outer < 2 || config.some((s) => s.l > 1)) {
    throw new Error(`${speciesText(species)}: the rule taught here does not cover it`);
  }
  const count = (inside: (n: number) => boolean) =>
    config.reduce((sum, s) => (inside(s.n) ? sum + s.e : sum), 0);
  return {
    outer,
    inOuter: count((n) => n === outer),
    inNext: count((n) => n === outer - 1),
    deeper: count((n) => n < outer - 1),
  };
}

export const coreElectrons = (species: Species): number => {
  const { inNext, deeper } = shells(species);
  return inNext + deeper;
};

/** Protons minus core electrons. */
export const simpleCount = (species: Species): number => protons(species) - coreElectrons(species);

/** How much each other electron screens, by where it is. */
export const SCREENS = { same: 0.35, next: 0.85, deeper: 1 } as const;

export interface Screening {
  /** Other electrons in the same shell: the electron itself is not one of them. */
  same: number;
  next: number;
  deeper: number;
}

export function screening(species: Species): Screening {
  const { inOuter, inNext, deeper } = shells(species);
  return { same: inOuter - 1, next: inNext, deeper };
}

const twoDecimals = (value: number) => Math.round(value * 100) / 100;

/** Skermunin S. */
export const screenedBy = ({ same, next, deeper }: Screening): number =>
  twoDecimals(same * SCREENS.same + next * SCREENS.next + deeper * SCREENS.deeper);

export const slater = (species: Species): number =>
  twoDecimals(protons(species) - screenedBy(screening(species)));

/** The elements the graph runs over: liþíum to argon. */
export const GRAPH_Z: readonly number[] = Array.from({ length: 16 }, (_, i) => i + 3);

export const atomOf = (z: number): Species => atom(elementAt(z).symbol);
