import { describe, it, expect } from 'vitest';

import { PUZZLES } from '../data/puzzles';
import {
  firstMismatch,
  formatCoefficient,
  formatTerms,
  multiplyEquationCoefficients,
  parseSide,
  reachesTarget,
  sumEquations,
} from '../utils/equation-math';

describe('multiplyEquationCoefficients', () => {
  it('returns equation unchanged when multiplier is 1', () => {
    expect(multiplyEquationCoefficients('CH₄(g) + 2O₂(g)', 1)).toBe('CH₄(g) + 2O₂(g)');
  });

  it('multiplies implicit coefficient of 1', () => {
    expect(multiplyEquationCoefficients('CH₄(g)', 2)).toBe('2CH₄(g)');
  });

  it('multiplies explicit integer coefficients', () => {
    expect(multiplyEquationCoefficients('2O₂(g)', 3)).toBe('6O₂(g)');
  });

  it('multiplies all terms in a multi-term equation', () => {
    expect(multiplyEquationCoefficients('CH₄(g) + 2O₂(g)', 2)).toBe('2CH₄(g) + 4O₂(g)');
  });

  it('handles fraction coefficient ½ with integer result', () => {
    expect(multiplyEquationCoefficients('½O₂(g)', 2)).toBe('O₂(g)');
  });

  it('handles fraction coefficient ½ with multiplier 3', () => {
    expect(multiplyEquationCoefficients('½O₂(g)', 3)).toBe('³⁄₂O₂(g)');
  });

  it('handles mixed equation with fraction and integer', () => {
    expect(multiplyEquationCoefficients('H₂(g) + ½O₂(g)', 2)).toBe('2H₂(g) + O₂(g)');
  });

  it('handles multiplier of 3 on complex equation', () => {
    expect(multiplyEquationCoefficients('C(s) + O₂(g)', 3)).toBe('3C(s) + 3O₂(g)');
  });

  it('preserves state annotations like (g), (l), (s)', () => {
    const result = multiplyEquationCoefficients('CO₂(g) + 2H₂O(l)', 2);
    expect(result).toBe('2CO₂(g) + 4H₂O(l)');
  });

  it('handles single-term equation', () => {
    expect(multiplyEquationCoefficients('CO₂(g)', 3)).toBe('3CO₂(g)');
  });
});

describe('sumEquations', () => {
  const combustion = { reactants: 'C(s) + O₂(g)', products: 'CO₂(g)' };
  const monoxide = { reactants: 'CO(g) + ½O₂(g)', products: 'CO₂(g)' };

  it('strikes out what stands on both sides and keeps what is left', () => {
    const sum = sumEquations([combustion, { ...monoxide, isReversed: true }]);
    expect(formatTerms(sum.reactants)).toBe('C(s) + ½O₂(g)');
    expect(formatTerms(sum.products)).toBe('CO(g)');
    expect(formatTerms(sum.cancelled)).toBe('½O₂(g) + CO₂(g)');
  });

  it('adds what stands on the same side', () => {
    const sum = sumEquations([combustion, monoxide]);
    expect(formatTerms(sum.reactants)).toBe('C(s) + 3/2O₂(g) + CO(g)');
    expect(formatTerms(sum.products)).toBe('2CO₂(g)');
    expect(sum.cancelled).toEqual([]);
  });

  it('scales an equation by its multiplier', () => {
    const sum = sumEquations([{ ...monoxide, multiplier: 2 }]);
    expect(formatTerms(sum.reactants)).toBe('2CO(g) + O₂(g)');
    expect(formatTerms(sum.products)).toBe('2CO₂(g)');
  });

  it('leaves nothing when an equation meets its own reverse', () => {
    const sum = sumEquations([combustion, { ...combustion, isReversed: true }]);
    expect(sum.reactants).toEqual([]);
    expect(sum.products).toEqual([]);
    expect(formatTerms(sum.cancelled)).toBe('C(s) + O₂(g) + CO₂(g)');
  });

  it('reads as the target does where it is the target', () => {
    for (const puzzle of PUZZLES) {
      const sum = sumEquations(solved(puzzle), puzzle.targetEquation);
      expect(formatTerms(sum.reactants), puzzle.title).toBe(puzzle.targetEquation.reactants);
      expect(formatTerms(sum.products), puzzle.title).toBe(puzzle.targetEquation.products);
    }
  });

  it('lists what the target has first, then the rest in the order of the cards', () => {
    const sum = sumEquations([monoxide, combustion], {
      reactants: 'C(s) + ½O₂(g)',
      products: 'CO(g)',
    });
    expect(formatTerms(sum.reactants)).toBe('C(s) + 3/2O₂(g) + CO(g)');
  });

  it('writes a side the way parseSide reads it back', () => {
    for (const puzzle of PUZZLES) {
      for (const side of [puzzle.targetEquation.reactants, puzzle.targetEquation.products]) {
        const terms = [...parseSide(side)].map(([formula, amount]) => ({ formula, amount }));
        expect(formatTerms(terms)).toBe(side);
      }
    }
  });
});

describe('formatCoefficient', () => {
  it('writes 1 only where the coefficient stands alone', () => {
    expect(formatCoefficient(1)).toBe('');
    expect(formatCoefficient(1, true)).toBe('1');
  });

  it('writes halves as the puzzles do', () => {
    expect(formatCoefficient(0.5)).toBe('½');
    expect(formatCoefficient(1.5)).toBe('3/2');
    expect(formatCoefficient(2.5)).toBe('5/2');
    expect(formatCoefficient(4)).toBe('4');
  });

  it('refuses a coefficient it cannot write', () => {
    expect(() => formatCoefficient(1 / 3)).toThrow(RangeError);
  });
});

describe('firstMismatch', () => {
  const puzzle1 = PUZZLES[0];
  const [combustion, monoxide] = puzzle1.availableEquations;
  const against = (equations: Parameters<typeof sumEquations>[0]) =>
    firstMismatch(sumEquations(equations), puzzle1.targetEquation);

  it('names a species the target does not have', () => {
    expect(against([combustion])).toEqual({ kind: 'extra', formula: 'CO₂(g)' });
  });

  it('names a species on the wrong side before anything else', () => {
    expect(against([combustion, monoxide])).toEqual({
      kind: 'wrong-side',
      formula: 'CO(g)',
      standsOn: 'left',
    });
  });

  it('names a species the sum lacks', () => {
    // C + ½O₂ → CO asked for; nothing chosen that holds carbon.
    expect(
      firstMismatch(
        sumEquations([{ reactants: '½O₂(g)', products: 'CO(g)' }]),
        puzzle1.targetEquation
      )
    ).toEqual({ kind: 'missing', formula: 'C(s)' });
  });

  it('names a coefficient once every species is in place', () => {
    expect(
      against([
        { ...combustion, multiplier: 2 },
        { ...monoxide, isReversed: true, multiplier: 2 },
      ])
    ).toEqual({ kind: 'coefficient', formula: 'C(s)', got: 2, want: 1 });
  });

  it('is null for the solution', () => {
    expect(against([combustion, { ...monoxide, isReversed: true }])).toBeNull();
  });

  /**
   * The verdict the level prints and the reason under it come from two functions, so
   * every way of choosing, reversing and scaling the cards of every puzzle is checked:
   * a mismatch is named exactly where the target is not reached.
   */
  it('finds a mismatch exactly where the target is not reached, on every setting of every puzzle', () => {
    let settings = 0;
    for (const puzzle of PUZZLES) {
      // Per card: left out, or chosen as one of 2 directions × 3 multipliers.
      const choices = [null, ...[false, true].flatMap((r) => [1, 2, 3].map((m) => ({ r, m })))];
      const cards = puzzle.availableEquations;
      const walk = (index: number, chosen: Parameters<typeof sumEquations>[0]) => {
        if (index === cards.length) {
          if (chosen.length === 0) return;
          settings += 1;
          const reached = reachesTarget(chosen, puzzle.targetEquation);
          const mismatch = firstMismatch(sumEquations(chosen), puzzle.targetEquation);
          expect(mismatch === null, `${puzzle.title}: ${JSON.stringify(chosen)}`).toBe(reached);
          return;
        }
        for (const choice of choices) {
          walk(
            index + 1,
            choice
              ? [...chosen, { ...cards[index], isReversed: choice.r, multiplier: choice.m }]
              : chosen
          );
        }
      };
      walk(0, []);
      expect(firstMismatch(sumEquations(solved(puzzle)), puzzle.targetEquation)).toBeNull();
    }
    expect(settings).toBeGreaterThan(20000);
  });
});

function solved(puzzle: (typeof PUZZLES)[number]) {
  return puzzle.solution.map((step) => {
    const card = puzzle.availableEquations.find((eq) => eq.id === step.equationId)!;
    return { ...card, isReversed: step.reverse, multiplier: step.multiply };
  });
}
