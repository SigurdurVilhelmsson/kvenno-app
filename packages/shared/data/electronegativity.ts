/**
 * Pauling's electronegativities, from the Icelandic book's figure of them (`efnafraedi-2e`,
 * kafli 7, „Samgild tengi“, module m68738, the figure `CNX_Chem_07_02_ENTable`).
 *
 * **Why this file exists.** Two games reason from these numbers: `2-ar/lewis-structures` weighs
 * where a negative formal charge sits, and `2-ar/vsepr-geometry` draws a bond's moment with
 * a length in proportion to the difference. Each typing its own would be how two games come to
 * disagree about one bond, so the rows live here, as `elements.ts` holds the atomic masses.
 *
 * **The values are the book's, one decimal each, and not the newer two-decimal ones** (2,20 for
 * hydrogen, 2,55 for carbon, 3,44 for oxygen) that most tables print today. The book's own worked
 * differences are computed from these: H–Cl 0,9, Na–Cl 2,1, H–F 1,9, N–H 0,9, C–H 0,4,
 * Si–C 0,7 and Si–O 1,7, and its text gives flúor as 4,0. A test holds the rows to every one of
 * them.
 *
 * Only rows the platform uses, or that the book's differences need, are transcribed. Add a row
 * when a game needs one, read from the figure; do not add a value that is not in the book.
 */
export const ELECTRONEGATIVITY = {
  H: 2.1,
  Li: 1.0,
  Be: 1.5,
  B: 2.0,
  C: 2.5,
  N: 3.0,
  O: 3.5,
  F: 4.0,
  Na: 0.9,
  Mg: 1.2,
  Si: 1.8,
  P: 2.1,
  S: 2.5,
  Cl: 3.0,
  K: 0.8,
  Ca: 1.0,
  Br: 2.8,
  I: 2.5,
} as const;

export type ElectronegativeSymbol = keyof typeof ELECTRONEGATIVITY;

/** The book's value for an atom. Throws for one with no row, so nothing is reasoned from a guess. */
export function electronegativity(symbol: string): number {
  const value = (ELECTRONEGATIVITY as Record<string, number>)[symbol];
  if (value === undefined)
    throw new Error(`No electronegativity for ${symbol} in the book's table`);
  return value;
}

/**
 * The difference a bond's polarity is read from, ΔEN, to the one decimal the table carries
 * (3,5 − 2,1 is 1,4000000000000001 in binary).
 */
export function electronegativityDifference(a: string, b: string): number {
  return Math.round(Math.abs(electronegativity(a) - electronegativity(b)) * 10) / 10;
}
