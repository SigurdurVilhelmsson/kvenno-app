/**
 * Whole redox equations in acid and base, by the half-reaction method (book ch. 17, m68821).
 *
 * A reaction is written as its two skeletons, `MnO₄⁻` to `Mn²⁺`, and nothing else is stored: the
 * numbers in each half, the two multipliers, the sum, what cancels and the form in base are all
 * worked out here from the formulas. Every one of them is checked for atoms and charge as it is
 * made, so a reaction this method cannot balance throws on import and never reaches a screen.
 */
import { parseFormula } from '@shared/utils/formula';

import { gcd, lcm } from '../utils/redox-balancing';

export const WATER = 'H₂O';
export const PROTON = 'H⁺';
export const HYDROXIDE = 'OH⁻';
export const ELECTRON = 'e⁻';

/** The substances the method adds, in the order an equation is written in. */
const ADDED = [WATER, PROTON, HYDROXIDE, ELECTRON] as const;

/** How many of each formula stand on one side. A substance that is not there has no entry. */
export type Side = Readonly<Record<string, number>>;
export interface Equation {
  readonly left: Side;
  readonly right: Side;
}
export type SideName = 'left' | 'right';

/** One half before it is balanced: the substance that changes, and what it becomes. */
export interface Skeleton {
  readonly from: string;
  readonly to: string;
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const WRITTEN_CHARGE = /([⁰¹²³⁴⁵⁶⁷⁸⁹]*)([⁺⁻])$/;

/** `SO₄²⁻` is −2, `Cl₂` is 0. */
export function chargeOf(formula: string): number {
  const written = formula.match(WRITTEN_CHARGE);
  if (!written) return 0;
  const size = [...written[1]].reduce((n, c) => n * 10 + SUPERSCRIPTS.indexOf(c), 0) || 1;
  return written[2] === '⁺' ? size : -size;
}

/** The atoms of one formula. An electron has none. */
export function atomsOf(formula: string): Readonly<Record<string, number>> {
  if (formula === ELECTRON) return {};
  return Object.fromEntries(
    parseFormula(formula.replace(WRITTEN_CHARGE, '')).map(({ symbol, count }) => [symbol, count])
  );
}

const sum = (side: Side, of: (formula: string) => number) =>
  Object.entries(side).reduce((total, [formula, n]) => total + n * of(formula), 0);

export const atomsOn = (side: Side, symbol: string) => sum(side, (f) => atomsOf(f)[symbol] ?? 0);
export const chargeOn = (side: Side) => sum(side, chargeOf);

/** One line of the count: an element, or the charge (`null`), on each side. */
export interface Count {
  symbol: string | null;
  left: number;
  right: number;
}

/**
 * What stands on each side, in the order the method takes them: the other elements, then O, then
 * H, then the charge. H is counted also where neither side has any, so that a table keeps its rows.
 */
export function countsOf({ left, right }: Equation): Count[] {
  const symbols = new Set(
    [...Object.keys(left), ...Object.keys(right)].flatMap((f) => Object.keys(atomsOf(f)))
  );
  const others = [...symbols].filter((s) => s !== 'O' && s !== 'H');
  return [
    ...[...others, 'O', 'H'].map((symbol) => ({
      symbol,
      left: atomsOn(left, symbol),
      right: atomsOn(right, symbol),
    })),
    { symbol: null, left: chargeOn(left), right: chargeOn(right) },
  ];
}

/** The first line that does not agree, in the method's order, or `null` when all do. */
export const firstMismatch = (equation: Equation): Count | null =>
  countsOf(equation).find((c) => c.left !== c.right) ?? null;

export const isBalanced = (equation: Equation) => firstMismatch(equation) === null;

/** What stands on both sides, and so is not yet cancelled. */
export const onBothSides = ({ left, right }: Equation): string[] =>
  Object.keys(left).filter((f) => left[f] > 0 && (right[f] ?? 0) > 0);

/** The largest number every coefficient can be divided by. */
export const commonFactor = ({ left, right }: Equation): number =>
  [...Object.values(left), ...Object.values(right)].filter((n) => n > 0).reduce(gcd, 0) || 1;

const without0 = (side: Side): Side =>
  Object.fromEntries(Object.entries(side).filter(([, n]) => n > 0));

export const add = (a: Equation, b: Equation): Equation => {
  const join = (x: Side, y: Side): Side => {
    const all: Record<string, number> = { ...x };
    for (const [f, n] of Object.entries(y)) all[f] = (all[f] ?? 0) + n;
    return all;
  };
  return { left: join(a.left, b.left), right: join(a.right, b.right) };
};

export const times = ({ left, right }: Equation, n: number): Equation => {
  const each = (side: Side): Side =>
    Object.fromEntries(Object.entries(side).map(([f, count]) => [f, count * n]));
  return { left: each(left), right: each(right) };
};

/** What stands on both sides taken away, as far as it reaches. */
export function cancel({ left, right }: Equation): Equation {
  const less = (side: Side, other: Side): Side =>
    without0(
      Object.fromEntries(Object.entries(side).map(([f, n]) => [f, n - Math.min(n, other[f] ?? 0)]))
    );
  return { left: less(left, right), right: less(right, left) };
}

function checked(equation: Equation, what: string): Equation {
  const off = firstMismatch(equation);
  if (off) {
    throw new RangeError(
      `${what}: ${off.symbol ?? 'charge'} is ${off.left} on the left and ${off.right} on the right`
    );
  }
  return equation;
}

/**
 * A half balanced as in acid: the element that is neither O nor H, then O with water, H with H⁺
 * and the charge with electrons. The skeleton must hold exactly one such element.
 */
export function balanceHalf({ from, to }: Skeleton): Equation {
  const main = Object.keys(atomsOf(from)).filter((s) => s !== 'O' && s !== 'H');
  const mainTo = Object.keys(atomsOf(to)).filter((s) => s !== 'O' && s !== 'H');
  if (main.length !== 1 || mainTo.length !== 1 || main[0] !== mainTo[0]) {
    throw new RangeError(`${from} → ${to}: not one element and the same on both sides`);
  }
  const has = atomsOf(from)[main[0]];
  const makes = atomsOf(to)[main[0]];
  const shared = lcm(has, makes);
  let half: Equation = { left: { [from]: shared / has }, right: { [to]: shared / makes } };
  /** Puts `n` of a substance where they are missing: the right for a positive number. */
  const put = (formula: string, n: number) => {
    if (n > 0) half = add(half, { left: {}, right: { [formula]: n } });
    if (n < 0) half = add(half, { left: { [formula]: -n }, right: {} });
  };
  put(WATER, atomsOn(half.left, 'O') - atomsOn(half.right, 'O'));
  put(PROTON, atomsOn(half.left, 'H') - atomsOn(half.right, 'H'));
  put(ELECTRON, chargeOn(half.right) - chargeOn(half.left));
  return checked(half, `${from} → ${to}`);
}

/** H⁺ and OH⁻ on the same side made into water, and then what stands on both sides cancelled. */
export function neutralise(equation: Equation): { made: Equation; cancelled: Equation } {
  const react = (side: Side): Side => {
    const pairs = Math.min(side[PROTON] ?? 0, side[HYDROXIDE] ?? 0);
    if (pairs === 0) return side;
    return without0({
      ...side,
      [PROTON]: side[PROTON] - pairs,
      [HYDROXIDE]: side[HYDROXIDE] - pairs,
      [WATER]: (side[WATER] ?? 0) + pairs,
    });
  };
  const made = { left: react(equation.left), right: react(equation.right) };
  return { made, cancelled: cancel(made) };
}

/** As in base: as many OH⁻ on both sides as there is H⁺ in the equation, and the rest follows. */
export function toBasic(equation: Equation): Equation {
  const added = {
    [HYDROXIDE]: (equation.left[PROTON] ?? 0) + (equation.right[PROTON] ?? 0),
  };
  return neutralise(add(equation, { left: added, right: added })).cancelled;
}

export interface Solved {
  oxidation: Equation;
  reduction: Equation;
  /** Electrons each half moves, once. */
  electrons: { oxidation: number; reduction: number };
  /** What each half is multiplied by. */
  times: { oxidation: number; reduction: number };
  /** The two halves added, the electrons and everything else on both sides cancelled. */
  acid: Equation;
  basic: Equation;
}

export function solve(oxidation: Skeleton, reduction: Skeleton): Solved {
  const ox = balanceHalf(oxidation);
  const red = balanceHalf(reduction);
  const given = ox.right[ELECTRON] ?? 0;
  const taken = red.left[ELECTRON] ?? 0;
  if (given === 0 || taken === 0) {
    throw new RangeError(`${oxidation.from}, ${reduction.from}: one half moves no electrons`);
  }
  const shared = lcm(given, taken);
  const by = { oxidation: shared / given, reduction: shared / taken };
  const acid = cancel(add(times(ox, by.oxidation), times(red, by.reduction)));
  if (commonFactor(acid) !== 1) {
    throw new RangeError(`${oxidation.from}, ${reduction.from}: the sum can be reduced`);
  }
  return {
    oxidation: ox,
    reduction: red,
    electrons: { oxidation: given, reduction: taken },
    times: by,
    acid: checked(acid, `${oxidation.from} + ${reduction.from}`),
    basic: checked(toBasic(acid), `${oxidation.from} + ${reduction.from} in base`),
  };
}

/** The element of a formula that the method starts on: the one that is neither O nor H. */
export const mainElement = (formula: string): string =>
  Object.keys(atomsOf(formula)).find((s) => s !== 'O' && s !== 'H')!;

/** The oxidation number of that element, with O at −2 and H at +1. */
export function oxidationNumber(formula: string): number {
  const atoms = atomsOf(formula);
  return (chargeOf(formula) + 2 * (atoms.O ?? 0) - (atoms.H ?? 0)) / atoms[mainElement(formula)];
}

const place = (formula: string) => ADDED.indexOf(formula as (typeof ADDED)[number]);

/** The substances of a side in the order they are written: its own first, then what was added. */
export const inOrder = (side: Side): [string, number][] =>
  Object.entries(side)
    .filter(([, n]) => n > 0)
    .sort(([a], [b]) => place(a) - place(b));

/** `5SO₂ + 2H₂O`. An empty side is written `0`, as arithmetic does. */
export const writeSide = (side: Side): string =>
  inOrder(side)
    .map(([formula, n]) => `${n === 1 ? '' : n}${formula}`)
    .join(' + ') || '0';

export const write = ({ left, right }: Equation): string =>
  `${writeSide(left)} → ${writeSide(right)}`;
