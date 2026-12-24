/**
 * Where a hydrogen bond can act between two molecules, worked out from the atoms and bonds of
 * each and never stored: the practice „Hvar verkar vetnistengið?“ and Kanna's drawings read it.
 *
 * The rule is the book's (ch10/m68761): a hydrogen atom bound to N, O or F in one molecule is
 * drawn to an N, O or F atom with a lone pair in the other. So a bond needs a giver, an H whose
 * one bond is to N, O or F, and a taker, an N, O or F atom that has a lone pair left over.
 */

export type Element = 'H' | 'C' | 'N' | 'O' | 'F';

export interface Atom {
  id: string;
  element: Element;
  /** Hydrogens written in the same cell, as in the CH₃ of a drawn skeleton. */
  hydrogens: number;
  /** Place on the drawing's grid, in cells. */
  x: number;
  y: number;
}

export interface Molecule {
  name: string;
  formula: string;
  atoms: Atom[];
  bonds: [string, string][];
}

export type Side = 0 | 1;
export interface Pair {
  molecules: [Molecule, Molecule];
}

/** The pair of atoms a student marks, or that no hydrogen bond forms. */
export type Answer = readonly [string, string] | 'ekkert';

/** Valence electrons, and the bonds each element makes in a neutral molecule. */
const VALENCE: Record<Element, number> = { H: 1, C: 4, N: 5, O: 6, F: 7 };
const BONDS: Record<Element, number> = { H: 1, C: 4, N: 3, O: 2, F: 1 };
const ELECTRONEGATIVE: readonly Element[] = ['N', 'O', 'F'];

export const sideOf = (pair: Pair, id: string): Side | null => {
  const at = pair.molecules.findIndex((m) => m.atoms.some((a) => a.id === id));
  return at < 0 ? null : (at as Side);
};

export const atomOf = (pair: Pair, id: string): Atom => {
  const found = pair.molecules.flatMap((m) => m.atoms).find((a) => a.id === id);
  if (!found) throw new Error(`no atom ${id}`);
  return found;
};

/** The atoms an atom is bound to, in its own molecule. */
export const neighbours = (molecule: Molecule, id: string): Atom[] =>
  molecule.bonds
    .filter(([a, b]) => a === id || b === id)
    .map(([a, b]) => molecule.atoms.find((atom) => atom.id === (a === id ? b : a))!)
    .filter(Boolean);

/** Bonds an atom has: the drawn ones and the hydrogens written in its cell. */
export const bondCount = (molecule: Molecule, atom: Atom): number =>
  neighbours(molecule, atom.id).length + atom.hydrogens;

/** Lone pairs left on an atom once its bonds are made. */
export const lonePairs = (molecule: Molecule, atom: Atom): number =>
  Math.max(0, (VALENCE[atom.element] - bondCount(molecule, atom)) / 2);

/**
 * Throws unless every atom has the bonds its element makes in a neutral molecule, so that a
 * drawing with a hydrogen missing cannot pass as a molecule and skew the lone-pair count.
 */
export function assertWhole(molecule: Molecule): void {
  const ids = new Set(molecule.atoms.map((a) => a.id));
  if (ids.size !== molecule.atoms.length) throw new Error(`${molecule.formula}: an id twice`);
  for (const [a, b] of molecule.bonds)
    if (!ids.has(a) || !ids.has(b)) throw new Error(`${molecule.formula}: bond to no atom`);
  for (const atom of molecule.atoms) {
    const has = bondCount(molecule, atom);
    if (has !== BONDS[atom.element])
      throw new Error(`${molecule.formula}: ${atom.id} has ${has} bonds`);
    if (atom.hydrogens > 0 && atom.element !== 'C')
      throw new Error(`${molecule.formula}: only carbon carries hydrogens in its cell`);
  }
}

/** A hydrogen that can give a hydrogen bond: drawn alone and bound to N, O or F. */
export const isGiver = (molecule: Molecule, atom: Atom): boolean =>
  atom.element === 'H' &&
  neighbours(molecule, atom.id).some((n) => ELECTRONEGATIVE.includes(n.element));

/** An atom that can take one: N, O or F with a lone pair. */
export const isTaker = (molecule: Molecule, atom: Atom): boolean =>
  ELECTRONEGATIVE.includes(atom.element) && lonePairs(molecule, atom) >= 1;

/** Every hydrogen bond the two molecules can make with each other, as `[H, N/O/F]`. */
export function hydrogenBonds(pair: Pair): [string, string][] {
  const out: [string, string][] = [];
  for (const from of [0, 1] as const) {
    const giving = pair.molecules[from];
    const taking = pair.molecules[from === 0 ? 1 : 0];
    for (const h of giving.atoms)
      if (isGiver(giving, h))
        for (const t of taking.atoms) if (isTaker(taking, t)) out.push([h.id, t.id]);
  }
  return out;
}

const distance = (a: Atom, b: Atom) => Math.hypot(a.x - b.x, a.y - b.y);

/** The bond the drawing shows as the answer: the two atoms that stand nearest each other. */
export function nearestBond(pair: Pair): [string, string] | null {
  const all = hydrogenBonds(pair);
  if (all.length === 0) return null;
  return all.reduce((best, bond) =>
    distance(atomOf(pair, bond[0]), atomOf(pair, bond[1])) <
    distance(atomOf(pair, best[0]), atomOf(pair, best[1]))
      ? bond
      : best
  );
}

/** A marked pair as `[H, N/O/F]` where it is a hydrogen bond, in whichever order it was marked. */
export function asBond(pair: Pair, answer: Answer): [string, string] | null {
  if (answer === 'ekkert') return null;
  const [a, b] = answer;
  return hydrogenBonds(pair).find(([h, t]) => (h === a && t === b) || (h === b && t === a)) ?? null;
}

export const isRight = (pair: Pair, answer: Answer): boolean =>
  answer === 'ekkert' ? hydrogenBonds(pair).length === 0 : asBond(pair, answer) !== null;

/**
 * What is wrong with a wrong answer, in the order a teacher would say it:
 *
 * - `getur-myndast`: „ekkert“ was chosen, and a bond can form;
 * - `samgilt-tengi`: the two atoms are bound to each other in one molecule;
 * - `sama-sameind`: both are in one molecule;
 * - `ekkert-vetni`: neither is a hydrogen atom drawn alone;
 * - `tvo-vetni`: both are hydrogen atoms;
 * - `vetni-a-kolefni`: the hydrogen is bound to carbon;
 * - `ekkert-rafeindapar`: the other atom is not N, O or F with a lone pair.
 */
export type Slip =
  | 'getur-myndast'
  | 'samgilt-tengi'
  | 'sama-sameind'
  | 'ekkert-vetni'
  | 'tvo-vetni'
  | 'vetni-a-kolefni'
  | 'ekkert-rafeindapar';

export function slipOf(pair: Pair, answer: Answer): Slip | null {
  if (isRight(pair, answer)) return null;
  if (answer === 'ekkert') return 'getur-myndast';
  const [a, b] = answer;
  const sideA = sideOf(pair, a);
  const sideB = sideOf(pair, b);
  if (sideA === null || sideB === null) throw new Error('an atom of no molecule');
  if (sideA === sideB) {
    const bound = neighbours(pair.molecules[sideA], a).some((n) => n.id === b);
    return bound ? 'samgilt-tengi' : 'sama-sameind';
  }
  const first = atomOf(pair, a);
  const second = atomOf(pair, b);
  const hydrogens = [first, second].filter((atom) => atom.element === 'H');
  if (hydrogens.length === 0) {
    // A CH₃ marked against N, O or F: the student means its hydrogens, which sit on carbon.
    const carbon = [first, second].find((atom) => atom.element === 'C' && atom.hydrogens > 0);
    const other = carbon === first ? second : first;
    return carbon && ELECTRONEGATIVE.includes(other.element) ? 'vetni-a-kolefni' : 'ekkert-vetni';
  }
  if (hydrogens.length === 2) return 'tvo-vetni';
  const h = hydrogens[0];
  const hSide = h === first ? sideA : sideB;
  if (!isGiver(pair.molecules[hSide], h)) return 'vetni-a-kolefni';
  return 'ekkert-rafeindapar';
}

/** Marks an atom: a second tap unmarks it, and a third atom takes the place of the first. */
export function tap(marked: readonly string[], id: string): string[] {
  if (marked.includes(id)) return marked.filter((m) => m !== id);
  return [...marked, id].slice(-2);
}
