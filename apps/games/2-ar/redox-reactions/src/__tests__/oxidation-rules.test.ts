import { describe, expect, it } from 'vitest';

import { oxidationRules, problems } from '../data/oxidation-numbers';

/**
 * Stig 1's rules stand open beside its questions, so an example that is a question's own formula
 * would hand its answer over. H₂O, CO₂ and HCl were such examples until 2026-12-26.
 */
describe('the six rules for oxidation numbers', () => {
  it('give no example that is one of the questions', () => {
    for (const { example, explanation, rule } of oxidationRules) {
      const formulas = `${example} ${explanation}`.split(/[\s,:.()]+/);
      for (const { compoundDisplay } of problems) {
        expect(formulas, `${rule}: ${compoundDisplay}`).not.toContain(compoundDisplay);
      }
    }
  });

  it('write their worked sums so that they add up', () => {
    const lines = oxidationRules.flatMap(({ example }) =>
      example.split('\n').filter((line) => line.includes('='))
    );
    expect(lines).toHaveLength(2);
    for (const line of lines) {
      const [, sum, total] = /: (.+) = (.+)$/.exec(line)!;
      const number = (text: string) => Number(text.replace('−', '-'));
      const worked = Array.from(sum.matchAll(/(\d*)\(([+−]\d+)\)/g), ([, count, ox]) =>
        count ? Number(count) * number(ox) : number(ox)
      ).reduce((a, b) => a + b, 0);
      expect(worked, line).toBe(number(total));
    }
  });
});
