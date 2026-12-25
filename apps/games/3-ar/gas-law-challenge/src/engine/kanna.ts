import { R } from '../types';
import { solveGasLaw } from '../utils/gas-calculations';

/**
 * The chamber of Kanna: a cylinder with a piston, a pump, a heater and a pressure gauge. The
 * student sets volume, amount and temperature and reads the pressure, which is the game's own
 * calculator's (`solveGasLaw`), so a reading here can never disagree with a level.
 */

export interface Setting {
  /** Volume, L. */
  V: number;
  /** Amount, mol. */
  n: number;
  /** Temperature, K. */
  T: number;
}

/** What the gauge shows, atm. */
export const pressureOf = ({ V, n, T }: Setting): number =>
  solveGasLaw(
    { V: { value: V, unit: 'L' }, n: { value: n, unit: 'mól' }, T: { value: T, unit: 'K' } },
    'P'
  );

/** The game's levels convert with K = °C + 273, so the chamber does too. */
export const KELVIN_OFFSET = 273;
export const celsiusOf = (kelvin: number): number => kelvin - KELVIN_OFFSET;

/** Each value is twice the one before it, so every pair of neighbours shows a doubling. */
export const VOLUMES = [10, 20, 40];
export const AMOUNTS = [0.5, 1, 2];
/** 27 °C. */
export const ROOM = 300;

/** Where the chamber stands when a page opens, and the first row of its log. */
export const START: Setting = { V: 20, n: 1, T: ROOM };

/** The syringe of the opening: air at 1 atm, pushed into half its volume. In mL. */
const SYRINGE = { from: 50, to: 25 };
const SYRINGE_AIR = (1 * (SYRINGE.from / 1000)) / (R * ROOM);
export const syringe = (which: 'from' | 'to') => ({
  millilitres: SYRINGE[which],
  P: pressureOf({ V: SYRINGE[which] / 1000, n: SYRINGE_AIR, T: ROOM }),
});

// --- the two rules at one temperature ---------------------------------------------------------

export type RuleId = 'V' | 'n';
export const RULE_IDS: RuleId[] = ['V', 'n'];
export type Effect = 'tvofaldast' | 'helmingast' | 'stendur';

const same = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9;
export const sameSetting = (a: Setting, b: Setting): boolean =>
  same(a.V, b.V) && same(a.n, b.n) && same(a.T, b.T);

/** What doubling one quantity alone does to the pressure. */
export function effectOf(rule: RuleId): Effect {
  const factor = pressureOf({ ...START, [rule]: START[rule] * 2 }) / pressureOf(START);
  if (same(factor, 2)) return 'tvofaldast';
  if (same(factor, 0.5)) return 'helmingast';
  return 'stendur';
}

/**
 * The two readings that show a rule: `rule` doubles from the first to the second and nothing
 * else changes. A pair in which something else changed too shows nothing, however well its
 * numbers happen to fit. Places in the log, counted from 0; null while the log holds no pair.
 */
export function pairFor(rule: RuleId, log: Setting[]): [number, number] | null {
  for (let i = 0; i < log.length; i++) {
    const j = log.findIndex((other) => sameSetting(other, { ...log[i], [rule]: log[i][rule] * 2 }));
    if (j >= 0) return [i, j];
  }
  return null;
}

/** Whether both quantities changed between a reading and the one before it. */
export const bothChanged = (before: Setting, after: Setting): boolean =>
  !same(before.V, after.V) && !same(before.n, after.n);

// --- the temperature --------------------------------------------------------------------------

/** −73, 27, 127, 227 and 327 °C, at a fixed volume and amount. */
export const TEMPERATURES = [200, 300, 400, 500, 600];
/** Readings the student takes beside the first before the line is drawn. */
export const HEAT_READINGS = 3;
export const heated = (T: number): Setting => ({ ...START, T });

// --- one number out of all four --------------------------------------------------------------

export type ExpressionId = 'margfeldi' | 'nidri' | 'fasti' | 'uppi';

/** What could be put together from the four quantities. One of them is always the same number. */
export const EXPRESSIONS: { id: ExpressionId; label: string; of: (s: Setting) => number }[] = [
  { id: 'margfeldi', label: 'P·V·n·T', of: (s) => pressureOf(s) * s.V * s.n * s.T },
  { id: 'nidri', label: 'P / (V·n·T)', of: (s) => pressureOf(s) / (s.V * s.n * s.T) },
  { id: 'fasti', label: 'P·V / (n·T)', of: (s) => (pressureOf(s) * s.V) / (s.n * s.T) },
  { id: 'uppi', label: 'P·n·T / V', of: (s) => (pressureOf(s) * s.n * s.T) / s.V },
];
export const constantOf = (s: Setting): number => EXPRESSIONS.find((e) => e.id === 'fasti')!.of(s);

/** The three readings the expression is chosen from. Every quantity changes among them. */
export const COMBINE_READINGS: Setting[] = [
  { V: 20, n: 1, T: 300 },
  { V: 10, n: 1, T: 600 },
  { V: 20, n: 2, T: 300 },
];

// --- every setting free ----------------------------------------------------------------------

export type GasId = 'He' | 'N₂' | 'CO₂';
export const GASES: GasId[] = ['He', 'N₂', 'CO₂'];
/** Warm enough that all three stay gases at every pressure the chamber reaches. */
export const FREE_TEMPERATURES = [300, 400, 600];

export interface FreeSetting extends Setting {
  gas: GasId;
}
export const FREE_START: FreeSetting = { ...START, gas: 'N₂' };

export type FreeQuantity = keyof FreeSetting;
export const FREE_QUANTITIES: FreeQuantity[] = ['gas', 'V', 'n', 'T'];

export const sameFree = (a: FreeSetting, b: FreeSetting): boolean =>
  a.gas === b.gas && sameSetting(a, b);

/** The quantities no reading has changed yet from where the chamber stood at first. */
export const untried = (log: FreeSetting[]): FreeQuantity[] =>
  FREE_QUANTITIES.filter((q) => log.every((row) => row[q] === FREE_START[q]));

/** The gauge's scale. The most the chamber reaches is 2 mol in 10 L at 600 K. */
export const GAUGE_MAX = 10;
