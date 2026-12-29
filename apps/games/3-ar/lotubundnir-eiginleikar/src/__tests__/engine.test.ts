import { describe, expect, it } from 'vitest';

import { CLEMENTI } from '../data/clementi';
import {
  atom,
  atomOf,
  coreElectrons,
  GRAPH_Z,
  ion,
  screening,
  shells,
  simpleCount,
  slater,
  speciesText,
} from '../engine/kjarnhledsla';

const values = (of: typeof slater, zs: readonly number[]) => zs.map((z) => of(atomOf(z)));

describe('the simple count', () => {
  it('is the number of valence electrons in every atom from Li to Ar', () => {
    expect(values(simpleCount, GRAPH_Z)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('counts an ion by its own shells', () => {
    // Na⁺ has lost its third shell, so two core electrons are left and not ten.
    expect(coreElectrons(ion('Na', 1))).toBe(2);
    expect(simpleCount(ion('Na', 1))).toBe(9);
    expect(simpleCount(ion('F', -1))).toBe(7);
    expect(simpleCount(ion('Al', 3))).toBe(11);
    expect(simpleCount(ion('Cl', -1))).toBe(simpleCount(atom('Cl')));
  });
});

describe("Slater's rule", () => {
  it('gives the values worked by hand', () => {
    // F: 9 − (6 · 0,35 + 2 · 0,85). The electron itself is not one of the six.
    expect(screening(atom('F'))).toEqual({ same: 6, next: 2, deeper: 0 });
    expect(slater(atom('F'))).toBe(5.2);
    // Na and K: one electron outside, 8 in the next shell in, the rest further in.
    expect(slater(atom('Na'))).toBe(2.2);
    expect(slater(atom('K'))).toBe(2.2);
    expect(slater(atom('Si'))).toBe(4.15);
    expect(slater(atom('O'))).toBe(4.55);
  });

  it('rises by 0,65 in every step inside a period and falls at Na', () => {
    const all = values(slater, GRAPH_Z);
    for (let i = 1; i < all.length; i++) {
      const step = Math.round((all[i] - all[i - 1]) * 100) / 100;
      if (GRAPH_Z[i] === 11) expect(step).toBeLessThan(-3);
      else expect(step, `Z = ${GRAPH_Z[i]}`).toBe(0.65);
    }
  });

  it('stays within 0,6 of the values calculated from quantum mechanics', () => {
    for (const z of GRAPH_Z) {
      expect(Math.abs(slater(atomOf(z)) - CLEMENTI[z].valence), `Z = ${z}`).toBeLessThan(0.6);
    }
  });
});

describe('what the rule taught here covers', () => {
  it('refuses the first shell and atoms with d electrons', () => {
    expect(() => shells(atom('He'))).toThrow();
    expect(() => shells(atom('Fe'))).toThrow();
    expect(() => shells(ion('Li', 1))).toThrow();
  });
});

it('writes ions with their charge raised', () => {
  expect([atom('Na'), ion('Mg', 2), ion('Cl', -1), ion('O', -2)].map(speciesText)).toEqual([
    'Na',
    'Mg²⁺',
    'Cl⁻',
    'O²⁻',
  ]);
});
