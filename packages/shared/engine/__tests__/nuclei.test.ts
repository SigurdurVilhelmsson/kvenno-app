import { describe, expect, it } from 'vitest';

import { DECAYS, STABLE } from '../../data/nuclides';
import {
  after,
  decayEquation,
  isDoublyMagic,
  isMagic,
  isNuclearBalanced,
  isStable,
  longName,
  neutrons,
  nuclide,
  PARTICLES,
  ratio,
  shortName,
  stepsBetween,
  written,
  type Nuclide,
} from '../nuclei';

const stable: Nuclide[] = Object.entries(STABLE).flatMap(([z, masses]) =>
  masses.map((a) => ({ z: Number(z), a }))
);

describe('a nuclide', () => {
  it('is read from its name and written in three ways', () => {
    expect(nuclide('U-238')).toEqual({ z: 92, a: 238 });
    expect(neutrons('U-238')).toBe(146);
    expect(written('U-238')).toBe('²³⁸₉₂U');
    expect(longName('U-238')).toBe('úran-238');
    expect(shortName({ z: 92, a: 238 })).toBe('U-238');
    expect(ratio('C-12')).toBe(1);
    expect(() => nuclide('238U')).toThrow();
  });
});

describe('the table of stable nuclei', () => {
  it('has as many of each kind as the books’ tables, give or take one', () => {
    const even = (count: number) => count % 2 === 0;
    const kind = (evenZ: boolean, evenN: boolean) =>
      stable.filter((one) => even(one.z) === evenZ && even(neutrons(one)) === evenN);
    expect(stable).toHaveLength(266);
    expect(kind(true, true)).toHaveLength(157);
    expect(kind(true, false)).toHaveLength(54);
    expect(kind(false, true)).toHaveLength(50);
    expect(kind(false, false).map(shortName)).toEqual(['H-2', 'Li-6', 'B-10', 'N-14', 'V-50']);
  });

  it('ends at bismuth and leaves out technetium and promethium', () => {
    expect(Math.max(...stable.map(({ z }) => z))).toBe(83);
    expect(STABLE[43]).toBeUndefined();
    expect(STABLE[61]).toBeUndefined();
    expect(isStable('Bi-209')).toBe(true);
    expect(isStable('Po-210')).toBe(false);
  });

  it('holds no nucleus the other table says decays', () => {
    expect(Object.keys(DECAYS).filter(isStable)).toEqual([]);
  });
});

describe('a decay', () => {
  it('keeps both sums, for every radioactive nucleus in the table', () => {
    for (const [name, decay] of Object.entries(DECAYS)) {
      expect(isNuclearBalanced(decayEquation(name, decay)), name).toBe(true);
    }
  });

  it('is written with what is sent out, or what is taken in', () => {
    expect(decayEquation('U-238', 'alfa')).toBe('²³⁸₉₂U → ²³⁴₉₀Th + ⁴₂He');
    expect(decayEquation('C-14', 'beta')).toBe('¹⁴₆C → ¹⁴₇N + ⁰₋₁e');
    expect(decayEquation('F-18', 'jaeind')).toBe('¹⁸₉F → ¹⁸₈O + ⁰₊₁e');
    expect(decayEquation('Cr-51', 'hremming')).toBe('⁵¹₂₄Cr + ⁰₋₁e → ⁵¹₂₃V');
  });

  it('moves the ratio the way the rule says', () => {
    expect(ratio(after('C-14', 'beta'))).toBeLessThan(ratio('C-14'));
    expect(ratio(after('F-18', 'jaeind'))).toBeGreaterThan(ratio('F-18'));
    expect(ratio(after('U-238', 'alfa'))).toBeGreaterThan(ratio('U-238'));
  });
});

describe('magic numbers', () => {
  it('are the same for protons and neutrons', () => {
    expect([2, 8, 20, 28, 50, 82, 126].every(isMagic)).toBe(true);
    expect(['O-16', 'Ca-48', 'Pb-208'].every(isDoublyMagic)).toBe(true);
    expect(['C-12', 'Fe-56', 'Zr-90'].some(isDoublyMagic)).toBe(false);
  });
});

describe('the steps between two nuclei', () => {
  it('are counted from the mass number first', () => {
    expect(stepsBetween('U-238', 'Pb-206')).toEqual({ alfa: 8, beta: 6 });
    expect(stepsBetween('Th-232', 'Pb-208')).toEqual({ alfa: 6, beta: 4 });
    expect(stepsBetween('U-238', 'Pb-208')).toBeNull();
    expect(stepsBetween('Pb-206', 'U-238')).toBeNull();
  });
});

describe('a nuclear equation', () => {
  it('is balanced when both sums agree', () => {
    expect(isNuclearBalanced('²³⁵₉₂U + ¹₀n → ¹⁴¹₅₆Ba + ⁹²₃₆Kr + 3 ¹₀n')).toBe(true);
    expect(isNuclearBalanced('²³⁵₉₂U + ¹₀n → ¹⁴¹₅₆Ba + ⁹²₃₆Kr + 2 ¹₀n')).toBe(false);
    expect(isNuclearBalanced('³²₁₅P → ³²₁₄Si + ⁰₋₁e')).toBe(false);
  });

  it('is refused when an element has another’s atomic number, or a term cannot be read', () => {
    expect(() => isNuclearBalanced('³²₁₅S → ³²₁₆S + ⁰₋₁e')).toThrow('S does not have Z = 15');
    expect(() => isNuclearBalanced('U-238 → ²³⁴₉₀Th + ⁴₂He')).toThrow();
  });

  it('reads every particle', () => {
    for (const { symbol } of Object.values(PARTICLES)) {
      expect(isNuclearBalanced(`${symbol} → ${symbol}`), symbol).toBe(true);
    }
  });
});
