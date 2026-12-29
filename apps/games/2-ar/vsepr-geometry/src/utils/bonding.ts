/**
 * σ and π bonds and svigrúmablöndun, read off a molecule's atoms and bonds.
 *
 * The book's rules (Efnafræði 2e, kafli 8, m68745 and m68746): an atom's svigrúmablöndun
 * follows the regions of electron density round it, a multiple bond being one region. Two
 * bonded atoms share one σ bond, a double bond adds one π bond and a triple bond two. So
 * nothing about a molecule is stored but its structure.
 */
import { hydrogensOn, neighbours, type Molecule } from '@shared/engine/molecule';

export type CarbonHybrid = 'sp' | 'sp²' | 'sp³';

export const CARBON_HYBRIDS: readonly CarbonHybrid[] = ['sp³', 'sp²', 'sp'];

/** The regions of electron density each name stands for. */
export const REGIONS: Record<CarbonHybrid, number> = { sp: 2, 'sp²': 3, 'sp³': 4 };

export const carbonsOf = (mol: Molecule): number[] =>
  mol.atoms.filter((atom) => atom.element === 'C').map((atom) => atom.id);

/** The regions round a carbon: one for each atom it is bonded to, its hydrogens too. */
export const regionsOn = (mol: Molecule, id: number): number =>
  neighbours(mol, id).length + hydrogensOn(mol, id);

export function hybridOn(mol: Molecule, id: number): CarbonHybrid {
  const regions = regionsOn(mol, id);
  const found = CARBON_HYBRIDS.find((name) => REGIONS[name] === regions);
  if (!found || mol.atoms[id].element !== 'C')
    throw new Error(`"${mol.smiles}": no svigrúmablöndun for atom ${id}`);
  return found;
}

export interface BondCounts {
  sigma: number;
  pi: number;
  /** Pairs of bonded atoms the drawing shows. */
  drawn: number;
  /** Bonds to hydrogen, which the drawing leaves out. */
  toHydrogen: number;
  /** Those of them on an oxygen or a nitrogen, whose H stands in the letters. */
  onLetters: number;
  /** Every line of the drawing, a double bond being two. */
  lines: number;
  doubles: number;
  triples: number;
}

export function countBonds(mol: Molecule): BondCounts {
  // A benzene ring drawn with a circle has no double bonds to count: it is written with them.
  if (mol.bonds.some((bond) => bond.aromatic))
    throw new Error(`"${mol.smiles}": write the ring with its double bonds`);
  const hydrogens = (letters: boolean) =>
    mol.atoms
      .filter((atom) => !letters || atom.element !== 'C')
      .reduce((sum, atom) => sum + hydrogensOn(mol, atom.id), 0);
  const drawn = mol.bonds.length;
  const toHydrogen = hydrogens(false);
  const lines = mol.bonds.reduce((sum, bond) => sum + bond.order, 0);
  return {
    sigma: drawn + toHydrogen,
    pi: lines - drawn,
    drawn,
    toHydrogen,
    onLetters: hydrogens(true),
    lines,
    doubles: mol.bonds.filter((bond) => bond.order === 2).length,
    triples: mol.bonds.filter((bond) => bond.order === 3).length,
  };
}
