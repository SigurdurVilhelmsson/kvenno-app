/**
 * A molecule written back as the line `molecule.ts` reads.
 *
 * What a reaction makes is worked out on atoms and bonds: one bond goes and another comes. The
 * drawing and the name are both read from a line, so the atoms and bonds are written as one
 * (`writeMolecule`). The line starts at the atom asked for, and the longest way on from each
 * atom is the one outside brackets, so the longest chain is drawn as the line across the
 * picture.
 */

import { parseSmiles, type Atom, type Bond, type BondOrder, type Molecule } from './molecule';

/** Atoms and the bonds between them, before they are a molecule: ids are places in `atoms`. */
export interface Graph {
  atoms: readonly Pick<Atom, 'element' | 'aromatic'>[];
  bonds: readonly Pick<Bond, 'a' | 'b' | 'order' | 'aromatic'>[];
}

export interface Written {
  mol: Molecule;
  /** For each atom of `mol` the atom of the graph it was. */
  from: number[];
}

const BOND_SIGN: Record<BondOrder, string> = { 1: '', 2: '=', 3: '#' };

/** The part of a graph that hangs together with `root`, as a molecule drawn from there. */
export function writeMolecule({ atoms, bonds }: Graph, root: number): Written {
  const around = (id: number) =>
    bonds
      .filter((bond) => bond.a === id || bond.b === id)
      .map((bond) => ({ atom: bond.a === id ? bond.b : bond.a, bond }));

  /** Whether the bond is part of a ring: its ends stay joined without it. */
  const inRing = (skip: Graph['bonds'][number]): boolean => {
    const seen = new Set([skip.a]);
    const queue = [skip.a];
    while (queue.length > 0) {
      const at = queue.pop() as number;
      if (at === skip.b) return true;
      for (const next of around(at)) {
        if (next.bond === skip || seen.has(next.atom)) continue;
        seen.add(next.atom);
        queue.push(next.atom);
      }
    }
    return false;
  };
  const ringBonds = new Set(bonds.filter(inRing));

  /** How many atoms the longest way on from `id` has, coming from `back`. */
  const reach = (id: number, back: number, seen: ReadonlySet<number> = new Set([back])): number => {
    const on = new Set([...seen, id]);
    return (
      1 +
      Math.max(
        0,
        ...around(id)
          .filter((next) => !on.has(next.atom))
          .map((next) => reach(next.atom, id, on))
      )
    );
  };

  const from: number[] = [];
  const done = new Set<number>();
  /** The digit of the ring that is open, by the atom that closes it. */
  const closes = new Map<number, { digit: number; bond: Graph['bonds'][number] }>();
  let rings = 0;

  const write = (id: number, back: number | null): string => {
    done.add(id);
    from.push(id);
    const { element, aromatic } = atoms[id];
    let line = aromatic ? 'c' : element;
    const onward = around(id).filter((next) => next.atom !== back && !done.has(next.atom));
    const ring = onward.filter((next) => ringBonds.has(next.bond));
    const closing = closes.get(id);
    if (closing) line += `${BOND_SIGN[closing.bond.order]}${closing.digit}`;
    // The first atom of a ring: one way round is written, the other is the bond that closes it.
    if (ring.length === 2) {
      rings += 1;
      closes.set(ring[1].atom, { digit: rings, bond: ring[1].bond });
      line += rings;
    }
    const children = [
      ...onward
        .filter((next) => !ringBonds.has(next.bond))
        .sort((a, b) => reach(a.atom, id) - reach(b.atom, id)),
      ...ring.slice(0, 1),
    ];
    children.forEach((next, index) => {
      const part = `${BOND_SIGN[next.bond.order]}${write(next.atom, id)}`;
      line += index < children.length - 1 ? `(${part})` : part;
    });
    return line;
  };

  const line = write(root, null);
  return { mol: parseSmiles(line), from };
}
