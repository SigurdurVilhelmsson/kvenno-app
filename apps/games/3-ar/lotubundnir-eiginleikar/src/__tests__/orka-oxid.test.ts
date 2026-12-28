import { describe, expect, it } from 'vitest';

import { elementOf } from '@shared/data/periodic-table';
import { atomConfig, outerConfig } from '@shared/engine/electrons';
import { molarMassOf } from '@shared/utils/formula';

import { EA, IE1, ORKA_ITEMS, SC, TRANSFER } from '../data/orka';
import { OXID_ITEMS } from '../data/oxid';

describe('5. Jónunarorka og rafeindasækni', () => {
  it('finds one jump in the row of energies, after the valence electrons', () => {
    const jumps = SC.slice(1).map((value, i) => value / SC[i]);
    const largest = jumps.indexOf(Math.max(...jumps));
    // The jump stands between electron 3 and electron 4, and skandíum's configuration has 3
    // outside its argon core.
    expect(largest + 1).toBe(3);
    expect(jumps.filter((jump) => jump > 2.5)).toHaveLength(1);
    expect(outerConfig(21).reduce((sum, { e }) => sum + e, 0)).toBe(3);
  });

  it('adds the two steps of the transfer with their signs', () => {
    expect(TRANSFER).toBe(IE1.Na + EA.Cl);
    const item = ORKA_ITEMS.find(({ id }) => id === 'na-cl')!;
    expect(item.kind === 'number' && item.slip([IE1.Na - EA.Cl])).toContain('formerkið');
    expect(item.kind === 'number' && item.slip([-TRANSFER])).toContain('öfugt');
  });

  // Br and Rb lie past the elements the counted sections use, so the count is taken here from
  // their configuration: protons less every electron on a shell inside the outermost.
  it('states the simple count the reasons quote', () => {
    const count = (symbol: string) => {
      const { z } = elementOf(symbol);
      const config = atomConfig(z);
      const outermost = Math.max(...config.map(({ n }) => n));
      const core = config.filter(({ n }) => n < outermost).reduce((sum, { e }) => sum + e, 0);
      return z - core;
    };
    expect(['Na', 'Mg', 'F', 'Cl', 'Br', 'Rb'].map(count)).toEqual([1, 2, 7, 7, 7, 1]);
  });
});

describe('6. Málmar, málmleysingjar og oxíð', () => {
  /** Every `A + B → C` in the reasons balances. */
  it('balances its equations', () => {
    const equations = OXID_ITEMS.flatMap((item) =>
      item.kind === 'choice'
        ? item.options.map((o) => o.why)
        : [item.kind === 'order' ? item.worked : '']
    ).flatMap((text) => [...text.matchAll(/\{([^}]*→[^}]*)\}/g)].map((m) => m[1]));
    expect(equations.length).toBeGreaterThanOrEqual(4);
    const side = (text: string) =>
      text.split(' + ').reduce((sum, term) => {
        const [, count, formula] = /^(\d*)(.+)$/.exec(term.trim())!;
        return sum + (count ? Number(count) : 1) * molarMassOf(formula);
      }, 0);
    for (const equation of equations) {
      const [left, right] = equation.split('→');
      expect(side(left), equation).toBeCloseTo(side(right), 6);
    }
  });

  it('leaves out the oxides that are both or neither', () => {
    const text = JSON.stringify(OXID_ITEMS);
    for (const formula of ['Al₂O₃', '"CO"', 'N₂O"', '"NO"']) expect(text).not.toContain(formula);
  });
});
