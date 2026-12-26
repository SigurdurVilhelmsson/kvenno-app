/**
 * How the two calculating practices print a number. A student goes over a worked line with a
 * calculator, so a line is worked out from the numbers it prints: each step takes the rounded
 * value of the step before it (`worked-lines.test.ts`).
 */
import { printDecimal } from '@shared/utils';

export const round = (x: number, decimals: number): number =>
  Number(Math.abs(x).toFixed(decimals)) * Math.sign(x);

/** Decimals that three significant figures of `x` take: 2 for `1,65`, 0 for `304`. */
export const sig3Decimals = (x: number): number =>
  x === 0 ? 0 : Math.max(0, 2 - Math.floor(Math.log10(Math.abs(Number(x.toPrecision(3))))));

/** Three significant figures with a decimal comma, a last zero kept: `13,0`. */
export const sig3 = (x: number): string => printDecimal(x, sig3Decimals(x));

/** The number `sig3` prints. */
export const atSig3 = (x: number): number => round(x, sig3Decimals(x));

/** Decimals a given number is written with. */
export const decimalsOf = (x: number): number => (String(x).split('.')[1] ?? '').length;
