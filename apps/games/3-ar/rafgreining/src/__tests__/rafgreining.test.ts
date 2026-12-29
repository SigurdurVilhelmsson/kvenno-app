import { describe, expect, it } from 'vitest';

import {
  charge,
  chargeFor,
  energyKwh,
  gramsDeposited,
  molarMass,
  molesOfElectrons,
  near,
} from '../engine/rafgreining';

describe('the numbers of electrolysis', () => {
  it('follow the chain from a current to a mass', () => {
    const coulombs = charge(2, 1800);
    expect(coulombs).toBe(3600);
    expect(molesOfElectrons(coulombs)).toBeCloseTo(0.0373, 4);
    expect(gramsDeposited('Cu', coulombs)).toBeCloseTo(1.186, 3);
  });

  it('walk back to the charge that gives a mass', () => {
    for (const metal of ['Ag', 'Cu', 'Ni', 'Cr', 'Al', 'Au'] as const) {
      expect(gramsDeposited(metal, chargeFor(metal, 7))).toBeCloseTo(7, 9);
    }
  });

  it('use the molar masses with the decimals the student sees', () => {
    expect(molarMass('Cr')).toBe(52);
    expect(molarMass('Ag')).toBe(107.87);
    expect(molarMass('Al')).toBe(26.98);
  });

  it('give the energy of a kilogram of aluminium', () => {
    expect(energyKwh(chargeFor('Al', 1000), 4.5)).toBeCloseTo(13.4, 1);
  });

  it('take a typed number within the share it is given', () => {
    expect(near(1.019, 1)).toBe(true);
    expect(near(1.03, 1)).toBe(false);
    expect(near(-1, 1)).toBe(false);
  });
});
