/**
 * A molecule as carbon and oxygen atoms and the bonds between them, read from one written
 * line.
 *
 * The practices that follow the class's naming booklet store a molecule and nothing else:
 * no name, no chain, no numbers. Those are worked out from the bonds (`iupac.ts`), so a
 * molecule and its name cannot disagree, and the drawing is laid out from the same atoms
 * (`layout.ts`), so the picture cannot disagree with either.
 *
 * The line is a small part of SMILES, the notation chemists type molecules in:
 *
 * - `C` is a carbon atom, bonded to the atom written before it.
 * - `=` and `#` before an atom make that bond double or triple.
 * - `(…)` is a branch: what follows the closing bracket bonds to the atom before the
 *   opening one. `CC(C)CC` is a chain of four with one carbon on its second atom.
 * - A digit after an atom opens a ring bond, and the same digit after a later atom closes
 *   it: `C1CCCCC1` is a ring of six.
 * - `c` is a carbon of a benzene ring, written `c1ccccc1`.
 * - `O` is an oxygen atom, with one or two bonds: `CCO` ends in an OH group, `CC=O` in a
 *   double bond to oxygen, and `CC(=O)OC` has an oxygen between two carbons.
 *
 * Hydrogens are never written: every carbon carries as many as its four bonds leave room
 * for, and an oxygen with one single bond carries one, as in the booklet's own drawings.
 * Anything else in the line is refused, and so is a line that is not one molecule, gives a
 * carbon a fifth bond or an oxygen a third, puts an oxygen in a ring, or holds rings that
 * share an atom. A molecule the reader cannot make sense of never reaches a student.
 *
 * Which groups the oxygens make (an alcohol, an acid …) is read in `oxygen.ts`, not here.
 *
 * The order of writing is kept too (`writtenAfter`, `branch`), because the drawing follows
 * it: the atoms outside brackets are drawn as the line across the picture, and the
 * bracketed ones stand off it. So the person who writes a molecule decides how it is drawn,
 * and the longest chain need not be the straight one.
 */

export type BondOrder = 1 | 2 | 3;

export type Element = 'C' | 'O';

export interface Atom {
  id: number;
  element: Element;
  /** A carbon of a benzene ring. */
  aromatic: boolean;
}

export interface Bond {
  a: number;
  b: number;
  order: BondOrder;
  /** A bond of a benzene ring: neither single nor double, and never counted as either. */
  aromatic: boolean;
}

export interface Molecule {
  /** The line as written. */
  smiles: string;
  atoms: Atom[];
  bonds: Bond[];
  /** Each ring's atoms, in the order one walks round it. Rings never share an atom. */
  rings: number[][];
  /** For each atom the index of its ring in `rings`, or null outside every ring. */
  ringOf: (number | null)[];
  /** For each atom the atom it was written after, or null for the first. */
  writtenAfter: (number | null)[];
  /** For each atom, whether it opens a bracketed branch. */
  branch: boolean[];
}

export interface Neighbour {
  atom: number;
  bond: Bond;
}

/** The atoms bonded to `id`, each with its bond, in the order the bonds were written. */
export function neighbours(mol: Pick<Molecule, 'bonds'>, id: number): Neighbour[] {
  const found: Neighbour[] = [];
  for (const bond of mol.bonds) {
    if (bond.a === id) found.push({ atom: bond.b, bond });
    else if (bond.b === id) found.push({ atom: bond.a, bond });
  }
  return found;
}

/** The bond between two atoms, or undefined where they are not bonded. */
export function bondBetween(mol: Pick<Molecule, 'bonds'>, a: number, b: number): Bond | undefined {
  return mol.bonds.find((bond) => (bond.a === a && bond.b === b) || (bond.a === b && bond.b === a));
}

/** Whether `to` can be reached from `from` without using the bond `skip`. */
function reachable(bonds: Bond[], from: number, to: number, skip: Bond): boolean {
  const seen = new Set([from]);
  const queue = [from];
  while (queue.length > 0) {
    const at = queue.shift() as number;
    if (at === to) return true;
    for (const next of neighbours({ bonds }, at)) {
      if (next.bond === skip || seen.has(next.atom)) continue;
      seen.add(next.atom);
      queue.push(next.atom);
    }
  }
  return false;
}

/**
 * The rings of a molecule: a bond is part of a ring when its two atoms stay joined with the
 * bond taken away. Rings that share an atom (two rings fused along a side, or meeting at
 * one carbon) are refused, since nothing in the booklet names them.
 */
function findRings(smiles: string, atoms: Atom[], bonds: Bond[]): number[][] {
  const ringBonds = bonds.filter((bond) => reachable(bonds, bond.a, bond.b, bond));
  const inRing = { bonds: ringBonds };
  const placed = new Set<number>();
  const rings: number[][] = [];
  for (const atom of atoms) {
    if (placed.has(atom.id) || neighbours(inRing, atom.id).length === 0) continue;
    const ring: number[] = [];
    let previous = -1;
    let at = atom.id;
    do {
      const around = neighbours(inRing, at);
      if (around.length !== 2)
        throw new Error(`"${smiles}": rings that share an atom are not supported`);
      ring.push(at);
      placed.add(at);
      const next: number = around[0].atom === previous ? around[1].atom : around[0].atom;
      previous = at;
      at = next;
    } while (at !== atom.id);
    rings.push(ring);
  }
  return rings;
}

/** Read one molecule from its line, or throw with the reason it cannot be read. */
export function parseSmiles(smiles: string): Molecule {
  const refuse = (why: string): never => {
    throw new Error(`"${smiles}": ${why}`);
  };
  const atoms: Atom[] = [];
  const bonds: Bond[] = [];
  const writtenAfter: (number | null)[] = [];
  const branch: boolean[] = [];
  const openBrackets: number[] = [];
  const openRings = new Map<string, { atom: number; order: BondOrder | null }>();
  let previous: number | null = null;
  let pending: BondOrder | null = null;
  let opensBranch = false;

  const join = (a: number, b: number, order: BondOrder | null) => {
    if (a === b) refuse('an atom cannot bond to itself');
    if (bondBetween({ bonds }, a, b)) refuse('two atoms are bonded twice');
    bonds.push({ a, b, order: order ?? 1, aromatic: false });
  };

  for (const char of smiles) {
    if (char === 'C' || char === 'c' || char === 'O') {
      const id = atoms.length;
      atoms.push({ id, element: char === 'O' ? 'O' : 'C', aromatic: char === 'c' });
      writtenAfter.push(previous);
      branch.push(opensBranch);
      if (previous !== null) join(previous, id, pending);
      else if (pending !== null) refuse('a bond with no atom before it');
      previous = id;
      pending = null;
      opensBranch = false;
    } else if (char === '=' || char === '#') {
      if (previous === null || pending !== null) refuse(`"${char}" has no atom before it`);
      pending = char === '=' ? 2 : 3;
    } else if (char === '(') {
      if (previous === null || pending !== null) refuse('a branch with no atom before it');
      openBrackets.push(previous as number);
      opensBranch = true;
    } else if (char === ')') {
      if (openBrackets.length === 0 || pending !== null || opensBranch)
        refuse('a bracket closes nothing');
      previous = openBrackets.pop() as number;
    } else if (char >= '1' && char <= '9') {
      if (previous === null) refuse('a ring bond with no atom before it');
      const open = openRings.get(char);
      if (open) {
        join(open.atom, previous as number, pending ?? open.order);
        openRings.delete(char);
      } else {
        openRings.set(char, { atom: previous as number, order: pending });
      }
      pending = null;
    } else {
      refuse(`"${char}" is not part of the notation`);
    }
  }
  if (atoms.length === 0) refuse('no atoms');
  if (openBrackets.length > 0) refuse('a bracket is never closed');
  if (openRings.size > 0) refuse('a ring bond is never closed');
  if (pending !== null) refuse('a bond with no atom after it');

  // One molecule: every atom is reachable from the first.
  const seen = new Set([0]);
  const queue = [0];
  while (queue.length > 0) {
    const at = queue.shift() as number;
    for (const next of neighbours({ bonds }, at)) {
      if (seen.has(next.atom)) continue;
      seen.add(next.atom);
      queue.push(next.atom);
    }
  }
  if (seen.size !== atoms.length) refuse('more than one molecule');

  const rings = findRings(smiles, atoms, bonds);
  const ringOf: (number | null)[] = atoms.map(() => null);
  rings.forEach((ring, index) => {
    for (const id of ring) ringOf[id] = index;
  });

  // A benzene carbon stands in a ring of six benzene carbons, and only there.
  for (const atom of atoms) {
    if (!atom.aromatic) continue;
    const ring = ringOf[atom.id] === null ? null : rings[ringOf[atom.id] as number];
    if (!ring || ring.length !== 6 || ring.some((id) => !atoms[id].aromatic))
      refuse('"c" stands only in a benzene ring of six');
  }
  for (const bond of bonds) {
    const sameRing = ringOf[bond.a] !== null && ringOf[bond.a] === ringOf[bond.b];
    if (sameRing && atoms[bond.a].aromatic) {
      if (bond.order !== 1) refuse('a benzene ring is written with no bond signs');
      bond.aromatic = true;
    }
  }

  // Four bonds to a carbon. A benzene carbon spends one of them in the ring's shared bonds.
  // Two bonds to an oxygen, and never in a ring: the booklet names no ring with one.
  for (const atom of atoms) {
    const used = neighbours({ bonds }, atom.id).reduce((sum, next) => sum + next.bond.order, 0);
    if (atom.element === 'O') {
      if (used > 2) refuse('an oxygen has more than two bonds');
      if (ringOf[atom.id] !== null) refuse('an oxygen in a ring');
    } else if (used + (atom.aromatic ? 1 : 0) > 4) refuse('a carbon has more than four bonds');
  }

  return { smiles, atoms, bonds, rings, ringOf, writtenAfter, branch };
}
