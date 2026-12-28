import { neighbours, type Molecule } from './molecule';

/** Whether two molecules are one: the same atoms bonded in the same way, however written. */
export function sameMolecule(a: Molecule, b: Molecule): boolean {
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
  // One atom of `a` after another, each held against every atom of `b` that is still free.
  const match = (x: number): boolean => {
    if (x === a.atoms.length) return true;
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
