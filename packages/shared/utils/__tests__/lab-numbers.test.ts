import { describe, expect, it } from 'vitest';

import { atomDecimals, atomsOf, MOLAR_MASS_DECIMALS, rounded, tableMolarMass } from '../labNumbers';

/**
 * The arithmetic every lab screen built on `LabRun` shares. A lab's Mæliblað prints what a
 * student gets on paper from the class's table, so the rounding is the paper's: half up,
 * each atom's mass as the table prints it.
 */
describe('rounding as on paper', () => {
  it('rounds a half up, where a float holds it a hair under', () => {
    // 1.005 is stored as 1.00499999999999989…, which toFixed alone rounds down.
    expect((1.005).toFixed(2)).toBe('1.00');
    expect(rounded(1.005, 2)).toBe(1.01);
    expect(rounded(0.0125, 3)).toBe(0.013);
    expect(rounded(2.675, 2)).toBe(2.68);
  });

  it('leaves a value that is not on a half where it is', () => {
    expect(rounded(1.0049, 2)).toBe(1);
    expect(rounded(0.19436, 3)).toBe(0.194);
    expect(rounded(83.33333, 0)).toBe(83);
    expect(rounded(-1.234, 2)).toBe(-1.23);
  });
});

describe('a formula’s atoms from the class’s table', () => {
  it('prints an atomic mass with two decimals, three under 10 g/mól', () => {
    expect(atomDecimals(1.008)).toBe(3);
    expect(atomDecimals(9.999)).toBe(3);
    expect(atomDecimals(10)).toBe(2);
    expect(atomDecimals(55.845)).toBe(2);
  });

  it('gives each atom its count and its printed mass', () => {
    expect(atomsOf('H₂O')).toEqual([
      { symbol: 'H', count: 2, mass: 1.008 },
      { symbol: 'O', count: 1, mass: 16 },
    ]);
    const iron = atomsOf('Fe(NO₃)₃').find((atom) => atom.symbol === 'Fe')!;
    expect(iron).toEqual({ symbol: 'Fe', count: 1, mass: 55.85 });
    // The bracket multiplies what stands inside it.
    expect(atomsOf('Fe(NO₃)₃').find((atom) => atom.symbol === 'O')!.count).toBe(9);
  });
});

describe('a molar mass added up from the table', () => {
  it('is printed with two decimals', () => {
    expect(MOLAR_MASS_DECIMALS).toBe(2);
    for (const formula of ['H₂O', 'KSCN', 'AgNO₃', 'Fe(NO₃)₃', 'Mg', 'HCl']) {
      const mass = tableMolarMass(formula);
      expect(rounded(mass, MOLAR_MASS_DECIMALS), formula).toBe(mass);
    }
  });

  it('is the sum of the printed masses, each times its count', () => {
    for (const formula of ['H₂O', 'KSCN', 'AgNO₃', 'Fe(NO₃)₃', 'Fe(NO₃)₃·9H₂O', 'CuCl₂·2H₂O']) {
      const sum = atomsOf(formula).reduce((total, atom) => total + atom.count * atom.mass, 0);
      expect(Math.abs(tableMolarMass(formula) - sum), formula).toBeLessThan(0.005 + 1e-9);
    }
  });

  it('counts a hydrate’s water, atom by atom', () => {
    const dry = tableMolarMass('Fe(NO₃)₃');
    const wet = tableMolarMass('Fe(NO₃)₃·9H₂O');
    // Nine waters from the table's own masses, not nine times a water already rounded.
    const water = atomsOf('H₂O').reduce((total, atom) => total + atom.count * atom.mass, 0);
    expect(Math.abs(wet - dry - 9 * water)).toBeLessThan(0.011);
    expect(wet).toBeGreaterThan(dry + 160);
  });

  it('gives the value the first-year lab prints for the school’s iron salt', () => {
    // Lausnatilraunin in 1-ar/lausnir weighs the same jar and prints 404,02 g/mól (Siggi
    // accepted that number on 2026-12-24); a lab in another year must not print another.
    expect(tableMolarMass('Fe(NO₃)₃·9H₂O')).toBe(404.02);
  });

  it('refuses a formula it cannot read', () => {
    expect(() => tableMolarMass('Xx₂')).toThrow();
    expect(() => tableMolarMass('Fe(NO₃')).toThrow();
  });
});
