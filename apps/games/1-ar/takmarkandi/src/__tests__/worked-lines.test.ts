import { describe, expect, it } from 'vitest';

import { parseStudentNumber } from '@shared/utils';

import { EXAMPLE, YIELD_PROBLEMS } from '../data/yieldProblems';
import { fourText, toFour, workYield, type WorkedYield } from '../utils/worked';

/**
 * **A printed line must give its printed result on the student's calculator.** Stig 3 used to work
 * with unrounded numbers and print them rounded: `9,00 g ÷ 2,02 g/mól` was said to be 4,464 mól,
 * where a calculator gives 4,455. Every number below is read back from the text on screen.
 */

const printed = (value: number) => parseStudentNumber(fourText(value));

const WORKS: [string, WorkedYield][] = [
  ...YIELD_PROBLEMS.map((p): [string, WorkedYield] => [p.id, p.work]),
  ['the example', workYield(EXAMPLE)],
];

describe.each(WORKS)('%s', (_, work) => {
  it('gives each printed result from the numbers printed on the lines above it', () => {
    for (const { grams, molarMass, moles, coeff, quotient } of work.reactants) {
      expect(printed(moles)).toBe(toFour(grams / printed(molarMass)));
      expect(printed(quotient)).toBe(toFour(printed(moles) / coeff));
    }
    const { limiting, product, theoreticalGrams, actualGrams, percent } = work;
    expect(printed(product.moles)).toBe(toFour(printed(limiting.quotient) * product.coeff));
    expect(printed(theoreticalGrams)).toBe(
      toFour(printed(product.moles) * printed(product.molarMass))
    );
    expect(percent.toFixed(1)).toBe(((actualGrams / printed(theoreticalGrams)) * 100).toFixed(1));
  });

  it('calls the reactant with the lower number limiting', () => {
    const [a, b] = work.reactants;
    expect(work.limiting.quotient).toBe(Math.min(a.quotient, b.quotient));
    expect(a.quotient).not.toBe(b.quotient);
  });
});

describe('the printed calculation and the answers that are compared', () => {
  it.each(YIELD_PROBLEMS)('$id: agree to the figures printed', ({ result, work }) => {
    expect(work.limiting.formula).toBe(result.limitingFormula);
    // The rounding on the way moves the mass by less than a thousandth of it.
    expect(Math.abs(work.theoreticalGrams / result.theoreticalGrams - 1)).toBeLessThan(0.001);
    expect(work.percent.toFixed(1)).toBe(result.percent.toFixed(1));
  });

  it('keeps the zeros that are figures', () => {
    expect(fourText(0.992)).toBe('0,9920');
    expect(fourText(32)).toBe('32,00');
    expect(fourText(159.8)).toBe('159,8');
  });
});
