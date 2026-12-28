/**
 * Nuclei and nuclear equations: how a nuclide is written, what each decay does to it, and whether
 * an equation is balanced. The Icelandic book: ch. 21, m68851 to m68854.
 *
 * Shared by the games on chapter 21 for the elective EFNA3RL05, `3-ar/kjarnahvorf` first.
 *
 * A nuclide is written `²³⁸₉₂U`: the mass number first and then the atomic number, in the raised
 * and lowered digits of Unicode. `NuclideText` in `@shared/components` puts one over the other.
 */

import { STABLE, type Decay } from '../data/nuclides';
import { elementAt, elementOf } from '../data/periodic-table';

export interface Nuclide {
  /** Atomic number, the count of protons. */
  z: number;
  /** Mass number, the count of protons and neutrons. */
  a: number;
}

/** A nuclide, or its name: `U-238`. */
export type NuclideLike = Nuclide | string;

/** `U-238` as a nuclide. */
export function nuclide(from: NuclideLike): Nuclide {
  if (typeof from !== 'string') return from;
  const m = /^([A-Z][a-z]?)-(\d+)$/.exec(from);
  if (!m) throw new Error(`not a nuclide: ${from}`);
  return { z: elementOf(m[1]).z, a: Number(m[2]) };
}

export function neutrons(from: NuclideLike): number {
  const { z, a } = nuclide(from);
  return a - z;
}

/** Neutrons for each proton. */
export const ratio = (from: NuclideLike): number => neutrons(from) / nuclide(from).z;

/** `U-238`. */
export const shortName = ({ z, a }: Nuclide): string => `${elementAt(z).symbol}-${a}`;

/** `úran-238`, as it stands inside a sentence. */
export function longName(from: NuclideLike): string {
  const { z, a } = nuclide(from);
  return `${elementAt(z).name}-${a}`;
}

const RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const LOWERED = '₀₁₂₃₄₅₆₇₈₉';
const raise = (value: number) => String(value).replace(/\d/g, (d) => RAISED[Number(d)]);
const lower = (value: number) => String(value).replace(/\d/g, (d) => LOWERED[Number(d)]);

/** `²³⁸₉₂U`. */
export function written(from: NuclideLike): string {
  const { z, a } = nuclide(from);
  return `${raise(a)}${lower(z)}${elementAt(z).symbol}`;
}

export type Particle = 'alfa' | 'beta' | 'jaeind' | 'roteind' | 'nifteind' | 'gamma';

/** What is sent out, taken in or fired at a nucleus: its mass number, charge and symbol. */
export const PARTICLES: Readonly<
  Record<Particle, { a: number; charge: number; symbol: string; name: string }>
> = {
  alfa: { a: 4, charge: 2, symbol: '⁴₂He', name: 'alfaeind' },
  beta: { a: 0, charge: -1, symbol: '⁰₋₁e', name: 'betaeind' },
  jaeind: { a: 0, charge: 1, symbol: '⁰₊₁e', name: 'jáeind' },
  roteind: { a: 1, charge: 1, symbol: '¹₁p', name: 'róteind' },
  nifteind: { a: 1, charge: 0, symbol: '¹₀n', name: 'nifteind' },
  gamma: { a: 0, charge: 0, symbol: '⁰₀γ', name: 'gammageisli' },
};

/** What a decay does to the two numbers of a nucleus. */
export const CHANGE: Readonly<Record<Decay, { z: number; a: number }>> = {
  alfa: { z: -2, a: -4 },
  beta: { z: 1, a: 0 },
  jaeind: { z: -1, a: 0 },
  hremming: { z: -1, a: 0 },
  gamma: { z: 0, a: 0 },
};

/** The nucleus left behind. */
export function after(from: NuclideLike, decay: Decay): Nuclide {
  const { z, a } = nuclide(from);
  return { z: z + CHANGE[decay].z, a: a + CHANGE[decay].a };
}

/** The whole equation of a decay: `²³⁸₉₂U → ²³⁴₉₀Th + ⁴₂He`. */
export function decayEquation(from: NuclideLike, decay: Decay): string {
  const left = written(from);
  const right = written(after(from, decay));
  return decay === 'hremming'
    ? `${left} + ${PARTICLES.beta.symbol} → ${right}`
    : `${left} → ${right} + ${PARTICLES[decay].symbol}`;
}

export function isStable(from: NuclideLike): boolean {
  const { z, a } = nuclide(from);
  return STABLE[z]?.includes(a) ?? false;
}

/** Counts of one kind of particle that make a nucleus more stable than its neighbours. */
export const MAGIC = [2, 8, 20, 28, 50, 82, 126] as const;
export const isMagic = (count: number): boolean => (MAGIC as readonly number[]).includes(count);
export const isDoublyMagic = (from: NuclideLike): boolean =>
  isMagic(nuclide(from).z) && isMagic(neutrons(from));

/** How many alpha and beta decays lead from one nucleus to another, or `null` if none do. */
export function stepsBetween(
  from: NuclideLike,
  to: NuclideLike
): { alfa: number; beta: number } | null {
  const [start, end] = [nuclide(from), nuclide(to)];
  const alfa = (start.a - end.a) / 4;
  const beta = end.z - (start.z - 2 * alfa);
  return Number.isInteger(alfa) && alfa >= 0 && beta >= 0 ? { alfa, beta } : null;
}

const TERM = /^(?:(\d+) )?([⁰¹²³⁴⁵⁶⁷⁸⁹]+)([₋₊]?)([₀-₉]+)(\p{L}+)$/u;
const digits = (text: string, set: string) =>
  Number([...text].map((mark) => set.indexOf(mark)).join(''));

/** Mass number and charge of one side of a nuclear equation. Throws on a term it cannot read. */
function sideOf(side: string): { a: number; charge: number } {
  return side.split(' + ').reduce(
    (sum, term) => {
      const m = TERM.exec(term.trim());
      if (!m) throw new Error(`not a nuclide or a particle: ${term}`);
      const [, count = '1', mass, sign, charge, symbol] = m;
      const a = digits(mass, RAISED);
      const z = digits(charge, LOWERED) * (sign === '₋' ? -1 : 1);
      // A symbol of an element belongs to one atomic number. The particles' are lower case.
      if (/^\p{Lu}/u.test(symbol) && elementOf(symbol).z !== z) {
        throw new Error(`${symbol} does not have Z = ${z}`);
      }
      return { a: sum.a + Number(count) * a, charge: sum.charge + Number(count) * z };
    },
    { a: 0, charge: 0 }
  );
}

/** Mass numbers and charges each add up to the same on both sides. */
export function isNuclearBalanced(equation: string): boolean {
  const [left, right] = equation.split(' → ').map(sideOf);
  return left.a === right.a && left.charge === right.charge;
}
