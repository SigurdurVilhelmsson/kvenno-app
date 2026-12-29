/**
 * A molecule as a Fischer drawing: a chain that stands upright, with a carbon at every crossing.
 * The lines across point towards the reader and the lines up and down away from them, so which
 * side a group stands on is part of the molecule.
 *
 * The drawing is the data. The molecule it shows is read from it (`fischerMolecule`), and what
 * two drawings are to each other is worked out from their groups (`relationOf`).
 */

import { relationOfPlaces, type Relation } from './chirality';
import { parseSmiles, type Molecule } from './molecule';
import { sameMolecule } from './sameMolecule';

/**
 * The groups a drawing can hold, each as the line `molecule.ts` reads. A hydrogen is no line.
 * `=O` is a carbon of the chain that carries a double bond to oxygen, and nothing opposite it.
 */
const LINES = {
  '': '',
  '=O': '=O',
  H: '',
  OH: 'O',
  'NH₂': 'N',
  'CH₃': 'C',
  'CH₂OH': 'CO',
  CHO: 'C=O',
  COOH: 'C(=O)O',
} as const;

export type FischerGroup = keyof typeof LINES;

export interface Crossing {
  left: FischerGroup;
  right: FischerGroup;
}

export interface Fischer {
  top: FischerGroup;
  bottom: FischerGroup;
  /** From the top down. */
  crossings: readonly Crossing[];
}

export interface FischerAtoms {
  mol: Molecule;
  /** The carbon of each crossing. */
  crossings: number[];
  /** The carbon of the group at each end, or null where the group has none. */
  top: number | null;
  bottom: number | null;
}

/** The molecule of a drawing, and where in it the carbons of the drawing are. */
export function fischerMolecule({ top, bottom, crossings }: Fischer): FischerAtoms {
  let line = '';
  let atoms = 0;
  const write = (group: FischerGroup, bracket: boolean): number | null => {
    const part = LINES[group];
    const first = atoms;
    line += bracket && part ? `(${part})` : part;
    atoms += part.match(/[A-Z]/g)?.length ?? 0;
    return part.startsWith('C') ? first : null;
  };
  let topAt: number | null = null;
  const at = crossings.map(({ left, right }, index) => {
    const carbon = atoms;
    line += 'C';
    atoms += 1;
    if (index === 0) topAt = write(top, true);
    write(left, true);
    write(right, true);
    return carbon;
  });
  const bottomAt = write(bottom, false);
  return { mol: parseSmiles(line), crossings: at, top: topAt, bottom: bottomAt };
}

/** The carbon of a ketone in the chain (`ketósi`). Drawn with its oxygen on the right. */
export const CARBONYL: Crossing = { left: '', right: '=O' };
export const isCarbonyl = ({ right }: Crossing): boolean => right === '=O';

/** The sides of a crossing exchanged. A flat carbon with `=O` is the same either way. */
const exchanged = (crossing: Crossing): Crossing =>
  isCarbonyl(crossing) ? crossing : { left: crossing.right, right: crossing.left };

/** The drawing in a mirror that stands beside it. */
export const mirrored = (drawing: Fischer): Fischer => ({
  ...drawing,
  crossings: drawing.crossings.map(exchanged),
});

/** The drawing turned half round on the page: the same molecule. */
export const turnedOver = ({ top, bottom, crossings }: Fischer): Fischer => ({
  top: bottom,
  bottom: top,
  crossings: crossings.map(exchanged).reverse(),
});

const sameDrawing = (one: Fischer, other: Fischer) =>
  one.top === other.top &&
  one.bottom === other.bottom &&
  one.crossings.length === other.crossings.length &&
  one.crossings.every(
    ({ left, right }, index) =>
      left === other.crossings[index].left && right === other.crossings[index].right
  );

/**
 * What two drawings are to each other. With one crossing the four groups may stand in any order.
 * A longer chain is held against the other as drawn and turned half round, so two drawings of
 * one long chain have to share their ends.
 */
export function relationOf(one: Fischer, other: Fischer): Relation {
  if (!sameMolecule(fischerMolecule(one).mol, fischerMolecule(other).mol)) return 'other';
  if (one.crossings.length === 1) {
    const places = ({ top, bottom, crossings: [{ left, right }] }: Fischer) => [
      top,
      right,
      bottom,
      left,
    ];
    return relationOfPlaces(places(one), places(other));
  }
  const ways = [other, turnedOver(other)];
  if (!ways.some(({ top, bottom }) => top === one.top && bottom === one.bottom))
    throw new Error('Two drawings of one chain have to share their ends');
  if (ways.some((way) => sameDrawing(one, way))) return 'same';
  return ways.some((way) => sameDrawing(one, mirrored(way))) ? 'mirror' : 'other';
}
