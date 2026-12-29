/**
 * A new group on a benzene ring: which places it mainly takes, read from the groups that are
 * there already, and the molecules that makes. Nothing about a group is stored: whether it sends
 * the next one to ortó and para or to meta is read from the atom it is bonded to the ring with.
 */

import { neighbours, parseSmiles, type Molecule } from '@shared/engine/molecule';
import { sameMolecule } from '@shared/engine/sameMolecule';
import { writeMolecule } from '@shared/engine/writeMolecule';

export type Place = 'orto' | 'meta' | 'para';
export type NewGroup = 'Cl' | 'Br' | 'CH₃' | 'NO₂';

/** How each new group is written, joined to the ring at its first atom. */
const WRITTEN: Record<NewGroup, 'Cl' | 'Br' | 'C' | 'NO₂'> = {
  Cl: 'Cl',
  Br: 'Br',
  'CH₃': 'C',
  'NO₂': 'NO₂',
};

/** The benzene ring, as its six carbons in the order one walks round it. */
export const ringOfSix = (mol: Molecule): number[] =>
  mol.rings.find((ring) => mol.atoms[ring[0]].aromatic)!;

/** The groups on the ring: the place in the ring, and the atom that is bonded to it. */
export function groupsOn(mol: Molecule): { at: number; atom: number }[] {
  const ring = ringOfSix(mol);
  return ring.flatMap((carbon, at) =>
    neighbours(mol, carbon)
      .filter(({ atom }) => !ring.includes(atom))
      .map(({ atom }) => ({ at, atom }))
  );
}

/**
 * Where a group sends the next one. A group whose first atom has a double bond to oxygen (`CHO`,
 * `COOH`, `NO₂`) pulls electrons out of the ring and sends it to meta. The others send it to
 * ortó and para: they have a lone pair on the first atom, or are carbon chains.
 */
export function sends(mol: Molecule, atom: number): 'meta' | 'orto-para' {
  const { element } = mol.atoms[atom];
  if (element === 'NO₂') return 'meta';
  if (element !== 'C') return 'orto-para';
  return neighbours(mol, atom).some(
    (next) => mol.atoms[next.atom].element === 'O' && next.bond.order === 2
  )
    ? 'meta'
    : 'orto-para';
}

/** The place `to` as seen from the place `from`, both counted round the ring. */
export function placeFrom(from: number, to: number): Place {
  const steps = Math.min((to - from + 6) % 6, (from - to + 6) % 6);
  return steps === 1 ? 'orto' : steps === 2 ? 'meta' : 'para';
}

/**
 * The carbons where the next group mainly lands. Two groups that point to different places are
 * refused: what happens then is weighed case by case, and the course does not teach how.
 */
export function landsOn(mol: Molecule): number[] {
  const ring = ringOfSix(mol);
  const groups = groupsOn(mol);
  const taken = groups.map(({ at }) => at);
  const free = ring.map((_, at) => at).filter((at) => !taken.includes(at));
  const wanted = groups.map(({ at, atom }) =>
    free.filter((to) => (placeFrom(at, to) === 'meta') === (sends(mol, atom) === 'meta'))
  );
  const [first = free, ...others] = wanted;
  if (others.some((other) => String(other) !== String(first)))
    throw new Error(`"${mol.smiles}": the groups on the ring point to different places`);
  return first.map((at) => ring[at]);
}

/** The ring with the new group on one of its carbons. */
export function placeOn(mol: Molecule, carbon: number, group: NewGroup): Molecule {
  const [added] = parseSmiles(WRITTEN[group]).atoms;
  const graph = {
    atoms: [...mol.atoms, added],
    bonds: [...mol.bonds, { a: carbon, b: mol.atoms.length, order: 1 as const, aromatic: false }],
  };
  return writeMolecule(graph, 0).mol;
}

/** What the reaction mainly makes: one molecule for each place that is not another's mirror. */
export function ringProducts(mol: Molecule, group: NewGroup): { mol: Molecule; carbon: number }[] {
  const made: { mol: Molecule; carbon: number }[] = [];
  for (const carbon of landsOn(mol)) {
    const product = placeOn(mol, carbon, group);
    if (!made.some((other) => sameMolecule(other.mol, product)))
      made.push({ mol: product, carbon });
  }
  return made;
}
