// @vitest-environment jsdom
import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { check, startLevel1, typeNumber, verdictText } from './playthrough';

/**
 * Stig 1 grades an oxidation number, which is a whole number. It read the field with `parseInt`,
 * which takes `-1.5` as -1, so a non-integer answer was marked correct. A number that is not
 * whole is a wrong answer, and its verdict works the sum out with it like any other. Queries are
 * scoped to the rendered container and every render is unmounted (vitest `retry: 2`).
 */
afterEach(cleanup);

/** Answers question 1, Cl in NaCl, whose oxidation number is −1, and reads the verdict. */
function answerFirstQuestion(value: string) {
  const { container, ui, unmount } = startLevel1();
  typeNumber(ui, value);
  check(ui);
  const verdict = verdictText(container);
  unmount();
  return verdict;
}

describe('Stig 1 oxidation numbers are whole numbers', () => {
  it('accepts -1 for Cl in NaCl, also written -1.0', () => {
    for (const value of ['-1', '-1.0']) {
      const verdict = answerFirstQuestion(value);
      expect(verdict, value).toContain('Rétt!');
      expect(verdict, value).toContain('Oxunartala Cl í NaCl er −1: (+1) + (−1) = 0.');
    }
  });

  it('rejects -1.5, -1.9 and the other near misses parseInt used to round away', () => {
    for (const value of ['-1.5', '-1.9', '-1.01', '1', '0', '-2']) {
      const verdict = answerFirstQuestion(value);
      expect(verdict, value).toContain('Rangt');
      expect(verdict, value).not.toContain('Rétt svar');
    }
  });

  it('works the sum out with the number given, whole or not', () => {
    expect(answerFirstQuestion('-1.5')).toContain(
      'Með Cl = −1,5 er summan (+1) + (−1,5) = −0,5, en hún á að vera 0.'
    );
    expect(answerFirstQuestion('-2')).toContain(
      'Með Cl = −2 er summan (+1) + (−2) = −1, en hún á að vera 0.'
    );
  });
});
