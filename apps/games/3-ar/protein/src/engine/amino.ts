/**
 * An amino acid as what decides how it behaves: its side chain, and the pKa of each group that can
 * lose a proton. The charge at any pH, the pI and the mass of a peptide are worked out from that.
 */

/** What a side chain is towards water. The two last are charged at pH 7. */
export type ClassId = 'oskautud' | 'skautud' | 'sur' | 'basisk';

export interface Amino {
  id: string;
  name: string;
  /** The three-letter name peptides are written with. */
  short: string;
  class: ClassId;
  /** g/mol, to a whole number. */
  mass: number;
  pk: { acid: number; amine: number; side?: number };
}

/** Which groups hold a proton. `side` is left out where the side chain has none to lose. */
export interface Form {
  acid: boolean;
  amine: boolean;
  side: boolean;
}

/** The share of a group that still holds its proton. Half of it does where the pH is the pKa. */
export const holding = (pK: number, pH: number): number => 1 / (1 + 10 ** (pH - pK));

/** The form most of the molecules are in: a group holds its proton below its pKa. */
export const formAt = ({ pk }: Pick<Amino, 'pk'>, pH: number): Form => ({
  acid: pH < pk.acid,
  amine: pH < pk.amine,
  side: pk.side !== undefined && pH < pk.side,
});

/** The charge of one form: an acid group without its proton is −1, a basic one with it is +1. */
export const chargeOf = (amino: Pick<Amino, 'class' | 'pk'>, form: Form): number =>
  (form.acid ? 0 : -1) +
  (form.amine ? 1 : 0) +
  (amino.class === 'basisk' && form.side ? 1 : 0) +
  (amino.class === 'sur' && !form.side ? -1 : 0);

/** The mean charge over all the molecules. */
export function chargeAt({ class: kind, pk }: Pick<Amino, 'class' | 'pk'>, pH: number): number {
  const side =
    pk.side === undefined
      ? 0
      : kind === 'basisk'
        ? holding(pk.side, pH)
        : kind === 'sur'
          ? holding(pk.side, pH) - 1
          : 0;
  return holding(pk.acid, pH) - 1 + holding(pk.amine, pH) + side;
}

/** The pH where the mean charge is 0. The charge only falls as the pH rises, so there is one. */
export function neutralAt(amino: Pick<Amino, 'class' | 'pk'>): number {
  let [low, high] = [0, 14];
  for (let step = 0; step < 40; step += 1) {
    const middle = (low + high) / 2;
    if (chargeAt(amino, middle) > 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

export const WATER_MASS = 18;

/** A water leaves for every bond, and there is one bond fewer than there are amino acids. */
export const peptideMass = (masses: readonly number[]): number =>
  masses.reduce((sum, mass) => sum + mass, 0) - (masses.length - 1) * WATER_MASS;

/** A peptide's charge at pH 7: its two ends cancel, so its side chains decide. */
export const chargeAtSeven = (peptide: readonly Pick<Amino, 'class'>[]): number =>
  peptide.reduce(
    (sum, { class: kind }) => sum + (kind === 'basisk' ? 1 : kind === 'sur' ? -1 : 0),
    0
  );
