/**
 * A line drawing in words, for a screen reader: what each carbon is bonded to, as it is drawn.
 * The families, the names and the kinds of bonds are what a student is asked for, so none of
 * them is said here.
 */

import { neighbours, type Molecule, type Neighbour } from './molecule';

/** `2 og 3`, `2, 2 og 4`, `etýl og metýl`. */
export function listed(items: readonly (string | number)[]): string {
  const words = items.map(String);
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')} og ${words[words.length - 1]}`;
}

/** How a benzene ring looks in the drawing, in the words that follow `hringur`. */
export const DRAWN_RING = 'sem minni hringur er teiknaður inni í';

/** An atom that is not a carbon, as it stands on the carbon `from`. */
function otherAtom(
  mol: Molecule,
  { atom, bond }: Neighbour,
  from: number,
  nth: (id: number) => number
): string {
  const { element } = mol.atoms[atom];
  const word = element === 'O' ? 'súrefni' : 'nitur';
  if (bond.order > 1) return ` ${bond.order === 2 ? 'Tvítengt' : 'Þrítengt'} ${word}.`;
  const far = neighbours(mol, atom).filter((beyond) => beyond.atom !== from);
  if (far.length > 0) {
    const where = far.map((beyond) => nth(beyond.atom)).sort((a, b) => a - b);
    return ` ${element === 'O' ? 'Súrefni' : 'Nitur'} sem tengist ${
      where.length === 1 ? 'kolefni' : 'kolefnum'
    } ${listed(where)}.`;
  }
  if (element === 'O') return ' OH-hópur.';
  if (element === 'NO₂') return ' NO₂-hópur.';
  return element === 'N' ? ' NH₂-hópur.' : ` Halógenið ${element}.`;
}

/** One carbon of the drawing in words: which it is and what it is bonded to. */
export function describeCarbon(mol: Molecule, id: number, number?: number): string {
  // Only carbons are counted: an oxygen is said with the carbon it is drawn on.
  const carbons = mol.atoms.filter((atom) => atom.element === 'C').map((atom) => atom.id);
  const nth = (atom: number) => carbons.indexOf(atom) + 1;
  const every = neighbours(mol, id);
  const next = every.filter((other) => mol.atoms[other.atom].element === 'C');
  const bonded = next.map((other) => nth(other.atom)).sort((a, b) => a - b);
  const multiple = next
    .filter((other) => !other.bond.aromatic && other.bond.order > 1)
    .map(
      (other) =>
        ` ${other.bond.order === 2 ? 'Tvítengi' : 'Þrítengi'} við kolefni ${nth(other.atom)}.`
    )
    .join('');
  // Everything else as it is drawn: which family it makes is what the student is asked for.
  const others = every
    .filter((other) => mol.atoms[other.atom].element !== 'C')
    .map((other) => otherAtom(mol, other, id, nth))
    .join('');
  const tied =
    bonded.length === 0
      ? 'Tengist engu öðru kolefni.'
      : `Tengist ${bonded.length === 1 ? 'kolefni' : 'kolefnum'} ${listed(bonded)}.`;
  // The ring is described as it is drawn: its name is what the student is asked for.
  const benzene = mol.atoms[id].aromatic ? ` Í hring ${DRAWN_RING}.` : '';
  const numbered = number === undefined ? '' : ` Númer ${number}.`;
  return `Kolefni ${nth(id)} af ${carbons.length}. ${tied}${multiple}${others}${benzene}${numbered}`;
}
