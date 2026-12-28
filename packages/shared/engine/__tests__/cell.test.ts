import { describe, expect, it } from 'vitest';

import type { Couple } from '../../data/electrode-potentials';
import {
  FARADAY,
  NERNST_SLOPE,
  constantOf,
  deltaG,
  ecell,
  electronsTransferred,
  nernst,
  potentialFromConstant,
  spontaneousCell,
} from '../cell';

const PAIRS: [Couple, Couple][] = [
  ['Zn2+/Zn', 'Cu2+/Cu'],
  ['Cu2+/Cu', 'Ag+/Ag'],
  ['Al3+/Al', 'Cu2+/Cu'],
  ['Fe3+/Fe2+', 'Ag+/Ag'],
];

describe('the Nernst equation', () => {
  it('leaves E at E° where Q is 1', () => {
    expect(nernst(1.1, 2, 1)).toBe(1.1);
  });

  it('takes 0,0592 V per tenfold of Q for one electron, and half of it for two', () => {
    expect(nernst(1, 1, 10)).toBeCloseTo(1 - 0.0592, 10);
    expect(nernst(1, 2, 10)).toBeCloseTo(1 - 0.0296, 10);
    expect(nernst(1, 2, 0.1)).toBeCloseTo(1 + 0.0296, 10);
  });

  it('reads zero where Q is K, whatever the cell', () => {
    for (const [a, b] of PAIRS) {
      const cell = spontaneousCell(a, b);
      const n = electronsTransferred(cell);
      expect(nernst(ecell(cell), n, constantOf(ecell(cell), n))).toBeCloseTo(0, 10);
    }
  });
});

describe('K and E°', () => {
  it('undo each other', () => {
    for (const n of [1, 2, 3, 6]) {
      for (const e of [0.03, 0.46, -0.2]) {
        expect(potentialFromConstant(constantOf(e, n), n)).toBeCloseTo(e, 10);
      }
    }
  });

  it('agree with ΔG° = −RT ln K at 25 °C, as near as the rounded 0,0592 allows', () => {
    const RT = (8.314 * 298.15) / 1000;
    for (const [a, b] of PAIRS) {
      const cell = spontaneousCell(a, b);
      const n = electronsTransferred(cell);
      const viaG = -deltaG(cell) / RT;
      const viaE = Math.log(constantOf(ecell(cell), n));
      expect(viaE / viaG).toBeCloseTo(1, 2);
    }
    expect((Math.LN10 * 8.314 * 298.15) / FARADAY).toBeCloseTo(NERNST_SLOPE, 4);
  });
});
