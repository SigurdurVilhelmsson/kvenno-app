import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SpeciesSide, drawnAtoms, isDrawn, readFormula } from '../components/Species';
import { equilibria } from '../data/equilibria';
import type { Molecule } from '../types';

/** The atoms on one side as the screen draws them, sorted so two sides compare. */
const drawnSide = (molecules: Molecule[]): string =>
  molecules
    .flatMap(({ formula, coefficient }) =>
      Array.from({ length: coefficient }, () => drawnAtoms(formula)).flat()
    )
    .sort()
    .join(' ');

describe('the molecules drawn for each system', () => {
  it('reads a formula and its charge apart', () => {
    expect(readFormula('Cu(NH₃)₄²⁺')).toEqual({ name: 'Cu(NH3)4', charge: '²⁺' });
    expect(readFormula('N₂O₄')).toEqual({ name: 'N2O4', charge: '' });
    expect(readFormula('CH₃COO⁻')).toEqual({ name: 'CH3COO', charge: '⁻' });
  });

  it.each(equilibria.map((eq) => [eq.id, eq.equation, eq] as const))(
    'system %i, %s: has as many atoms of each element on both sides',
    (_, __, eq) => {
      for (const { formula } of [...eq.reactants, ...eq.products]) {
        expect(isDrawn(formula), formula).toBe(true);
      }
      expect(drawnSide(eq.reactants)).toBe(drawnSide(eq.products));
    }
  );

  it('draws one unit for each the equation counts and names the substance under them', () => {
    const haber = equilibria.find((eq) => eq.id === 11)!;
    const { container } = render(<SpeciesSide molecules={haber.reactants} />);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('N₂ og 3 H₂');
    expect(container.querySelectorAll('[data-species="H₂"] svg')).toHaveLength(3);
    expect(container.querySelector('[data-species="H₂"]')?.textContent).toBe('H₂');
  });
});
