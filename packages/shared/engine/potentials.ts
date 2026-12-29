import { ELECTRODE_POTENTIALS, standardPotential, type Couple } from '../data/electrode-potentials';
import { printDecimal } from '../utils';

/**
 * Electrode potentials as a student reads them: two decimals, a sign, and the couple's name. The
 * student calculates with the two decimals printed beside a task, so a key worked out for one
 * takes `E` and not the four decimals of the book's table.
 *
 * Shared by `3-ar/galvaniker` and `3-ar/rafgreining`.
 */

/** E° in volts with the two decimals the student works from. */
export const E = (couple: Couple): number => Math.round(standardPotential(couple) * 100) / 100;

/** `+0,34 V`, `−0,76 V`, `0,00 V`: a potential with its sign. */
export const volts = (value: number): string =>
  `${value > 0 ? '+' : ''}${printDecimal(value, 2)} V`;

/** `1,10 V`: what a meter shows, and a gap between two potentials. */
export const reads = (value: number, digits = 2): string => `${printDecimal(value, digits)} V`;

/** The first substance on one side of a half-reaction, without its count or its state. */
const leading = (side: string) =>
  side
    .split(' + ')[0]
    .replace(/^\d+/, '')
    .replace(/\((?:s|l|g|aq)\)$/, '');

/** A couple as it is written beside its E°, oxari first: `Fe²⁺/Fe`, `H⁺/H₂`. */
export const coupleText = (couple: Couple): string =>
  ELECTRODE_POTENTIALS[couple].halfReaction.split(' → ').map(leading).join('/');

/** `E° er −0,45 V fyrir Fe²⁺/Fe og −0,14 V fyrir Sn²⁺/Sn.` */
export const givenE = (...couples: Couple[]): string =>
  `E° er ${couples.map((c) => `{${volts(E(c))}} fyrir {${coupleText(c)}}`).join(' og ')}.`;

/** The highest E° first, as the table always stands. */
export const byPotential = (couples: readonly Couple[]): Couple[] =>
  [...couples].sort((a, b) => E(b) - E(a));
