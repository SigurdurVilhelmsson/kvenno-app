/**
 * How this game writes a number and a sum, in one place.
 *
 * **One constant, one spelling.** Until 2026-12-26 the same K stood as `0,64` in Nærmynd and
 * `6,4 × 10⁻¹` in part 2, and as `0,5`, `0,50` and `5,0 × 10⁻¹` on three pages of part 1, so a
 * student could not see that it was one number. A constant or a quotient is now a plain decimal
 * from 0,01 up to 1000 and a power of ten outside that range, on every screen.
 *
 * **A verdict shows its sum.** The lines under a verdict are built from the numbers the student
 * was given, as printed, so each follows from the line above it on a calculator
 * (`written.test.ts` works every one of them out again).
 */

import {
  activeProducts,
  activeReactants,
  CELSIUS_OFFSET,
  deltaNGas,
  kcToKp,
  R_GAS,
  type Amounts,
  type CoupledStep,
  type Reaction,
  type Species,
} from '@shared/engine/equilibrium';
import { formatDecimal, formatScientific, printDecimal } from '@shared/utils';

const DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** `3` as `³`, `−2` as `⁻²`; nothing for 1, as a coefficient of one is not written either. */
export function power(n: number): string {
  if (n === 1) return '';
  const digits = String(Math.abs(n))
    .split('')
    .map((d) => DIGITS[Number(d)])
    .join('');
  return n < 0 ? `⁻${digits}` : digits;
}

/** A number to so many significant figures: `0,64`, `160`, and `4,1 × 10⁻⁴` outside 0,01 to 1000. */
export function written(value: number, figures: number): string {
  if (value === 0) return '0';
  if (!Number.isFinite(value)) return '∞';
  const rounded = Number(value.toPrecision(figures));
  if (rounded < 0.01 || rounded >= 1000) return formatScientific(value, figures);
  return formatDecimal(rounded, Math.max(0, figures - 1 - Math.floor(Math.log10(rounded))));
}

/** The figures a stored number carries, two at the least: the book's constants have two or three. */
function figuresOf(value: number): number {
  const digits = value.toExponential().split('e')[0].replace('.', '').length;
  return Math.max(2, digits);
}

/** A number the student is handed, at the precision it was given: `0,50`, `0,0040`, `0,781`. */
export function given(value: number): string {
  if (value === 0) return '0';
  const figures = figuresOf(value);
  return value < 1000 && value >= 0.001
    ? formatDecimal(value, Math.max(0, figures - 1 - Math.floor(Math.log10(value))))
    : formatScientific(value, figures);
}

/** The constant of a reaction, written the same way wherever it stands. */
export function writtenK(value: number): string {
  return written(value, figuresOf(value));
}

/**
 * A right answer to a pair of fields that ask for a number and a power of ten: the power of ten
 * as the fields take it, after the plain number where there is one (`0,14 = 1,4 × 10⁻¹`). A
 * power of nought says why it changes nothing.
 */
export function writtenEntry(value: number, figures: number): string {
  const plain = written(value, figures);
  const scientific = formatScientific(value, figures);
  if (plain === scientific) return plain;
  return `${plain} = ${scientific}${scientific.endsWith('10⁰') ? ', því 10⁰ = 1' : ''}`;
}

/** `a / b`, with brackets round a product below the line and nothing for an empty one. */
function fraction(top: string[], bottom: string[]): { top: string; bottom: string | null } {
  return {
    top: top.length ? top.join(' · ') : '1',
    bottom: bottom.length === 0 ? null : bottom.length > 1 ? `(${bottom.join(' · ')})` : bottom[0],
  };
}

/**
 * Q worked out from a mixture, in pieces that each keep to one line (`Unbroken`):
 * `{Q = (0,0040 · 0,0040) /} {(0,020 · 0,020)} {= 0,0400}`.
 */
export function quotientLine(reaction: Reaction, amounts: Amounts, q: number): string {
  const term = (s: Species) => `${given(amounts[s.formula])}${power(s.coefficient)}`;
  const tops = activeProducts(reaction).map(term);
  const { top, bottom } = fraction(tops, activeReactants(reaction).map(term));
  const above = tops.length > 1 && bottom !== null ? `(${top})` : top;
  return `{Q = ${above}${bottom === null ? '' : ' /'}} ${bottom === null ? '' : `{${bottom}} `}{= ${written(q, 3)}}`;
}

/** Δn worked out from the equation: `Δn = 3 − 5 = −2`. */
export function deltaNLine(reaction: Reaction): string {
  const moles = (list: Species[]) =>
    list.filter((s) => s.phase === 'g').reduce((sum, s) => sum + s.coefficient, 0);
  return `Δn = ${moles(reaction.products)} − ${moles(reaction.reactants)} = ${printDecimal(deltaNGas(reaction))}`;
}

/** The temperature in kelvin: `T = 400 + 273,15 = 673,15 K`. */
export function kelvinLine(celsius: number): string {
  return `T = ${celsius} + ${formatDecimal(CELSIUS_OFFSET, 2)} = ${formatDecimal(celsius + CELSIUS_OFFSET, 2)} K`;
}

/** Kp worked out from the two lines above it: `Kp = 0,28 · (0,0821 · 1173,15)⁻² = 3,02 × 10⁻⁵`. */
export function kpLine(reaction: Reaction, kc: number, celsius: number): string {
  const deltaN = deltaNGas(reaction);
  const kelvin = formatDecimal(celsius + CELSIUS_OFFSET, 2);
  const exponent = deltaN === 0 ? '⁰' : power(deltaN);
  return `{Kp = ${writtenK(kc)} ·} {(${formatDecimal(R_GAS)} · ${kelvin})${exponent}} {= ${written(kcToKp(kc, deltaN, celsius), 3)}}`;
}

/** K carried through a route: `K = (1 / 0,50) · 50³ = 2,5 × 10⁵`. */
export function routeLine(route: CoupledStep[], result: number): string {
  const factor = (step: CoupledStep) => {
    const k = writtenK(step.reaction.constant!.value);
    const base = step.reversed ? `(1 / ${k})` : step.factor > 1 && k.includes('×') ? `(${k})` : k;
    return `${base}${power(step.factor)}`;
  };
  const terms = route.map(factor);
  const product =
    terms.length > 1 ? terms.join(' · ') : terms[0].replace(/^\((1 \/ [^)]*)\)$/, '$1');
  return `{K = ${product}} {= ${written(result, 2)}}`;
}

/** What stands at equilibrium, in x: `0,090 − x`, `2x`, `0,037 − x`. */
export function atEquilibrium(initial: number, coefficient: number, sign: '+' | '−'): string {
  const x = `${coefficient === 1 ? '' : coefficient}x`;
  return initial === 0 ? x : `${given(initial)} ${sign} ${x}`;
}

/**
 * The equation the last column of an ICE table gives: `{(2x)² /} {((0,10 − x) · (0,10 − x))}
 * {= 4,1 × 10⁻⁴}`. The student writes it in part 3 and sees it when the problem is done.
 */
export function equationInX(
  reaction: Reaction,
  initial: Amounts,
  k: number,
  backwards = false
): string {
  const term = (side: 'hvarfefni' | 'myndefni') => (s: Species) => {
    const sign = (side === 'myndefni') !== backwards ? '+' : '−';
    const inside = atEquilibrium(initial[s.formula] ?? 0, s.coefficient, sign);
    const n = power(s.coefficient);
    return inside === 'x' ? `x${n}` : `(${inside})${n}`;
  };
  const tops = activeProducts(reaction).map(term('myndefni'));
  const { top, bottom } = fraction(tops, activeReactants(reaction).map(term('hvarfefni')));
  return `{${top}${bottom === null ? '' : ' /'}} ${bottom === null ? '' : `{${bottom}} `}{= ${writtenK(k)}}`;
}
