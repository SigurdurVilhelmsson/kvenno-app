import { describe, it, expect } from 'vitest';

import { CONSTANTS, STARTING_MIXTURES } from '../data/constants';
import { equilibria } from '../data/equilibria';
import { applyStress } from '../engine/stress';
import type { Equilibrium, Stress } from '../types';
import {
  calculateShift,
  getStressDescriptionIs,
  isReactant,
  isProduct,
} from '../utils/le-chatelier';

// ---------------------------------------------------------------------------
// Mock Equilibrium helpers
// ---------------------------------------------------------------------------

/**
 * Creates a minimal Equilibrium object for testing.
 * Defaults: endothermic, 4 reactant gas moles vs 2 product gas moles.
 */
const makeEquilibrium = (overrides: Partial<Equilibrium> = {}): Equilibrium => ({
  id: 1,
  equation: 'N2(g) + 3H2(g) ⇌ 2NH3(g)',
  nameIs: 'Haber-Bosch-ferlið',
  difficulty: 'beginner',
  reactants: [
    { formula: 'N2', coefficient: 1, phase: 'g' },
    { formula: 'H2', coefficient: 3, phase: 'g' },
  ],
  products: [{ formula: 'NH3', coefficient: 2, phase: 'g' }],
  thermodynamics: { deltaH: 92, type: 'endothermic' },
  gasMoles: { reactants: 4, products: 2 },
  descriptionIs: 'Myndun ammóníaks',
  possibleStresses: [],
  ...overrides,
});

const endothermicEq = makeEquilibrium();

const exothermicEq = makeEquilibrium({
  thermodynamics: { deltaH: -92, type: 'exothermic' },
});

const equalMolesEq = makeEquilibrium({
  gasMoles: { reactants: 2, products: 2 },
});

const moreProductMolesEq = makeEquilibrium({
  gasMoles: { reactants: 1, products: 3 },
});

const noGasEq = makeEquilibrium({
  gasMoles: { reactants: 0, products: 0 },
  reactants: [{ formula: 'AgCl', coefficient: 1, phase: 's' }],
  products: [
    { formula: 'Ag+', coefficient: 1, phase: 'aq' },
    { formula: 'Cl-', coefficient: 1, phase: 'aq' },
  ],
});

// ---------------------------------------------------------------------------
// calculateShift — Concentration stresses
// ---------------------------------------------------------------------------

describe('calculateShift - concentration changes', () => {
  it('shifts right when a reactant is added', () => {
    const stress: Stress = { type: 'add-reactant', target: 'N2' };
    const result = calculateShift(endothermicEq, stress);
    expect(result.direction).toBe('right');
    expect(result.explanationIs).toContain('N2 er hvarfefni');
    expect(result.reasoningIs).toHaveLength(3);
  });

  it('shifts left when a product is added', () => {
    const stress: Stress = { type: 'add-product', target: 'NH3' };
    const result = calculateShift(endothermicEq, stress);
    expect(result.direction).toBe('left');
    expect(result.explanationIs).toContain('NH3 er myndefni');
  });

  it('shifts left when a reactant is removed', () => {
    const stress: Stress = { type: 'remove-reactant', target: 'H2' };
    const result = calculateShift(endothermicEq, stress);
    expect(result.direction).toBe('left');
    expect(result.explanationIs).toContain('H2 er hvarfefni');
  });

  it('shifts right when a product is removed', () => {
    const stress: Stress = { type: 'remove-product', target: 'NH3' };
    const result = calculateShift(endothermicEq, stress);
    expect(result.direction).toBe('right');
    expect(result.explanationIs).toContain('NH3 er myndefni');
  });
});

// ---------------------------------------------------------------------------
// calculateShift — Temperature stresses
// ---------------------------------------------------------------------------

describe('calculateShift - temperature changes', () => {
  it('shifts right when temperature increases in an endothermic reaction', () => {
    const stress: Stress = { type: 'increase-temp', target: null };
    const result = calculateShift(endothermicEq, stress);
    expect(result.direction).toBe('right');
    expect(result.explanationIs).toContain('innvermið');
  });

  it('shifts left when temperature increases in an exothermic reaction', () => {
    const stress: Stress = { type: 'increase-temp', target: null };
    const result = calculateShift(exothermicEq, stress);
    expect(result.direction).toBe('left');
    expect(result.explanationIs).toContain('útvermið');
  });

  it('shifts left when temperature decreases in an endothermic reaction', () => {
    const stress: Stress = { type: 'decrease-temp', target: null };
    const result = calculateShift(endothermicEq, stress);
    expect(result.direction).toBe('left');
    expect(result.explanationIs).toContain('innvermið');
  });

  it('shifts right when temperature decreases in an exothermic reaction', () => {
    const stress: Stress = { type: 'decrease-temp', target: null };
    const result = calculateShift(exothermicEq, stress);
    expect(result.direction).toBe('right');
    expect(result.explanationIs).toContain('útvermið');
  });
});

// ---------------------------------------------------------------------------
// calculateShift — Pressure stresses
// ---------------------------------------------------------------------------

describe('calculateShift - pressure changes', () => {
  it('no shift when pressure increases with equal gas moles', () => {
    const stress: Stress = { type: 'increase-pressure', target: null };
    const result = calculateShift(equalMolesEq, stress);
    expect(result.direction).toBe('none');
    expect(result.explanationIs).toContain('Jafnmörg mól af gasi');
  });

  it('shifts right when pressure increases with more reactant gas moles', () => {
    // endothermicEq has reactants: 4, products: 2
    const stress: Stress = { type: 'increase-pressure', target: null };
    const result = calculateShift(endothermicEq, stress);
    expect(result.direction).toBe('right');
    expect(result.explanationIs).toContain('færri mól af gasi');
  });

  it('shifts left when pressure increases with more product gas moles', () => {
    const stress: Stress = { type: 'increase-pressure', target: null };
    const result = calculateShift(moreProductMolesEq, stress);
    expect(result.direction).toBe('left');
    expect(result.explanationIs).toContain('færri mól af gasi');
  });

  it('shifts left when pressure decreases with more reactant gas moles', () => {
    const stress: Stress = { type: 'decrease-pressure', target: null };
    const result = calculateShift(endothermicEq, stress);
    expect(result.direction).toBe('left');
    expect(result.explanationIs).toContain('fleiri mól af gasi');
  });

  it('shifts right when pressure decreases with more product gas moles', () => {
    const stress: Stress = { type: 'decrease-pressure', target: null };
    const result = calculateShift(moreProductMolesEq, stress);
    expect(result.direction).toBe('right');
    expect(result.explanationIs).toContain('fleiri mól af gasi');
  });

  it('no shift when pressure increases with no gas molecules', () => {
    const stress: Stress = { type: 'increase-pressure', target: null };
    const result = calculateShift(noGasEq, stress);
    expect(result.direction).toBe('none');
    expect(result.explanationIs).toContain('Ekkert gas er í kerfinu');
  });

  it('no shift when pressure decreases with no gas molecules', () => {
    const stress: Stress = { type: 'decrease-pressure', target: null };
    const result = calculateShift(noGasEq, stress);
    expect(result.direction).toBe('none');
    expect(result.explanationIs).toContain('Ekkert gas er í kerfinu');
  });

  it('no shift when pressure decreases with equal gas moles', () => {
    const stress: Stress = { type: 'decrease-pressure', target: null };
    const result = calculateShift(equalMolesEq, stress);
    expect(result.direction).toBe('none');
    expect(result.explanationIs).toContain('Jafnmörg mól af gasi');
  });
});

// ---------------------------------------------------------------------------
// calculateShift — Catalyst
// ---------------------------------------------------------------------------

describe('calculateShift - catalyst', () => {
  it('causes no shift when a catalyst is added', () => {
    const stress: Stress = { type: 'add-catalyst', target: null };
    const result = calculateShift(endothermicEq, stress);
    expect(result.direction).toBe('none');
    expect(result.explanationIs).toContain('Engin hliðrun verður og K breytist ekki.');
  });
});

// ---------------------------------------------------------------------------
// calculateShift — the steps told by the rates
// ---------------------------------------------------------------------------

describe('calculateShift - the three steps', () => {
  /** Which reaction the steps say is the faster one while the mixture changes. */
  const faster = (steps: string[]) =>
    /framhvarfið er hraðara/.test(steps.join(' '))
      ? 'right'
      : /bakhvarfið er hraðara/.test(steps.join(' '))
        ? 'left'
        : 'none';

  it('lead to the shift named above them, for every stress in the game', () => {
    for (const eq of equilibria) {
      for (const stress of eq.possibleStresses) {
        const { direction, reasoningIs } = calculateShift(eq, stress);
        const label = `${eq.id} ${stress.type} ${stress.target ?? ''}`;
        expect(faster(reasoningIs), label).toBe(direction);
        const last = reasoningIs[reasoningIs.length - 1];
        if (direction !== 'none') expect(last, label).toContain('nýtt jafnvægi');
      }
    }
  });

  it('end with more of what was added than before the stress, and less than was put in', () => {
    // The law works against the stress in part. The numbers say so for every sourced system.
    let checked = 0;
    for (const eq of equilibria) {
      const constant = CONSTANTS[eq.id];
      const start = STARTING_MIXTURES[eq.id];
      if (!constant || !start) continue;
      for (const stress of eq.possibleStresses) {
        if (!stress.target) continue;
        const outcome = applyStress(eq, constant, start, stress);
        if (!outcome?.afterEquilibrium) continue;
        const [before, put, settled] = [
          outcome.before[stress.target],
          outcome.afterStress[stress.target],
          outcome.afterEquilibrium[stress.target],
        ];
        const last = calculateShift(eq, stress).reasoningIs[2];
        const label = `${eq.id} ${stress.type} ${stress.target}`;
        if (put > before) {
          expect(settled, label).toBeGreaterThan(before);
          expect(settled, label).toBeLessThan(put);
          expect(last, label).toContain(`með meira af ${stress.target} en fyrir álagið`);
        } else {
          expect(settled, label).toBeLessThan(before);
          expect(settled, label).toBeGreaterThan(put);
          expect(last, label).toContain(`með minna af ${stress.target} en fyrir álagið`);
        }
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(30);
  });

  it('bring CO₂ over kalksteinn back to the concentration it had, since K is that alone', () => {
    const lime = equilibria.find((e) => e.id === 5)!;
    const stress = lime.possibleStresses.find((s) => s.target === 'CO₂')!;
    expect(calculateShift(lime, stress).reasoningIs[2]).toContain(
      'svo styrkurinn verður sá sami og fyrir álagið'
    );
  });
});

// ---------------------------------------------------------------------------
// getStressDescriptionIs — Icelandic descriptions
// ---------------------------------------------------------------------------

describe('getStressDescriptionIs', () => {
  it('returns Icelandic description for each stress type', () => {
    const cases: Array<{ stress: Stress; expected: string }> = [
      { stress: { type: 'add-reactant', target: 'N2' }, expected: 'Bæta við N2 (hvarfefni)' },
      { stress: { type: 'add-product', target: 'NH3' }, expected: 'Bæta við NH3 (myndefni)' },
      { stress: { type: 'remove-reactant', target: 'H2' }, expected: 'Fjarlægja H2 (hvarfefni)' },
      { stress: { type: 'remove-product', target: 'NH3' }, expected: 'Fjarlægja NH3 (myndefni)' },
      { stress: { type: 'increase-temp', target: null }, expected: 'Hækka hitastig' },
      { stress: { type: 'decrease-temp', target: null }, expected: 'Lækka hitastig' },
      {
        stress: { type: 'increase-pressure', target: null },
        expected: 'Auka þrýsting: rúmmálið helmingað',
      },
      {
        stress: { type: 'decrease-pressure', target: null },
        expected: 'Minnka þrýsting: rúmmálið tvöfaldað',
      },
      { stress: { type: 'add-catalyst', target: null }, expected: 'Bæta við hvata' },
    ];

    for (const { stress, expected } of cases) {
      expect(getStressDescriptionIs(stress)).toBe(expected);
    }
  });
});

// ---------------------------------------------------------------------------
// isReactant / isProduct
// ---------------------------------------------------------------------------

describe('isReactant', () => {
  it('returns true for a molecule on the reactant side', () => {
    expect(isReactant('N2', endothermicEq)).toBe(true);
    expect(isReactant('H2', endothermicEq)).toBe(true);
  });

  it('returns false for a molecule not on the reactant side', () => {
    expect(isReactant('NH3', endothermicEq)).toBe(false);
    expect(isReactant('O2', endothermicEq)).toBe(false);
  });
});

describe('isProduct', () => {
  it('returns true for a molecule on the product side', () => {
    expect(isProduct('NH3', endothermicEq)).toBe(true);
  });

  it('returns false for a molecule not on the product side', () => {
    expect(isProduct('N2', endothermicEq)).toBe(false);
    expect(isProduct('O2', endothermicEq)).toBe(false);
  });
});
