import { nameMolecule } from '@shared/engine/iupac';
import { parseSmiles, type Molecule } from '@shared/engine/molecule';
import { sameMolecule } from '@shared/engine/sameMolecule';

/**
 * A molecule as a student puts it together from its name: a chain or a ring with numbered
 * carbons, double bonds along it, and pieces hung on the carbons. The pieces are the ones the
 * booklet's names speak of, written as in its formulas. An acid, an amide or an ester is no
 * piece of its own: it is `=O` with another piece on the same carbon, as it is drawn.
 *
 * What is built is turned into the line `molecule.ts` reads, so the drawing, the name and the
 * comparison with the molecule asked for all rest on the same atoms and bonds.
 */

export type PieceId =
  'metyl' | 'etyl' | 'isopropyl' | 'klor' | 'hydroxy' | 'oxo' | 'amino' | 'metoxy';

interface Piece {
  /** As the student reads it. */
  label: string;
  /** What hangs on the carbon, in the notation of `molecule.ts`. */
  smiles: string;
  /** How many of the carbon's four bonds it takes. */
  bonds: 1 | 2;
}

export const PIECES: Record<PieceId, Piece> = {
  metyl: { label: 'CH₃', smiles: 'C', bonds: 1 },
  etyl: { label: 'CH₂CH₃', smiles: 'CC', bonds: 1 },
  isopropyl: { label: 'CH(CH₃)₂', smiles: 'C(C)C', bonds: 1 },
  klor: { label: 'Cl', smiles: 'Cl', bonds: 1 },
  hydroxy: { label: 'OH', smiles: 'O', bonds: 1 },
  oxo: { label: '=O', smiles: '=O', bonds: 2 },
  amino: { label: 'NH₂', smiles: 'N', bonds: 1 },
  metoxy: { label: 'OCH₃', smiles: 'OC', bonds: 1 },
};
export const PIECE_IDS = Object.keys(PIECES) as PieceId[];

export type ParentKind = 'chain' | 'ring';

export interface Structure {
  kind: ParentKind;
  /** The carbons of the chain or the ring. */
  size: number;
  /** The carbons a double bond starts at: 2 is the bond between carbons 2 and 3. */
  double: readonly number[];
  pieces: readonly { at: number; piece: PieceId }[];
}

export const MIN_SIZE = 3;
export const MAX_SIZE = 7;

/** The carbon after `at`, or null at the end of a chain. */
export const after = ({ kind, size }: Structure, at: number): number | null =>
  at < size ? at + 1 : kind === 'ring' ? 1 : null;
const before = ({ kind, size }: Structure, at: number): number | null =>
  at > 1 ? at - 1 : kind === 'ring' ? size : null;

/** How many of a carbon's four bonds are free. Hydrogens hold them, and are not drawn. */
export function room(structure: Structure, at: number): number {
  const previous = before(structure, at);
  const along =
    (after(structure, at) === null ? 0 : structure.double.includes(at) ? 2 : 1) +
    (previous === null ? 0 : structure.double.includes(previous) ? 2 : 1);
  const hung = structure.pieces
    .filter((each) => each.at === at)
    .reduce((sum, { piece }) => sum + PIECES[piece].bonds, 0);
  return 4 - along - hung;
}

export interface Built {
  mol: Molecule;
  /** The atom of carbon 1, 2 … of the chain or the ring. */
  carbons: number[];
}

export function build(structure: Structure): Built {
  const { kind, size, double, pieces } = structure;
  const carbons: number[] = [];
  let atoms = 0;
  let line = '';
  for (let at = 1; at <= size; at++) {
    if (at > 1 && double.includes(at - 1)) line += '=';
    line += 'C';
    carbons.push(atoms++);
    if (kind === 'ring' && at === 1) line += '1';
    // The bond that closes the ring lies between its last carbon and its first.
    if (kind === 'ring' && at === size) line += double.includes(size) ? '=1' : '1';
    for (const each of pieces.filter((piece) => piece.at === at)) {
      const { smiles } = PIECES[each.piece];
      line += `(${smiles})`;
      atoms += (smiles.match(/Cl|[A-Z]/g) ?? []).length;
    }
  }
  return { mol: parseSmiles(line), carbons };
}

/** The name of a structure, or null where the booklet's rules have none for it. */
export function nameOf(structure: Structure): string | null {
  try {
    return nameMolecule(build(structure).mol).name;
  } catch {
    return null;
  }
}

export const sameStructure = (a: Structure, b: Structure): boolean =>
  sameMolecule(build(a).mol, build(b).mol);
