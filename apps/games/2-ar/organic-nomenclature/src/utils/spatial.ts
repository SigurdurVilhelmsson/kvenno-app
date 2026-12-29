import { nameMolecule } from '@shared/engine/iupac';
import {
  hydrogensOn,
  neighbours,
  parseSmiles,
  type Element,
  type Halogen,
  type Molecule,
} from '@shared/engine/molecule';

/**
 * Rúmhverfur: molecules with the same bonds and a different shape, because something in them
 * cannot turn. Two such places are taught, a double bond between two carbons and a ring, and
 * each is held as what stands where. Everything a student reads is worked out from that: the
 * name, cis or trans, which group has priority, and E or Z.
 *
 * A group is written as `molecule.ts` reads a molecule, from the atom that bonds to the
 * carbon: `C` is metýl, `CC` etýl, `CO` is CH₂OH, `Br` a bromine. `H` is a hydrogen, which
 * that notation has no letter for.
 */

export type Group = string;

export const HYDROGEN: Group = 'H';

/** The periodic table's numbers for the atoms the game draws. */
export const ATOMIC_NUMBER: Record<Element | 'H', number> = {
  H: 1,
  C: 6,
  N: 7,
  O: 8,
  // A nitro group ranks by its first atom, nitrogen.
  'NO₂': 7,
  F: 9,
  Cl: 17,
  Br: 35,
  I: 53,
};
type Symbol = Element | 'H';

const subscript = (n: number): string =>
  n === 1 ? '' : [...String(n)].map((digit) => '₀₁₂₃₄₅₆₇₈₉'[Number(digit)]).join('');

/** An atom with its hydrogens: `CH₂`, `OH`. At the left end of a drawing `H₂C`, `HO`. */
const written = (element: Symbol, hydrogens: number, reversed: boolean): string => {
  const h = hydrogens > 0 ? `H${subscript(hydrogens)}` : '';
  return reversed ? `${h}${element}` : `${element}${h}`;
};

/**
 * A group as a condensed formula, read away from the carbon it is on: `CH₂CH₃`. On the left
 * of a drawing the same group is read towards it, `CH₃CH₂`, and an atom at the far left end
 * that is a lone metýl or OH is turned (`H₃C`, `HO`), as the class's booklet writes them.
 */
export function groupLabel(group: Group, side: 'left' | 'right' = 'right'): string {
  if (group === HYDROGEN) return 'H';
  const mol = parseSmiles(group);
  const left = side === 'left';
  const read = (id: number, from: number | null): string => {
    const next = neighbours(mol, id)
      .map((each) => each.atom)
      .filter((atom) => atom !== from);
    const lone = left && next.length === 0 && (from === null || mol.atoms[id].element !== 'C');
    // The carbon the group is on takes one of the first atom's bonds.
    const hydrogens = hydrogensOn(mol, id) - (from === null ? 1 : 0);
    const own = written(mol.atoms[id].element, hydrogens, lone);
    if (next.length === 0) return own;
    const tails = next.map((atom) => read(atom, id));
    // Two like branches on one carbon stand together: `CH(CH₃)₂`.
    const same = tails.length > 1 && tails.every((tail) => tail === tails[0]);
    const tail = same ? `(${tails[0]})${subscript(tails.length)}` : tails.join('');
    return left ? `${tail}${own}` : `${own}${tail}`;
  };
  return read(0, null);
}

/** What stands on one carbon, the drawing's upper group first. */
export type OnCarbon = readonly [top: Group, bottom: Group];

/** A double bond between two carbons and the four groups on it, as drawn. */
export interface DoubleBond {
  left: OnCarbon;
  right: OnCarbon;
}

// ---------------------------------------------------------------------------------------
// Which group has priority
// ---------------------------------------------------------------------------------------

/** The atoms bonded to `id` further out, highest atomic number first. */
function outward(mol: Molecule, id: number, from: number | null): Symbol[] {
  const atoms: Symbol[] = neighbours(mol, id)
    .filter((each) => each.atom !== from)
    .map((each) => mol.atoms[each.atom].element);
  for (let n = hydrogensOn(mol, id) - (from === null ? 1 : 0); n > 0; n--) atoms.push('H');
  return atoms.sort((a, b) => ATOMIC_NUMBER[b] - ATOMIC_NUMBER[a]);
}

export interface Compared {
  /** 0 for the first group, 1 for the second. */
  winner: 0 | 1;
  /** How many atoms out the two first differ: 1 is the atom on the carbon itself. */
  step: number;
  /** The atoms compared at that step, highest first, for each group. */
  sets: readonly [Symbol[], Symbol[]];
}

/**
 * Which of two groups has priority: the one whose atom at the first difference has the higher
 * atomic number (the Cahn, Ingold and Prelog rules, for groups with single bonds only). Null
 * for two groups that are alike. A pair the walk below cannot tell apart, though they are not
 * alike, is refused rather than guessed.
 */
export function comparePriority(a: Group, b: Group): Compared | null {
  if (a === b) return null;
  const first = (group: Group): Symbol =>
    group === HYDROGEN ? 'H' : parseSmiles(group).atoms[0].element;
  const [x, y] = [first(a), first(b)];
  if (x !== y) {
    return { winner: ATOMIC_NUMBER[x] > ATOMIC_NUMBER[y] ? 0 : 1, step: 1, sets: [[x], [y]] };
  }
  const mols = [parseSmiles(a), parseSmiles(b)] as const;
  for (const mol of mols) {
    if (mol.bonds.some((bond) => bond.order !== 1) || mol.rings.length > 0) {
      throw new Error(`priority of ${mol.smiles}: only groups with single bonds are compared`);
    }
  }
  // One step further out at a time: every atom of the last step in turn, its own neighbours
  // together. The first difference decides.
  let fronts = mols.map(() => [{ id: 0, from: null as number | null }]);
  for (let step = 2; fronts.some((front) => front.length > 0); step++) {
    for (let at = 0; at < Math.max(fronts[0].length, fronts[1].length); at++) {
      const sets = fronts.map((front, side) =>
        front[at] ? outward(mols[side], front[at].id, front[at].from) : []
      ) as [Symbol[], Symbol[]];
      for (let i = 0; i < Math.max(sets[0].length, sets[1].length); i++) {
        const [m, n] = [sets[0][i], sets[1][i]].map((atom) => (atom ? ATOMIC_NUMBER[atom] : 0));
        if (m !== n) return { winner: m > n ? 0 : 1, step, sets };
      }
    }
    fronts = fronts.map((front, side) =>
      front.flatMap(({ id, from }) =>
        neighbours(mols[side], id)
          .filter((each) => each.atom !== from)
          .map((each) => ({ id: each.atom, from: id as number | null }))
          .sort(
            (p, q) =>
              ATOMIC_NUMBER[mols[side].atoms[q.id].element] -
              ATOMIC_NUMBER[mols[side].atoms[p.id].element]
          )
      )
    );
  }
  throw new Error(`priority of ${a} and ${b}: no difference found`);
}

/** The place, 0 above or 1 below, of the group with priority. Null where the two are alike. */
export const priorityOn = (carbon: OnCarbon): 0 | 1 | null =>
  comparePriority(carbon[0], carbon[1])?.winner ?? null;

// ---------------------------------------------------------------------------------------
// The two forms of a double bond
// ---------------------------------------------------------------------------------------

/** Two forms exist where neither carbon carries the same group twice. */
export const hasTwoForms = ({ left, right }: DoubleBond): boolean =>
  priorityOn(left) !== null && priorityOn(right) !== null;

export type Letter = 'Z' | 'E';

/** Z with the two groups of priority on the same side, E with one on each. */
export function letterOf({ left, right }: DoubleBond): Letter | null {
  const [a, b] = [priorityOn(left), priorityOn(right)];
  if (a === null || b === null) return null;
  return a === b ? 'Z' : 'E';
}

export type CisTrans = 'cis' | 'trans';

/**
 * Cis or trans, where the two carbons carry one hydrogen each: the other two groups are what
 * the words compare. Null elsewhere, where the words say nothing certain and E and Z are used.
 */
export function cisTransOf({ left, right }: DoubleBond): CisTrans | null {
  const other = ([top, bottom]: OnCarbon): 0 | 1 | null =>
    top === HYDROGEN && bottom !== HYDROGEN
      ? 1
      : bottom === HYDROGEN && top !== HYDROGEN
        ? 0
        : null;
  const [a, b] = [other(left), other(right)];
  if (a === null || b === null) return null;
  return a === b ? 'cis' : 'trans';
}

/** The molecule itself, which knows no shape: for its name. */
export function moleculeOf({ left, right }: DoubleBond): Molecule {
  const on = (carbon: OnCarbon) =>
    carbon
      .filter((group) => group !== HYDROGEN)
      .map((group) => `(${group})`)
      .join('');
  return parseSmiles(`C${on(left)}=C${on(right)}`);
}

/** The name without its shape, or null where the naming engine does not name the molecule. */
export function plainName(bond: DoubleBond): string | null {
  try {
    return nameMolecule(moleculeOf(bond)).name;
  } catch {
    return null;
  }
}

/** `trans-pent-2-en`. */
export function cisTransName(bond: DoubleBond): string {
  const [form, name] = [cisTransOf(bond), plainName(bond)];
  if (!name) throw new Error('no name for this double bond');
  return form && hasTwoForms(bond) ? `${form}-${name}` : name;
}

/**
 * `(2E)-3-metýlpent-2-en`: the letter in brackets with the number the name gives the double
 * bond, and alone where the name gives it none (`(Z)-1-bróm-1-klórprópen`).
 */
export function letterName(bond: DoubleBond): string | null {
  const [letter, name] = [letterOf(bond), plainName(bond)];
  if (!letter || !name) return null;
  return `(${name.match(/-(\d)-en(?=$|-)/)?.[1] ?? ''}${letter})-${name}`;
}

// ---------------------------------------------------------------------------------------
// Rings
// ---------------------------------------------------------------------------------------

export interface RingGroup {
  /** The carbon of the ring it is on, from 1. */
  at: number;
  group: 'C' | Halogen;
  /** Above the ring, or below it. */
  up: boolean;
}

/** A ring of carbons seen from the side, and what stands above and below it. */
export interface RingForm {
  size: 4 | 5 | 6;
  groups: readonly RingGroup[];
}

/** Two forms exist where two carbons of the ring each carry one group beside their hydrogen. */
export const ringHasTwoForms = ({ groups }: RingForm): boolean =>
  groups.length === 2 && groups[0].at !== groups[1].at;

export const ringCisTrans = (ring: RingForm): CisTrans | null =>
  ringHasTwoForms(ring) ? (ring.groups[0].up === ring.groups[1].up ? 'cis' : 'trans') : null;

export function ringMolecule({ size, groups }: RingForm): Molecule {
  const carbons = Array.from({ length: size }, (_, index) => {
    const own = groups.filter((each) => each.at === index + 1).map((each) => `(${each.group})`);
    return `C${index === 0 || index === size - 1 ? '1' : ''}${own.join('')}`;
  });
  return parseSmiles(carbons.join(''));
}

/** `cis-1,3-dímetýlhringpentan`. */
export function ringName(ring: RingForm): string {
  const form = ringCisTrans(ring);
  const { name } = nameMolecule(ringMolecule(ring));
  return form ? `${form}-${name}` : name;
}
