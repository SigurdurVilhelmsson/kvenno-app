// @vitest-environment jsdom
import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { LEVEL3_ANSWERS, open, playLevel3, radios } from './playthrough';
import { challenges } from '../components/Level3';

/**
 * Level 3 rendered its options in data order, and the data holds the correct
 * one second on 6 of the 8 challenges and first on the other two — so "the
 * middle one" beat reading the question, the defect `2-ar/organic-nomenclature`
 * Level 3 was fixed for at 6 of 10.
 *
 * Options now shuffle once per challenge (a `useMemo` keyed on the index, the
 * repo's idiom). Grading reads each option's own `correct` flag, which travels
 * with it, so reordering cannot mis-score; the second block plays the level
 * through to prove it.
 *
 * Queries are scoped to the rendered container: the repo runs vitest with
 * `retry: 2` and no RTL auto-cleanup.
 */

afterEach(cleanup);

// Næsta ignores a press within 400 ms of appearing; these tests press it at once.
clockPastNextGuard();

const texts = (container: HTMLElement) => radios(container).map((radio) => radio.textContent);

describe('the options are shuffled', () => {
  it('does not always put the correct answer in the same place', () => {
    // Question 1's answer is first in the data. Over 30 mounts it must land
    // elsewhere at least once; staying put by luck is 3^-29.
    const positions = new Set<number>();
    for (let attempt = 0; attempt < 30; attempt++) {
      const level = open(3);
      positions.add(texts(level.container).indexOf(LEVEL3_ANSWERS[0]));
      level.unmount();
    }
    expect([...positions].every((p) => p >= 0)).toBe(true);
    // Before the fix: {0}.
    expect(positions.size).toBeGreaterThan(1);
  });

  it('holds the order still while the student chooses, checks and tries again', () => {
    const level = open(3);
    const before = texts(level.container);
    const wrong = radios(level.container).find((radio) => radio.textContent !== LEVEL3_ANSWERS[0]);
    fireEvent.click(wrong!);
    expect(texts(level.container)).toEqual(before);
    fireEvent.click(level.ui.getByRole('button', { name: 'Athuga' }));
    expect(texts(level.container)).toEqual(before);
    fireEvent.click(level.ui.getByRole('button', { name: 'Reyna aftur' }));
    expect(texts(level.container)).toEqual(before);
  });
});

describe('grading follows the answer, not the position', () => {
  it('the answers written out here are the ones the data marks', () => {
    expect(challenges.map((c) => c.options.find((option) => option.correct)?.text)).toEqual(
      LEVEL3_ANSWERS
    );
  });

  it('counts every correct answer', () => {
    const run = playLevel3('correct');
    expect([run.correct, run.total, run.reports]).toEqual([8, 8, 1]);
    for (const [verdict] of run.verdicts) expect(verdict).toContain('Rétt!');
  });

  it('counts no wrong answer', () => {
    const run = playLevel3('wrong');
    expect([run.correct, run.total, run.reports]).toEqual([0, 8, 1]);
    for (const [verdict] of run.verdicts) expect(verdict).toContain('Rangt');
  });
});
