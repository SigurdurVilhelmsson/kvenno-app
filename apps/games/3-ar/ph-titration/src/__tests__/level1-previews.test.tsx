// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  answer1,
  onward,
  openLevel1,
  optionOf,
  options,
  pick1,
  press,
  stubBrowser,
  type Play,
} from './play';
import { indicators } from '../data/indicators';
import { LEVEL1_CHALLENGES } from '../data/level1-challenges';
import { acceptableIndicatorsFor } from '../data/level2-puzzles';
import { titrations } from '../data/titrations';
import type { MonoproticTitration } from '../types';

/**
 * Stig 1 draws a question's curve only where the curve does not answer it.
 * Question 1 asks which description is the strong-acid curve and drew that
 * curve, equivalence point marked at pH 7, beside the options; question 6 has
 * no curve of its own and drew a made-up one with its marker off the line.
 *
 * Since 2026-12-22 a wrong first try may be tried again, so the curve that
 * answers a question waits for the answer to be out: a right answer, or the
 * one printed after a second wrong try. It is not drawn under a first wrong
 * verdict.
 */

beforeAll(stubBrowser);
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const curveShown = () => screen.queryByLabelText('Títrunarferill') !== null;

/** Whether each question showed a curve before its answer and with its last verdict. */
function curves(how: Play): Map<number, [boolean, boolean]> {
  openLevel1();
  const seen = new Map<number, [boolean, boolean]>();
  for (const c of LEVEL1_CHALLENGES) {
    const before = curveShown();
    answer1(c, how);
    seen.set(c.id, [before, curveShown()]);
    onward();
  }
  return seen;
}

describe('Stig 1 curve previews', () => {
  it.each(['right', 'twice'] as const)(
    'shows a "which curve" question its curve only once the answer is out (%s)',
    (how) => {
      const seen = curves(how);
      expect(seen.get(1)).toEqual([false, true]);
      expect(seen.get(2)).toEqual([false, true]);
      expect(seen.get(7)).toEqual([false, true]);
    }
  );

  it('does not draw that curve under a first wrong verdict, nor on the second try', () => {
    openLevel1();
    const [first] = LEVEL1_CHALLENGES;
    pick1(first, false);
    press('Athuga');
    expect(curveShown()).toBe(false);
    press('Reyna aftur');
    expect(curveShown()).toBe(false);
  });

  it('shows the buffer question its curve throughout, and no curve where there is none', () => {
    const seen = curves('right');
    expect(seen.get(5)).toEqual([true, true]);
    for (const id of [3, 4, 6]) expect(seen.get(id), `question ${id}`).toEqual([false, false]);
  });

  it('keeps the buffer question its curve through a wrong try', () => {
    openLevel1();
    for (const c of LEVEL1_CHALLENGES.slice(0, 4)) {
      answer1(c);
      onward();
    }
    const buffer = LEVEL1_CHALLENGES[4];
    expect(buffer.id).toBe(5);
    pick1(buffer, false);
    press('Athuga');
    expect(curveShown()).toBe(true);
    press('Reyna aftur');
    expect(curveShown()).toBe(true);
  });

  it('marks the chosen option as checked, one at a time', () => {
    openLevel1();
    const [a, b] = LEVEL1_CHALLENGES[0].options!;
    expect(optionOf(a.labelIs).getAttribute('aria-checked')).toBe('false');
    fireEvent.click(optionOf(a.labelIs));
    expect(optionOf(a.labelIs).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(optionOf(b.labelIs));
    expect(optionOf(a.labelIs).getAttribute('aria-checked')).toBe('false');
    expect(optionOf(b.labelIs).getAttribute('aria-checked')).toBe('true');
  });
});

describe('Stig 1 question 1 shows three unlabelled curves', () => {
  const [first] = LEVEL1_CHALLENGES;

  it('draws each option as a curve and names it only to a screen reader until the answer is out', () => {
    openLevel1();
    expect(options()).toHaveLength(3);
    for (const option of options()) {
      expect(option.querySelector('svg[aria-hidden="true"]')).toBeTruthy();
      expect(option.querySelector('.sr-only')?.textContent).toMatch(/pH byrjar/);
    }
    // They are lettered by where the shuffle put them, in the group the question names.
    expect(options().map((o) => o.textContent!.trim().slice(0, 2))).toEqual(['a.', 'b.', 'c.']);
    expect(screen.getByRole('radiogroup').getAttribute('aria-label')).toBe(first.questionIs);
  });

  it('keeps the descriptions for a screen reader through a first wrong verdict', () => {
    openLevel1();
    pick1(first, false);
    press('Athuga');
    for (const option of options()) expect(option.querySelector('.sr-only')).toBeTruthy();
  });

  it.each(['right', 'twice'] as const)(
    'prints them for everyone once the answer is out (%s)',
    (how) => {
      openLevel1();
      answer1(first, how);
      for (const option of options()) {
        expect(option.querySelector('.sr-only')).toBeNull();
        expect(option.textContent).toMatch(/pH byrjar/);
      }
    }
  );
});

describe('Stig 1 question 7, a weak base titrated with a strong acid', () => {
  it("names the litvísir Stig 2 accepts for NH₃ + HCl, and the curve's falling shape", () => {
    const q = LEVEL1_CHALLENGES.find((c) => c.id === 7)!;
    const right = q.options!.find((o) => o.isCorrect)!;
    expect(right.labelIs).toMatch(/lækkar/);
    expect(right.labelIs).toMatch(/undir pH 7/);
    const nh3 = titrations.find((t) => t.type === 'strong-weak')!;
    const accepted = acceptableIndicatorsFor(nh3 as MonoproticTitration);
    const named = indicators.filter((i) =>
      right.labelIs.toLowerCase().includes(i.name.toLowerCase())
    );
    expect(named.map((i) => i.id)).toEqual(['methyl-red']);
    expect(accepted).toContain('methyl-red');
    for (const wrong of q.options!.filter((o) => !o.isCorrect)) {
      const n = indicators.filter((i) =>
        wrong.labelIs.toLowerCase().includes(i.name.toLowerCase())
      );
      // A wrong option is wrong by its curve or its litvísir, never right on both.
      expect(
        wrong.labelIs.includes('undir pH 7') &&
          wrong.labelIs.includes('lækkar') &&
          n.every((i) => accepted.includes(i.id))
      ).toBe(false);
    }
  });
});
