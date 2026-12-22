import { describe, expect, it } from 'vitest';

import { formatDecimal } from '@shared/utils';

import { isAnswerCorrect, LEVEL3_CHALLENGES } from '../data/level3-challenges';
import { answerText, matchSlip, sameAnswer, slipsFor } from '../data/level3-slips';

/**
 * Stig 3's known mistakes (`data/level3-slips.ts`): the number each one makes
 * and the sentence a first wrong verdict then shows.
 *
 * The sentence names the mistake and must not hand over the answer, which is
 * printed only after a second wrong try. A slip that the grader would accept
 * is not a mistake at all, and two slips of one problem that land on the same
 * number could not be told apart.
 */

const each = LEVEL3_CHALLENGES.map((c) => [c.id, c] as const);

describe('the known mistakes of Stig 3', () => {
  it('cover most of the problems', () => {
    const covered = LEVEL3_CHALLENGES.filter((c) => slipsFor(c).length > 0);
    expect(covered.length).toBeGreaterThanOrEqual(LEVEL3_CHALLENGES.length - 2);
  });

  it.each(each)('problem %i: every slip is a real number, and wrong', (_id, challenge) => {
    for (const slip of slipsFor(challenge)) {
      expect(Number.isFinite(slip.value), slip.text).toBe(true);
      expect(isAnswerCorrect(challenge, slip.value), `${slip.value}: ${slip.text}`).toBe(false);
      // Not merely outside the tolerance by a hair: a student one rounding
      // step from the answer must never be read as having made the mistake.
      expect(
        sameAnswer(challenge, slip.value, challenge.correctAnswer),
        `${slip.value}: ${slip.text}`
      ).toBe(false);
    }
  });

  it.each(each)(
    'problem %i: no two slips with different advice share a number',
    (_id, challenge) => {
      const slips = slipsFor(challenge);
      for (let a = 0; a < slips.length; a += 1) {
        for (let b = a + 1; b < slips.length; b += 1) {
          if (slips[a].text === slips[b].text) continue;
          expect(
            sameAnswer(challenge, slips[a].value, slips[b].value),
            `${slips[a].value} and ${slips[b].value}`
          ).toBe(false);
        }
      }
    }
  );

  it.each(each)('problem %i: a slip is found again from the number it makes', (_id, challenge) => {
    for (const slip of slipsFor(challenge)) {
      // As a student would type it: rounded as the answer is printed, or a figure further.
      for (const extra of [0, 1]) {
        const typed = Number(slip.value.toFixed(challenge.answerDecimals + extra));
        if (!sameAnswer(challenge, typed, slip.value)) continue;
        expect(matchSlip(challenge, typed)?.text, String(typed)).toBe(slip.text);
      }
    }
  });

  it('are not found in the right answer, in nonsense or in what is not a number', () => {
    for (const challenge of LEVEL3_CHALLENGES) {
      expect(matchSlip(challenge, challenge.correctAnswer), `problem ${challenge.id}`).toBeNull();
      expect(matchSlip(challenge, 999), `problem ${challenge.id}`).toBeNull();
      expect(matchSlip(challenge, Number.NaN), `problem ${challenge.id}`).toBeNull();
    }
  });
});

describe('what a first wrong verdict on Stig 3 can say', () => {
  it.each(each)('problem %i: neither a slip nor the hint contains the answer', (_id, challenge) => {
    const printed = formatDecimal(challenge.correctAnswer, challenge.answerDecimals);
    const sentences = [challenge.hintIs, ...slipsFor(challenge).map((slip) => slip.text)];
    for (const sentence of sentences) {
      // The answer as a number on its own, not as part of a longer one.
      const asNumber = new RegExp(`(^|[^\\d,])${printed}(?!\\d)`);
      expect(asNumber.test(sentence), `"${sentence}" gives ${printed}`).toBe(false);
      expect(sentence, `"${sentence}"`).not.toContain('Rétt svar');
    }
  });

  it('prints the answer with its unit, to the figures the problem states', () => {
    const [first] = LEVEL3_CHALLENGES;
    expect(answerText(first)).toBe(
      `${formatDecimal(first.correctAnswer, first.answerDecimals)} ${first.unit}`
    );
    const unitless = LEVEL3_CHALLENGES.find((c) => !c.unit)!;
    expect(answerText(unitless)).toBe(
      formatDecimal(unitless.correctAnswer, unitless.answerDecimals)
    );
    for (const challenge of LEVEL3_CHALLENGES) expect(answerText(challenge)).not.toMatch(/\d\.\d/);
  });
});
