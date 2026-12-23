import { describe, expect, it } from 'vitest';

import { HINT_GAVE_ANSWER, challenges } from '../data/level1';
import { totals } from '../utils/slips';

/**
 * Stig 1's data (`data/level1.ts`).
 *
 * Each question says what it is about in numbers, beside the answer it stores, so the
 * answer can be held to the chemistry and the first wrong verdict can be worked out from
 * it. And a wrong option's `explanation` is what a first wrong try is told, so it must say
 * what is wrong with that option and stop there.
 */

/** Valence electrons from the group number, as the level's first page teaches it. */
const valence = (group: number) => (group <= 2 ? group : group - 10);

describe('each stored answer follows from the question’s own numbers', () => {
  it('an atom: from its group', () => {
    const atoms = challenges.filter((challenge) => challenge.element);
    expect(atoms).toHaveLength(2);
    for (const challenge of atoms) {
      expect(valence(challenge.element!.group), challenge.title).toBe(challenge.correctAnswer);
    }
  });

  it('a molecule or an ion: every atom’s valence electrons, less the charge', () => {
    const sums = challenges.filter((challenge) => challenge.elements);
    expect(sums.map((challenge) => challenge.molecule)).toEqual(['H₂O', 'NH₃', 'CO₂', 'OH⁻']);
    for (const challenge of sums) {
      expect(totals(challenge).answer, challenge.molecule).toBe(challenge.correctAnswer);
    }
  });

  it('what an atom lacks: eight less what it has', () => {
    const lacks = challenges.filter((challenge) => challenge.has !== undefined);
    expect(lacks).toHaveLength(1);
    expect(8 - lacks[0].has!).toBe(lacks[0].correctAnswer);
  });

  it('every question is one of those, or the one choice', () => {
    for (const challenge of challenges) {
      const kinds = [
        challenge.element,
        challenge.elements,
        challenge.has,
        challenge.options,
      ].filter((kind) => kind !== undefined);
      expect(kinds, challenge.title).toHaveLength(1);
    }
  });
});

describe('the choice question', () => {
  const choice = challenges.filter((challenge) => challenge.options);

  it('has one right option, which carries no reason of its own', () => {
    expect(choice).toHaveLength(1);
    const right = choice[0].options!.filter((option) => option.correct);
    expect(right).toHaveLength(1);
    expect(right[0].text).toBe(`${choice[0].correctAnswer} rafeindir`);
    expect(right[0].explanation).toBeUndefined();
  });

  it('tells a wrong option what is wrong with it, and not the answer', () => {
    const wrong = choice[0].options!.filter((option) => !option.correct);
    expect(wrong).toHaveLength(3);
    for (const option of wrong) {
      expect(option.explanation, option.text).toBeTruthy();
      // "8" would be the answer; "áttureglan" names the rule the question is about, not
      // the number.
      expect(option.explanation).not.toMatch(/(?<!\d)8(?!\d)/);
      expect(option.explanation).not.toMatch(/átta\b/i);
    }
  });
});

describe('hints', () => {
  it('every question has four tiers, and names the first that states its answer', () => {
    for (const challenge of challenges) {
      const tiers = [
        challenge.hints.topic,
        challenge.hints.strategy,
        challenge.hints.method,
        challenge.hints.solution,
      ];
      for (const tier of tiers) expect(tier, challenge.title).toBeTruthy();
      const revealsAt = challenge.revealsAt ?? 4;
      expect(HINT_GAVE_ANSWER[revealsAt]).toBeTruthy();
      // The tier named does state the answer.
      expect(tiers[revealsAt - 1], challenge.title).toMatch(
        new RegExp(`(?<!\\d)${challenge.correctAnswer}(?!\\d)`)
      );
    }
    // Chlorine and the octet question state theirs one tier early.
    expect(challenges.map((challenge) => challenge.revealsAt ?? 4)).toEqual([
      4, 3, 4, 4, 4, 4, 3, 4,
    ]);
  });
});
