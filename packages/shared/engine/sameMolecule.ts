import { neighbours, type Molecule } from './molecule';

/**
 * Whether the atoms of `a` can be laid on those of `b`, bond on bond, with each pair of `fixed`
 * (an atom of `a`, an atom of `b`) laid on each other.
 */
export function canLayOver(
  a: Molecule,
  b: Molecule,
  fixed: readonly (readonly [number, number])[] = []
): boolean {
  if (a.atoms.length !== b.atoms.length || a.bonds.length !== b.bonds.length) return false;
  const matched = new Map<number, number>();
  const taken = new Set<number>();
  const fits = (x: number, y: number) => {
    if (a.atoms[x].element !== b.atoms[y].element) return false;
    const [from, to] = [neighbours(a, x), neighbours(b, y)];
    if (from.length !== to.length) return false;
    return from.every(({ atom, bond }) => {
      const other = matched.get(atom);
      return (
        other === undefined ||
        to.some((next) => next.atom === other && next.bond.order === bond.order)
      );
    });
  };
  for (const [x, y] of fixed) {
    if (matched.has(x) || taken.has(y) || !fits(x, y)) return false;
    matched.set(x, y);
    taken.add(y);
  }
  // One atom of `a` after another, each held against every atom of `b` that is still free.
  const match = (x: number): boolean => {
    if (x === a.atoms.length) return true;
    if (fixed.some(([atom]) => atom === x)) return match(x + 1);
    for (const { id: y } of b.atoms) {
      if (taken.has(y) || !fits(x, y)) continue;
      matched.set(x, y);
      taken.add(y);
      if (match(x + 1)) return true;
      matched.delete(x);
      taken.delete(y);
    }
    return false;
  };
  return match(0);
}

/** Whether two molecules are one: the same atoms bonded in the same way, however written. */
export const sameMolecule = (a: Molecule, b: Molecule): boolean => canLayOver(a, b);
