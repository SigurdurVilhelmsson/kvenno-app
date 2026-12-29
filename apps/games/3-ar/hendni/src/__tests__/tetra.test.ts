import { describe, expect, it } from 'vitest';

import { relationOfPlaces } from '@shared/engine/chirality';

import {
  bestPosition,
  formula,
  inWords,
  matches,
  mirrored,
  PLACES,
  positions,
  SNUA,
  turned,
  VELTA,
  type Groups,
} from '../engine/tetra';

const CHIRAL: Groups = ['H', 'F', 'Cl', 'Br'];

/** Which hand the four are: the sign of the box three of the corners span, seen from the first. */
const hand = (groups: Groups, order: Groups) => {
  const [a, b, c, d] = order.map((group) => PLACES[groups.indexOf(group)]);
  const [u, v, w] = [b, c, d].map((point) => point.map((value, axis) => value - a[axis]));
  return Math.sign(
    u[0] * (v[1] * w[2] - v[2] * w[1]) -
      u[1] * (v[0] * w[2] - v[2] * w[0]) +
      u[2] * (v[0] * w[1] - v[1] * w[0])
  );
};

describe('the model on screen', () => {
  it('stands on the corners of a tetrahedron', () => {
    for (const [at, one] of PLACES.entries()) {
      expect(Math.hypot(...one)).toBeCloseTo(1);
      for (const other of PLACES.slice(at + 1))
        expect(one.reduce((sum, value, axis) => sum + value * other[axis], 0)).toBeCloseTo(-1 / 3);
    }
  });

  it('is the same after three turns, and never its mirror image', () => {
    for (const turn of [SNUA, VELTA]) {
      const once = turned(CHIRAL, turn);
      expect(once).not.toEqual(CHIRAL);
      expect(hand(once, CHIRAL)).toBe(hand(CHIRAL, CHIRAL));
      expect(turned(turned(once, turn), turn)).toEqual(CHIRAL);
    }
    expect(hand(mirrored(CHIRAL), CHIRAL)).toBe(-hand(CHIRAL, CHIRAL));
  });

  it('has twelve positions, all reached by the two turns', () => {
    const all = positions(CHIRAL);
    expect(new Set(all.map((each) => each.join())).size).toBe(12);
    expect(all).toHaveLength(12);
    // The other twelve ways to set four groups on four corners are the mirror image's.
    for (const each of all) expect(relationOfPlaces(CHIRAL, each)).toBe('same');
    for (const each of positions(mirrored(CHIRAL)))
      expect(relationOfPlaces(CHIRAL, each)).toBe('mirror');
  });

  it('lets a molecule lie on its mirror image unless its four groups are all different', () => {
    const atoms = ['H', 'F', 'Cl', 'Br'];
    for (const a of atoms)
      for (const b of atoms)
        for (const c of atoms)
          for (const d of atoms) {
            const groups = [a, b, c, d];
            const best = matches(groups, bestPosition(groups, mirrored(groups)));
            expect(best, groups.join()).toBe(new Set(groups).size === 4 ? 2 : 4);
          }
  });

  it('is written and read aloud by its groups', () => {
    expect(formula(['H', 'Cl', 'Br', 'H'])).toBe('CH₂BrCl');
    expect(formula(CHIRAL)).toBe('CHBrClF');
    expect(formula(['F', 'F', 'F', 'F'])).toBe('CF₄');
    expect(inWords(CHIRAL)).toBe('CHBrClF. Efst H, Til vinstri F, Til hægri Cl, Fremst Br.');
  });
});
