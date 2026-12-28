/**
 * Valence electrons and Lewis symbols, worked out from Z, for the bridge to Lewis-formúlur. The
 * book: ch. 6 (m68734) for valence and core electrons and for ions ("Rafeindaskipan jóna"), ch. 7
 * (m68739) for Lewis symbols.
 *
 * The configurations themselves come from the shared engine, which every game reads.
 */

import { elementAt } from '@shared/data/periodic-table';
import {
  atomConfig,
  fullText,
  ionConfig,
  shorthand,
  subshellText,
  superscript,
  type Subshell,
} from '@shared/engine/electrons';

export { atomConfig, fullText, ionConfig, shorthand, subshellText, type Subshell };

/** A transition metal has no main-group valence count. */
const isTransition = (z: number) => ['d', 'f'].includes(elementAt(z).block);

/**
 * Valence electrons of a main-group atom: those with the highest n (m68734). A filled d subshell
 * below them counts as core, so bromine has seven, not seventeen.
 */
export function valenceSubshells(z: number): Subshell[] {
  if (isTransition(z)) throw new Error(`Z = ${z} is a transition metal`);
  const atom = atomConfig(z);
  const highest = Math.max(...atom.map((s) => s.n));
  return atom.filter((s) => s.n === highest);
}

export function valenceElectrons(z: number): number {
  return valenceSubshells(z).reduce((sum, s) => sum + s.e, 0);
}

/** Dots on the four sides of a Lewis symbol, in the order top, right, bottom, left. */
export type Sides = readonly [number, number, number, number];

/**
 * A Lewis symbol's dots: one on each side before any side takes a second (m68739). So nitrogen
 * is a pair and three singles, never two pairs and a single.
 */
export function lewisSides(valence: number): Sides {
  if (!Number.isInteger(valence) || valence < 1 || valence > 8) {
    throw new Error(`a Lewis symbol has 1 to 8 dots, not ${valence}`);
  }
  const sides = [0, 0, 0, 0];
  for (let i = 0; i < valence; i++) sides[i % 4] += 1;
  return sides as unknown as Sides;
}

export const sameSides = (a: Sides, b: Sides) => a.every((n, i) => n === b[i]);

/** `Fe²⁺`, `O²⁻`, `Na⁺`. */
export function ionLabel(symbol: string, charge: number): string {
  if (charge === 0) return symbol;
  const size = Math.abs(charge) === 1 ? '' : String(Math.abs(charge));
  return `${symbol}${superscript(size + (charge > 0 ? '+' : '-'))}`;
}

/** How a Lewis symbol's dots read aloud: `5 punktar: eitt par og þrír stakir`. */
export function sidesLabel(sides: Sides): string {
  const total = sides.reduce((a, b) => a + b, 0);
  const pairs = sides.filter((n) => n === 2).length;
  const singles = sides.filter((n) => n === 1).length;
  const PAIRS = ['engin pör', 'eitt par', 'tvö pör', 'þrjú pör', 'fjögur pör'];
  const SINGLES = ['enginn stakur', 'einn stakur', 'tveir stakir', 'þrír stakir', 'fjórir stakir'];
  if (total === 1) return '1 punktur';
  const head = `${total} punktar`;
  if (pairs === 0) return `${head}, allir stakir`;
  if (singles === 0) return `${head}, ${PAIRS[pairs]}`;
  return `${head}: ${PAIRS[pairs]} og ${SINGLES[singles]}`;
}
