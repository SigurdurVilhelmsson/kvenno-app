/**
 * Fatty acids and the fats they make. An acid is its number of carbons and where its double
 * bonds are; its formula, its kind, its omega number and what hydrogen does to it are worked out
 * from that, and nothing of it is stored.
 */

export interface FattyAcid {
  id: string;
  name: string;
  /** Carbons in all, the one of the COOH group too. */
  carbons: number;
  /** The first carbon of each double bond, counted from the COOH group. */
  double: readonly number[];
  /** Double bonds are cis unless this says otherwise. */
  trans?: boolean;
  /**
   * Single bonds drawn with both neighbours on one side, which turns the end of a long bent chain
   * away from its head.
   */
  syn?: readonly number[];
  /** Melting point in °C, where the game uses it. */
  melts?: number;
}

/** The three acids of a fat, from the top of the drawing down. */
export type Fat = readonly [FattyAcid, FattyAcid, FattyAcid];

export type Kind = 'mettuð' | 'einómettuð' | 'fjölómettuð';

export const kindOf = ({ double }: FattyAcid): Kind =>
  double.length === 0 ? 'mettuð' : double.length === 1 ? 'einómettuð' : 'fjölómettuð';

/** The first double bond counted from the CH₃ end, or null where there is none. */
export const omegaOf = ({ carbons, double }: FattyAcid): number | null =>
  double.length === 0 ? null : carbons - Math.max(...double);

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
const written = (symbol: string, count: number) =>
  symbol + (count === 1 ? '' : [...String(count)].map((digit) => SUBSCRIPTS[+digit]).join(''));

const hydrogensIn = ({ carbons, double }: FattyAcid) => 2 * carbons - 2 * double.length;

export const acidFormula = (acid: FattyAcid): string =>
  written('C', acid.carbons) + written('H', hydrogensIn(acid)) + written('O', 2);

/** Glýseról, C₃H₈O₃, and three acids, less the three H₂O that leave as the bonds are made. */
export const fatFormula = (fat: Fat): string =>
  written('C', 3 + fat.reduce((sum, { carbons }) => sum + carbons, 0)) +
  written('H', 8 + fat.reduce((sum, acid) => sum + hydrogensIn(acid), 0) - 6) +
  written('O', 6);

/** H₂ molecules one molecule of the fat takes up until no double bond is left. */
export const hydrogenFor = (fat: Fat): number =>
  fat.reduce((sum, { double }) => sum + double.length, 0);

/** One ester bond takes one hydroxide ion, and a fat has three. */
export const ESTERS = 3;
