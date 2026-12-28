/**
 * Oxidation and reduction of organic molecules, by structure. An oxidiser takes H off a carbon
 * that has an O, or puts an O in: a 1° alcohol becomes an aldehyde and then an acid, a 2° one a
 * ketone, a 3° one nothing. A reducer goes the same way back. No product is stored.
 */

import { hydrogensOn, neighbours, type Bond, type Molecule } from '@shared/engine/molecule';
import { writeMolecule } from '@shared/engine/writeMolecule';

import { hydrogenated } from './addition';

/**
 * What the molecule is treated with. A mild oxidiser stops at the aldehyde. A strong reducer
 * (LiAlH₄) takes an acid all the way to the alcohol, and H₂ with Pt saturates a C=C.
 */
export type Agent = 'mild' | 'strong' | 'reducer' | 'hydrogen';

/** What the carbon of the group is: its bonds to O and to H, which the reaction changes. */
export type Centre = 'alcohol' | 'aldehyde' | 'ketone' | 'acid' | 'alkene';

export interface Reactive {
  /** The carbon the reaction is at; for an alkene the first of its two. */
  carbon: number;
  kind: Centre;
}

const oxygens = (mol: Molecule, carbon: number) =>
  neighbours(mol, carbon).filter(({ atom }) => mol.atoms[atom].element === 'O');

/** The one place of the molecule that is oxidised or reduced here. */
export function reactiveCarbon(mol: Molecule): Reactive {
  for (const { id, element } of mol.atoms) {
    if (element !== 'C') continue;
    const held = oxygens(mol, id);
    if (held.length === 0) continue;
    const double = held.some(({ bond }) => bond.order === 2);
    if (!double) return { carbon: id, kind: 'alcohol' };
    if (held.length === 2) return { carbon: id, kind: 'acid' };
    return { carbon: id, kind: hydrogensOn(mol, id) > 0 ? 'aldehyde' : 'ketone' };
  }
  const alkene = mol.bonds.find(({ order }) => order === 2);
  if (alkene) return { carbon: alkene.a, kind: 'alkene' };
  throw new Error(`"${mol.smiles}": nothing here is oxidised or reduced`);
}

/** The molecule with the carbon's bonds to O as asked for: its O single or double, one more OH. */
function withOxygens(mol: Molecule, carbon: number, double: boolean, hydroxyl: boolean): Molecule {
  const [kept] = oxygens(mol, carbon).sort((x, y) => y.bond.order - x.bond.order);
  const gone = oxygens(mol, carbon).filter(({ atom }) => atom !== kept.atom);
  const bonds: Pick<Bond, 'a' | 'b' | 'order' | 'aromatic'>[] = mol.bonds
    .filter((bond) => !gone.some((next) => next.bond === bond))
    .map((bond) => (bond === kept.bond ? { ...bond, order: double ? 2 : 1 } : bond));
  if (!hydroxyl) return writeMolecule({ atoms: mol.atoms, bonds }, 0).mol;
  const graph = {
    atoms: [...mol.atoms, { element: 'O' as const, aromatic: false }],
    bonds: [...bonds, { a: carbon, b: mol.atoms.length, order: 1 as const, aromatic: false }],
  };
  return writeMolecule(graph, 0).mol;
}

/** What the agent makes of the molecule, or null where nothing happens. */
export function treated(mol: Molecule, agent: Agent): Molecule | null {
  const { carbon, kind } = reactiveCarbon(mol);
  const hydrogens = hydrogensOn(mol, carbon);
  if (agent === 'hydrogen') return kind === 'alkene' ? hydrogenated(mol) : null;
  if (agent === 'reducer') {
    return kind === 'acid' || kind === 'aldehyde' || kind === 'ketone'
      ? withOxygens(mol, carbon, false, false)
      : null;
  }
  if (kind === 'alcohol' && hydrogens > 0) {
    return withOxygens(mol, carbon, true, agent === 'strong' && hydrogens > 1);
  }
  if (kind === 'aldehyde' && agent === 'strong') return withOxygens(mol, carbon, true, true);
  return null;
}

/** How many bonds the carbon has to O and to H: what is counted to tell the two apart. */
export function countBonds(mol: Molecule, carbon: number): { oxygen: number; hydrogen: number } {
  return {
    oxygen: oxygens(mol, carbon).reduce((sum, { bond }) => sum + bond.order, 0),
    hydrogen: hydrogensOn(mol, carbon),
  };
}
