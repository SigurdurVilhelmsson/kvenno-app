/**
 * The groups on a carbon, and whether it is a chirality centre (`hendnimiðja`).
 *
 * Two groups are the same when the molecule can be laid over itself with the carbon in its place
 * and the one group on the other. That holds for a ring too, where the two ways round it are the
 * two groups, so no molecule here says which of its carbons are centres.
 *
 * What is not covered: a carbon whose two groups are alike but for being each other's mirror
 * image. The games pose none (`isCentre` calls it no centre).
 */

import { hydrogensOn, neighbours, type Molecule } from './molecule';
import { canLayOver } from './sameMolecule';

export interface CarbonGroup {
  /** The atom the group starts at, or null for a hydrogen. */
  atom: number | null;
  /** The group as it is written: `H`, `OH`, `CH₂CH₃`. The way round a ring lists its atoms. */
  text: string;
  /** Groups with the same number are the same. */
  kind: number;
}

const SMALL = ['', '', '₂', '₃'];

/** An atom with its hydrogens: `CH₂`, `OH`, `Br`. */
const atomText = (mol: Molecule, id: number): string => {
  const count = hydrogensOn(mol, id);
  return `${mol.atoms[id].element}${count > 0 ? `H${SMALL[count]}` : ''}`;
};

/** A branch written on one line, away from the atom `back`. */
function branchText(mol: Molecule, id: number, back: number): string {
  if (mol.ringOf[id] !== null) throw new Error(`"${mol.smiles}": a ring on the group is not drawn`);
  const onward = neighbours(mol, id).filter(({ atom }) => atom !== back);
  const carbonyl = onward.find(
    ({ atom, bond }) => bond.order === 2 && mol.atoms[atom].element === 'O'
  );
  if (mol.atoms[id].element === 'C' && carbonyl) {
    const rest = onward.filter((next) => next !== carbonyl);
    if (rest.length === 0) return 'CHO';
    const text = branchText(mol, rest[0].atom, id);
    return text === 'OH' ? 'COOH' : `CO${text}`;
  }
  const parts = onward.map(({ atom, bond }) => ({
    text: branchText(mol, atom, id),
    bond: bond.order === 2 ? '=' : bond.order === 3 ? '≡' : '',
  }));
  const own = atomText(mol, id);
  // Branches that are the same are written once, with their number: `CH(CH₃)₂`.
  if (parts.length > 1 && parts.every(({ text }) => text === parts[0].text))
    return `${own}(${parts[0].text})${SMALL[parts.length]}`;
  const inOrder = [...parts].sort((a, b) => a.text.length - b.text.length);
  return inOrder.reduce(
    (line, { text, bond }, index) =>
      line + (index < inOrder.length - 1 ? `(${bond}${text})` : `${bond}${text}`),
    own
  );
}

/** The way round a ring from the carbon `from`, starting at `first`: each atom it passes. */
function roundText(mol: Molecule, from: number, first: number): string {
  const ring = mol.rings[mol.ringOf[from]!];
  const at = ring.indexOf(from);
  const step = ring[(at + 1) % ring.length] === first ? 1 : -1;
  const passed = ring
    .slice(1)
    .map((_, index) => ring[(at + step * (index + 1) + ring.length * 2) % ring.length]);
  return passed
    .map((id) => {
      const off = neighbours(mol, id).filter(({ atom }) => !ring.includes(atom));
      const own = mol.atoms[id].element;
      if (off.length === 1 && off[0].bond.order === 2) return `${own}O`;
      if (off.length === 1) return `${atomText(mol, id)}(${branchText(mol, off[0].atom, id)})`;
      return atomText(mol, id);
    })
    .join('–');
}

/** The groups on a carbon with single bonds alone: four, its hydrogens among them. */
export function groupsAt(mol: Molecule, carbon: number): CarbonGroup[] {
  const kinds: number[] = [];
  const groups: CarbonGroup[] = neighbours(mol, carbon).map(({ atom }) => {
    const like = kinds.find((first) =>
      canLayOver(mol, mol, [
        [carbon, carbon],
        [first, atom],
      ])
    );
    if (like === undefined) kinds.push(atom);
    const round = mol.ringOf[carbon] !== null && mol.ringOf[atom] === mol.ringOf[carbon];
    return {
      atom,
      text: round ? roundText(mol, carbon, atom) : branchText(mol, atom, carbon),
      kind: like === undefined ? kinds.length - 1 : kinds.indexOf(like),
    };
  });
  const hydrogens = Array.from({ length: hydrogensOn(mol, carbon) }, () => ({
    atom: null,
    text: 'H',
    kind: kinds.length,
  }));
  return [...groups, ...hydrogens];
}

/** How many different groups a carbon carries. */
export const kindsAt = (mol: Molecule, carbon: number): number =>
  new Set(groupsAt(mol, carbon).map(({ kind }) => kind)).size;

/** Whether an atom has single bonds alone, so that there is room for four groups on it. */
export const isSaturated = (mol: Molecule, id: number): boolean =>
  mol.atoms[id].element === 'C' &&
  neighbours(mol, id).every(({ bond }) => bond.order === 1 && !bond.aromatic);

/** Whether an atom is a carbon with four different groups. */
export function isCentre(mol: Molecule, id: number): boolean {
  if (!isSaturated(mol, id) || hydrogensOn(mol, id) > 1) return false;
  const around = neighbours(mol, id).map(({ atom }) => atom);
  return around.every((one, index) =>
    around.slice(index + 1).every(
      (other) =>
        !canLayOver(mol, mol, [
          [id, id],
          [one, other],
        ])
    )
  );
}

/** Every chirality centre of a molecule, in the order its atoms were written. */
export const centresOf = (mol: Molecule): number[] =>
  mol.atoms.filter(({ id }) => isCentre(mol, id)).map(({ id }) => id);

/** What two pictures of molecules are to each other. */
export type Relation = 'same' | 'mirror' | 'other';

/**
 * Four groups on four places of a tetrahedron, held against four others on the same places. An
 * even number of exchanges is a turn of the molecule, an odd one gives its mirror image.
 */
export function relationOfPlaces(one: readonly string[], other: readonly string[]): Relation {
  if ([...one].sort().join() !== [...other].sort().join()) return 'other';
  if (new Set(one).size < one.length) return 'same';
  const now = [...one];
  let exchanges = 0;
  other.forEach((group, place) => {
    if (now[place] === group) return;
    const from = now.indexOf(group);
    [now[place], now[from]] = [now[from], now[place]];
    exchanges += 1;
  });
  return exchanges % 2 === 0 ? 'same' : 'mirror';
}
