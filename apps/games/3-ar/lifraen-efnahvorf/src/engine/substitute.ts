/**
 * A substitution worked out on the atoms: one bond of a molecule goes, and an atom of the other
 * molecule takes the place that is left. The product is written back as a line
 * (`writeMolecule`), so its drawing and its name both come from what was swapped and none is
 * stored.
 */

import { nameMolecule } from '@shared/engine/iupac';
import { neighbours, parseSmiles, type Element, type Molecule } from '@shared/engine/molecule';
import { writeMolecule } from '@shared/engine/writeMolecule';

/** A molecule drawn as lines, or an ion or molecule so small that it is written as its formula. */
export type Reactant = { smiles: string } | { formula: SmallFormula };

export type SmallFormula = 'OH⁻' | 'H₂O' | 'NH₃';

/** The atom of each small one that has the pair, as the reader of lines writes it. */
const SMALL: Record<SmallFormula, Element> = { 'OH⁻': 'O', 'H₂O': 'O', 'NH₃': 'N' };

export const moleculeOf = (reactant: Reactant): Molecule =>
  parseSmiles('smiles' in reactant ? reactant.smiles : SMALL[reactant.formula]);

/** What the student marks: a bond of one reactant that breaks, and an atom that takes the place. */
export interface Swap {
  /** Which of the two reactants the bond is in, 0 or 1. */
  breaks: { side: number; bond: number };
  attacks: { side: number; atom: number };
}

export interface Product {
  mol: Molecule;
  name: string;
  /** What is left over, as its formula. */
  rest: string;
}

/**
 * What the swap makes. The end of the broken bond that is a carbon keeps its place, and gets the
 * attacking atom; where both ends are carbons, or both marks are in one molecule, nothing is
 * made.
 */
export function swap(
  reactants: readonly [Reactant, Reactant],
  { breaks, attacks }: Swap
): Product | null {
  if (breaks.side === attacks.side) return null;
  const base = moleculeOf(reactants[breaks.side]);
  const other = moleculeOf(reactants[attacks.side]);
  const { a, b, order } = base.bonds[breaks.bond];
  if (order !== 1) return null;
  const [kept, leaves] = base.atoms[a].element === 'C' ? [a, b] : [b, a];
  const leaving = base.atoms[leaves].element;
  if (leaving === 'C') return null;
  // An atom that already has two carbons on it (an ether's O) would let go of more than itself.
  if (neighbours(base, leaves).length > 1) return null;
  const shift = base.atoms.length;
  const graph = {
    atoms: [...base.atoms, ...other.atoms],
    bonds: [
      ...base.bonds.filter((_, index) => index !== breaks.bond),
      ...other.bonds.map((bond) => ({ ...bond, a: bond.a + shift, b: bond.b + shift })),
      { a: kept, b: attacks.atom + shift, order: 1 as const, aromatic: false },
    ],
  };
  // Drawn from the far end of the kept molecule, so that it stays where it was on the paper.
  const { mol } = writeMolecule(graph, farEnd(graph.bonds, kept, attacks.atom + shift));
  const attacker = reactants[attacks.side];
  const ion = 'formula' in attacker && attacker.formula === 'OH⁻';
  const rest =
    leaving === 'O' ? 'H₂O' : leaving === 'N' ? 'NH₃' : ion ? `${leaving}⁻` : `H${leaving}`;
  return { mol, name: nameMolecule(mol).name, rest };
}

/** The atom farthest from `from`, going away from `not`. */
function farEnd(bonds: readonly { a: number; b: number }[], from: number, not: number): number {
  const steps = new Map([[from, 0]]);
  const queue = [from];
  for (const at of queue) {
    for (const { a, b } of bonds) {
      const next = a === at ? b : b === at ? a : null;
      if (next === null || next === not || steps.has(next)) continue;
      steps.set(next, steps.get(at)! + 1);
      queue.push(next);
    }
  }
  return [...steps].reduce((best, each) => (each[1] > best[1] ? each : best))[0];
}
