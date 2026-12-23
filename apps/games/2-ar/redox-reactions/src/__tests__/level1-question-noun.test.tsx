// @vitest-environment jsdom
import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { advance, check, startLevel1, typeNumber } from './playthrough';

/**
 * Stig 1 asked `Hvað er oxunartala X í þessari sameind?` of all ten formulas, and three are
 * not molecules: NaCl and CuSO₄ are ionic compounds and Cr₂O₇²⁻ is an ion (decisions item 85).
 * A formula is now an `efnasamband` and an ion a `jón`. Queries are scoped to the rendered
 * container (vitest `retry: 2`, no RTL auto-cleanup).
 */
clockPastNextGuard();
afterEach(cleanup);

// The ten questions in the order the level serves them, with their answers.
const QUESTIONS: [formula: string, answer: number, noun: string][] = [
  ['NaCl', -1, 'í þessu efnasambandi?'],
  ['H₂O', -2, 'í þessu efnasambandi?'],
  ['CO₂', 4, 'í þessu efnasambandi?'],
  ['Fe₂O₃', 3, 'í þessu efnasambandi?'],
  ['H₂SO₄', 6, 'í þessu efnasambandi?'],
  ['KMnO₄', 7, 'í þessu efnasambandi?'],
  ['NH₃', -3, 'í þessu efnasambandi?'],
  ['HNO₃', 5, 'í þessu efnasambandi?'],
  ['CuSO₄', 2, 'í þessu efnasambandi?'],
  ['Cr₂O₇²⁻', 6, 'í þessari jón?'],
];

describe('Stig 1 names what each formula is', () => {
  it('asks about a compound or an ion, never a molecule', () => {
    const { container, ui } = startLevel1();
    for (const [formula, answer, noun] of QUESTIONS) {
      const question = container.querySelector('[data-item-start]')!;
      expect(question.textContent, formula).toContain(formula);
      expect(question.textContent, formula).toContain(noun);
      expect(container.textContent, formula).not.toContain('í þessari sameind');
      typeNumber(ui, answer);
      check(ui);
      expect(container.querySelector('.feedback-panel')?.textContent, formula).toContain('Rétt!');
      advance(ui);
    }
    expect(container.querySelector('[data-result]')?.textContent).toBe('10 af 10 rétt');
  });
});
