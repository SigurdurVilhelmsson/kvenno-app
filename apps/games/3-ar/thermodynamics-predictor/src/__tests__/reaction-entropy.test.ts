import { describe, expect, it } from 'vitest';

import { REASON_TEXT, entropyReason, gasBeforeAfter, reasonText } from '../utils/reaction-entropy';
import { ALL_PROBLEMS } from './play';

/**
 * Beside every problem the game says why ΔS° has its sign, and draws the gas before and after.
 *
 * **Why this exists.** There was one text and one picture for ΔS° > 0 and one for ΔS° < 0:
 * `Lofttegundir myndast` stood beside burning carbon, where the moles of gas are equal, and a gas
 * drawn into a lump beside freezing water.
 */
const RISES = ['gasUp', 'solidGoes'];
const FALLS = ['gasDown', 'solidForms'];

describe('why ΔS° has its sign', () => {
  it.each(ALL_PROBLEMS.map(({ problem }) => [problem.name, problem] as const))(
    '%s: the reason agrees with the stored ΔS°',
    (_, problem) => {
      const reason = entropyReason(problem.reaction);
      if (RISES.includes(reason)) expect(problem.deltaS).toBeGreaterThan(0);
      if (FALLS.includes(reason)) expect(problem.deltaS).toBeLessThan(0);
      expect(reasonText(problem).length).toBeGreaterThan(0);
      // Every substance's state was read, or the count would leave one out. An equation with no
      // states (ATP, the two forms of carbon, the protein) is said not to show the sign.
      const terms = problem.reaction.split(/ → | \+ /);
      const read = terms.filter((term) => /\((s|l|g|aq)\)$/.test(term)).length;
      expect([0, terms.length]).toContain(read);
      if (read === 0) expect(reason).toBe('unread');
    }
  );

  it('counts a half mole', () => {
    expect(gasBeforeAfter('CO(g) + ½O₂(g) → CO₂(g)')).toEqual([1.5, 1]);
    expect(entropyReason('C(s) + ½O₂(g) → CO(g)')).toBe('gasUp');
  });

  it('does not claim a sign where the moles of gas are equal', () => {
    expect(entropyReason('C(s) + O₂(g) → CO₂(g)')).toBe('gasEven');
    expect(REASON_TEXT.gasEven).toContain('jafnmörg');
  });
});
