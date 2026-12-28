/**
 * Electrons on the move: what a curved arrow does to the molecules it is drawn on.
 *
 * A scene is atoms, the bonds between them and the lone pairs on them, as a Lewis formula has
 * them. **No charge is written down.** It is counted from the electrons (`chargeOf`), so an
 * arrow that takes a pair from one atom and gives it to another moves the charge by itself, and
 * no scene can carry a wrong one.
 *
 * A curved arrow is a pair of electrons going from where it is to an atom (`Arrow`):
 *
 * - from a lone pair to another atom: a new bond between the two;
 * - from a bond to one of its own atoms: the bond breaks, or loses one of its two pairs, and
 *   the atom keeps them as a lone pair;
 * - from a bond to an atom outside it: the bond gives a pair to a new bond. The nearer end of
 *   the bond is the one that takes the atom (the first, where both are as near).
 *
 * **Any arrow is carried out, a wrong one too.** The atom that ends with more electrons than
 * its shell holds is then in the scene for the student to see (`overfull`): a carbon with five
 * bonds, a hydrogen with two. An arrow that starts where there is no pair to give moves nothing
 * (`gives`).
 */

import type { Element } from '@shared/engine/molecule';

/** A nitro group is drawn whole in a line drawing and never taken apart here. */
export type SceneElement = Exclude<Element, 'NO₂'> | 'H';

export interface SceneAtom {
  id: string;
  element: SceneElement;
  /** Where its letter stands, in px of the drawing. */
  x: number;
  y: number;
  /** Lone pairs. */
  pairs: number;
  /** Hydrogens that no arrow meets: a CH₃ group's three. */
  hydrogens: number;
  /** The angles its hydrogens are drawn at. Left out, they are written beside the letter. */
  drawn?: readonly number[];
  /** The side they are written on: `H₃C` or `CH₃`. */
  side?: 'left' | 'right';
}

export interface SceneBond {
  a: string;
  b: string;
  order: number;
}

export interface Scene {
  atoms: readonly SceneAtom[];
  bonds: readonly SceneBond[];
}

/** Where a pair of electrons is: on an atom, or in a bond. */
export type Source = { atom: string } | { bond: string };

export interface Arrow {
  from: Source;
  to: string;
}

const OUTER_ELECTRONS: Record<SceneElement, number> = {
  H: 1,
  C: 4,
  N: 5,
  O: 6,
  F: 7,
  Cl: 7,
  Br: 7,
  I: 7,
};

/** A bond's name: its two atoms, as written in the scene. */
export const bondKey = ({ a, b }: Pick<SceneBond, 'a' | 'b'>): string => `${a}-${b}`;

export const atomOf = (scene: Scene, id: string): SceneAtom => {
  const atom = scene.atoms.find((each) => each.id === id);
  if (!atom) throw new Error(`no atom "${id}" in the scene`);
  return atom;
};

export const bondOf = (scene: Scene, key: string): SceneBond => {
  const bond = scene.bonds.find((each) => bondKey(each) === key);
  if (!bond) throw new Error(`no bond "${key}" in the scene`);
  return bond;
};

/** The bonds on an atom, a double bond counted as two, its hydrogens' too. */
export const bondsOn = (scene: Scene, id: string): number =>
  scene.bonds
    .filter((bond) => bond.a === id || bond.b === id)
    .reduce((sum, bond) => sum + bond.order, atomOf(scene, id).hydrogens);

/** Outer electrons, less the lone pairs' and one for each bond. */
export function chargeOf(scene: Scene, id: string): number {
  const { element, pairs } = atomOf(scene, id);
  return OUTER_ELECTRONS[element] - 2 * pairs - bondsOn(scene, id);
}

/** Whether an atom has more electrons round it than its shell holds: two for H, else eight. */
export function isOverfull(scene: Scene, id: string): boolean {
  const { element, pairs } = atomOf(scene, id);
  return 2 * (pairs + bondsOn(scene, id)) > (element === 'H' ? 2 : 8);
}

export const overfull = (scene: Scene): SceneAtom[] =>
  scene.atoms.filter(({ id }) => isOverfull(scene, id));

/** Whether there is a pair of electrons to take from here. */
export const gives = (scene: Scene, from: Source): boolean =>
  'atom' in from ? atomOf(scene, from.atom).pairs > 0 : bondOf(scene, from.bond).order > 0;

const joins = (bond: SceneBond, a: string, b: string) =>
  (bond.a === a && bond.b === b) || (bond.a === b && bond.b === a);

/** One more bond between two atoms: a new one, or a single bond made double. */
function tie(bonds: readonly SceneBond[], a: string, b: string): SceneBond[] {
  return bonds.some((bond) => joins(bond, a, b))
    ? bonds.map((bond) => (joins(bond, a, b) ? { ...bond, order: bond.order + 1 } : bond))
    : [...bonds, { a, b, order: 1 }];
}

/** The scene once the arrows have been followed, one after another. */
export function push(scene: Scene, arrows: readonly Arrow[]): Scene {
  return arrows.reduce<Scene>((now, { from, to }) => {
    if ('bond' in from && !now.bonds.some((bond) => bondKey(bond) === from.bond)) return now;
    if (!gives(now, from)) return now;
    if ('atom' in from) {
      if (from.atom === to) return now;
      return {
        atoms: now.atoms.map((atom) =>
          atom.id === from.atom ? { ...atom, pairs: atom.pairs - 1 } : atom
        ),
        bonds: tie(now.bonds, from.atom, to),
      };
    }
    const { a, b } = bondOf(now, from.bond);
    const bonds = now.bonds
      .map((bond) => (bondKey(bond) === from.bond ? { ...bond, order: bond.order - 1 } : bond))
      .filter((bond) => bond.order > 0);
    if (to === a || to === b) {
      return {
        atoms: now.atoms.map((atom) =>
          atom.id === to ? { ...atom, pairs: atom.pairs + 1 } : atom
        ),
        bonds,
      };
    }
    const target = atomOf(now, to);
    const far = (id: string) => {
      const { x, y } = atomOf(now, id);
      return Math.hypot(x - target.x, y - target.y);
    };
    return { atoms: now.atoms, bonds: tie(bonds, far(b) < far(a) - 1 ? b : a, to) };
  }, scene);
}

/** Whether two scenes hold the same bonds and the same lone pairs, wherever they are drawn. */
export function sameScene(one: Scene, other: Scene): boolean {
  const bonds = (scene: Scene) =>
    scene.bonds
      .map(({ a, b, order }) => `${[a, b].sort().join('-')}:${order}`)
      .sort()
      .join(' ');
  const pairs = (scene: Scene) =>
    scene.atoms
      .map(({ id, pairs: count }) => `${id}:${count}`)
      .sort()
      .join(' ');
  return bonds(one) === bonds(other) && pairs(one) === pairs(other);
}
