import { describe, expect, it } from 'vitest';

import { challenges, LEVEL3_EXTRAS, LEVEL3_TAUGHT } from '../data/level3';

/**
 * Part 3's data (`data/level3.ts`).
 *
 * A wrong option's `explanation` is what a first wrong try is told
 * (docs/game-ux-standard.md): it says what is wrong with that option, and the answer is
 * kept back for the second try. The right option carries none: a right answer is told the
 * question's own explanation.
 */

describe('every question', () => {
  it('has one right option, and it is the one `correctAnswer` names', () => {
    expect(challenges).toHaveLength(8);
    for (const challenge of challenges) {
      const right = challenge.options.filter((option) => option.correct);
      expect(right, challenge.title).toHaveLength(1);
      // A formal charge is stored as a number and its option as the signed text.
      if (typeof challenge.correctAnswer === 'number') {
        expect(Number(right[0].id)).toBe(challenge.correctAnswer);
      } else {
        expect(right[0].id).toBe(challenge.correctAnswer);
      }
      expect(right[0].explanation, challenge.title).toBeUndefined();
      expect(new Set(challenge.options.map((option) => option.id)).size).toBe(
        challenge.options.length
      );
    }
  });

  it('tells each wrong option why, without the right option’s words', () => {
    for (const challenge of challenges) {
      const right = challenge.options.find((option) => option.correct)!;
      for (const option of challenge.options.filter((o) => !o.correct)) {
        const reason = option.explanation ?? '';
        expect(reason.length, `${challenge.title}: ${option.text}`).toBeGreaterThan(15);
        expect(reason).not.toMatch(/^Rétt/);
        expect(reason).not.toContain('Rétt svar');
        // The answer itself, as the option prints it. A bare `0` or `+1` is matched as a
        // charge standing alone, so that "½", "8 rafeindir" and the like do not count.
        const key = right.text;
        const stated = /^[+−]?\d$/.test(key)
          ? new RegExp(`(?<![\\d½+−=×] ?)${key.replace('+', '\\+')}(?![\\d,])`).test(reason)
          : reason.includes(key);
        expect(stated, `${challenge.title}: "${reason}" gives "${key}"`).toBe(false);
      }
    }
  });

  it('counts five and keeps the three on vokmyndir for the Ítarefni, in the data’s order', () => {
    expect([...LEVEL3_TAUGHT, ...LEVEL3_EXTRAS]).toEqual(challenges);
    expect(LEVEL3_TAUGHT).toHaveLength(5);
    expect(LEVEL3_EXTRAS).toHaveLength(3);
    for (const { options, question, explanation, hint } of LEVEL3_TAUGHT) {
      expect(JSON.stringify([options, question, explanation, hint])).not.toMatch(/vok/i);
    }
  });

  it('counts the resonance forms it draws', () => {
    for (const challenge of challenges.filter((c) => c.resonanceForms)) {
      const right = challenge.options.find((option) => option.correct)!;
      const valid = challenge.resonanceForms!.filter((form) => form.isValid).length;
      expect(right.text, challenge.title).toBe(`${valid} vokmyndir`);
    }
  });

  it('stores the formal charge its atom’s numbers give', () => {
    for (const challenge of challenges.filter((c) => c.atoms)) {
      for (const atom of challenge.atoms!) {
        const charge = atom.valenceElectrons - (atom.lonePairElectrons + atom.bondingElectrons / 2);
        expect(charge, `${challenge.title}: ${atom.symbol}`).toBe(atom.formalCharge);
      }
    }
  });

  it('writes a negative charge with a minus sign, not a hyphen', () => {
    const text = JSON.stringify(
      challenges.map((c) => [
        c.options.map((o) => [o.text, o.explanation]),
        c.hint,
        c.explanation,
        c.description,
      ])
    );
    expect(text).not.toMatch(/[ (=]-\d/);
    expect(text).not.toMatch(/\d - \d/);
  });
});
