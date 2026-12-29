/**
 * Addition across a double bond, in its two steps: H⁺ goes on one of the two carbons, which
 * leaves the other a cation, and then the cation gets a pair. Which carbon gets the hydrogen
 * follows from the two cations, never from a list.
 */

import { neighbours, type Element, type Molecule } from '@shared/engine/molecule';
import { writeMolecule } from '@shared/engine/writeMolecule';

export type Adds = 'HCl' | 'HBr' | 'HI' | 'H₂O';
export type Degree = 0 | 1 | 2 | 3;

/** What ends on the cation's carbon: the halogen, or the oxygen of the water. */
const JOINS: Record<Adds, Element> = { HCl: 'Cl', HBr: 'Br', HI: 'I', 'H₂O': 'O' };

/** The two carbons of the double bond. */
export function alkeneEnds(mol: Molecule): [number, number] {
  const double = mol.bonds.filter(
    ({ a, b, order }) => order === 2 && mol.atoms[a].element === 'C' && mol.atoms[b].element === 'C'
  );
  if (double.length !== 1) throw new Error(`"${mol.smiles}": one double bond is needed`);
  return [double[0].a, double[0].b];
}

/** How many other carbons a carbon is bonded to: 1 for 1°, 2 for 2°, 3 for 3°. */
export const degreeOf = (mol: Molecule, carbon: number): Degree =>
  neighbours(mol, carbon).filter(({ atom }) => mol.atoms[atom].element === 'C').length as Degree;

/** The carbon that is left with the plus once `hydrogen` has the H. */
export function cationAfter(mol: Molecule, hydrogen: number): number {
  const ends = alkeneEnds(mol);
  if (!ends.includes(hydrogen)) throw new Error(`"${mol.smiles}": no double bond there`);
  return ends[0] === hydrogen ? ends[1] : ends[0];
}

/** The carbons that get the H: the one that leaves the higher cation, or both if they are even. */
export function hydrogenGoesTo(mol: Molecule): number[] {
  const ends = alkeneEnds(mol);
  const left = ends.map((end) => degreeOf(mol, cationAfter(mol, end)));
  return ends.filter((_, index) => left[index] === Math.max(...left));
}

/** The molecule with the double bond made single, and `joins` on one of its carbons if given. */
function saturate(mol: Molecule, on?: { carbon: number; joins: Element }): Molecule {
  const [a, b] = alkeneEnds(mol);
  const bonds = mol.bonds.map((bond) =>
    bond.a === a && bond.b === b ? { ...bond, order: 1 as const } : bond
  );
  if (!on) return writeMolecule({ atoms: mol.atoms, bonds }, 0).mol;
  const graph = {
    atoms: [...mol.atoms, { element: on.joins, aromatic: false }],
    bonds: [...bonds, { a: on.carbon, b: mol.atoms.length, order: 1 as const, aromatic: false }],
  };
  return writeMolecule(graph, 0).mol;
}

/** The cation's skeleton, with the place of the plus. The hydrogens are not drawn. */
export function cationOf(mol: Molecule, hydrogen: number): { mol: Molecule; plus: number } {
  const [a, b] = alkeneEnds(mol);
  const graph = {
    atoms: mol.atoms,
    bonds: mol.bonds.map((bond) =>
      bond.a === a && bond.b === b ? { ...bond, order: 1 as const } : bond
    ),
  };
  const written = writeMolecule(graph, 0);
  return { mol: written.mol, plus: written.from.indexOf(cationAfter(mol, hydrogen)) };
}

/** What comes of it when the H goes on `hydrogen`. */
export const added = (mol: Molecule, hydrogen: number, adds: Adds): Molecule =>
  saturate(mol, { carbon: cationAfter(mol, hydrogen), joins: JOINS[adds] });

/** H₂ across the double bond. */
export const hydrogenated = (mol: Molecule): Molecule => saturate(mol);
