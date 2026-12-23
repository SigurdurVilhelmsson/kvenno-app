import { atomConfig, type Subshell } from './gildi';
import { hundFilling } from '../utils/electrons';

/**
 * The svigrúmsmynd the student fills: one box for each orbital, an arrow for each electron.
 * The book: ch. 6, „Rafeindaskipan atóma“ (m68734), which draws them and states the three rules
 * (Aufbau-reglan, einsetulögmál Paulis, regla Hunds).
 *
 * A box holds no electron, one, or a pair. That is all a box can be made to hold, so Pauli's
 * principle cannot be broken here, and a lone electron is always drawn the same way up, so
 * unpaired electrons are always parallel. What is left for the student to get right is how many
 * electrons there are, which subshells they go in, and when they pair.
 */

/** Electrons in one box. */
export type Occupancy = 0 | 1 | 2;

export interface DiagramRow {
  n: number;
  l: number;
  /** `2p` */
  label: string;
  /** Orbitals in the subshell: 1 for s, 3 for p, 5 for d. */
  boxes: number;
}

const LETTER = ['s', 'p', 'd'];

const row = (n: number, l: number): DiagramRow => ({
  n,
  l,
  label: `${n}${LETTER[l]}`,
  boxes: 2 * l + 1,
});

/**
 * The subshells the diagram offers, in the order they fill and the order the book draws them:
 * 1s 2s 2p 3s 3p 4s 3d. That reaches zinc. 4p is left out, so the diagram is fifteen boxes and
 * fits a phone; an atom that needs it is refused rather than drawn short.
 */
export const ROWS: readonly DiagramRow[] = [
  row(1, 0),
  row(2, 0),
  row(2, 1),
  row(3, 0),
  row(3, 1),
  row(4, 0),
  row(3, 2),
];

/** The diagram's state: for each row of `ROWS`, the electrons in each of its boxes. */
export type Filling = readonly (readonly Occupancy[])[];

export const emptyFilling = (): Filling => ROWS.map((r) => Array<Occupancy>(r.boxes).fill(0));

/** A tap on a box: empty, one electron, a pair, empty again. */
export function tap(filling: Filling, rowIndex: number, box: number): Filling {
  return filling.map((boxes, r) =>
    r === rowIndex ? boxes.map((e, b) => (b === box ? (((e + 1) % 3) as Occupancy) : e)) : boxes
  );
}

const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);

/** Electrons in each row. */
export const rowCounts = (filling: Filling): number[] => filling.map(sum);

/** Electrons in the whole diagram. */
export const electronCount = (filling: Filling): number => sum(rowCounts(filling));

/** Boxes that hold one electron. */
export const unpaired = (filling: Filling): number =>
  sum(filling.map((boxes) => boxes.filter((e) => e === 1).length));

/**
 * The two atoms of the first transition series whose ground state is not the one the filling
 * order gives (Stig 3 teaches them). A diagram for either is refused here: the sentence a wrong
 * try gets states the filling order as a rule, and for these two the rule is what is wrong.
 */
const OFF_ORDER = new Set([24, 29]);

/** The ground-state diagram of a neutral atom, by the filling order and Hund's rule. */
export function expectedFilling(z: number): Filling {
  if (OFF_ORDER.has(z)) throw new Error(`Z = ${z} does not follow the filling order`);
  const config = atomConfig(z);
  const off = config.find((s) => !ROWS.some((r) => r.n === s.n && r.l === s.l));
  if (off) throw new Error(`Z = ${z} needs a subshell the diagram does not draw`);
  return ROWS.map((r) => {
    const held = config.find((s: Subshell) => s.n === r.n && s.l === r.l)?.e ?? 0;
    return hundFilling(held, r.boxes) as Occupancy[];
  });
}

const sameBoxes = (a: readonly Occupancy[], b: readonly Occupancy[]) =>
  [...a].sort().join() === [...b].sort().join();

/**
 * The rows where a diagram is not the atom's. Which box of a subshell an electron is in does
 * not matter (the orbitals of a subshell have one energy), so rows are compared by how many
 * boxes are empty, hold one and hold a pair.
 */
export function wrongRows(filling: Filling, z: number): number[] {
  const expected = expectedFilling(z);
  return ROWS.map((_, r) => r).filter((r) => !sameBoxes(filling[r], expected[r]));
}

export const isRight = (filling: Filling, z: number): boolean => wrongRows(filling, z).length === 0;

/**
 * What a wrong diagram got wrong, the first that applies:
 * - `fjoldi`: the number of electrons is not the atom's;
 * - `rod`: the number is right, but they are not in the subshells that fill first;
 * - `hund`: each subshell holds the right number, but a pair stands beside an empty orbital.
 *
 * A diagram with none of the three is the atom's, and the atom's has none: the test holds both
 * ways for every atom the diagram can draw.
 */
export type Slip = 'fjoldi' | 'rod' | 'hund';

export function slipOf(filling: Filling, z: number): Slip | null {
  if (electronCount(filling) !== z) return 'fjoldi';
  const expected = rowCounts(expectedFilling(z));
  if (rowCounts(filling).some((count, r) => count !== expected[r])) return 'rod';
  return isRight(filling, z) ? null : 'hund';
}

/** A box read aloud: `tómt`, `ein rafeind`, `tvær rafeindir`. */
export const OCCUPANCY_LABEL: Record<Occupancy, string> = {
  0: 'tómt',
  1: 'ein rafeind',
  2: 'tvær rafeindir',
};
