// @vitest-environment jsdom
import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import {
  LEVEL3_ANSWERS,
  advance,
  answerLevel3,
  check,
  open,
  openTiers,
  playLevel1,
  playLevel3,
  type Section,
} from './playthrough';
import { HINT_GAVE_ANSWER } from '../components/Level1';
import { HINT_SETTLED } from '../components/Level3';
import { challenges as level3 } from '../data/level3';

/**
 * REVIEW-QUEUE C3 (2026-10-23): a hint that states the answer counts as a revealed answer.
 * Siggi extended it to Lewis Stig 1 on 2026-11-15. Every question's fourth tier is the worked
 * solution, and questions 2 (Cl, 17 − 10 = 7) and 7 (the octet) state it at the third.
 */
afterEach(cleanup);
clockPastNextGuard();

describe('Lewis Stig 1, a hint that gives the answer', () => {
  it('counts no answer given after the worked solution', () => {
    const run = playLevel1('correct', { before: (section) => openTiers(section, 4) });
    expect([run.correct, run.total]).toEqual([0, 8]);
    // Said under every `Rétt!`, in the verdict panel, naming the tier that gave it.
    run.verdicts.forEach(([verdict], index) => {
      expect(verdict).toContain('Rétt!');
      expect(verdict).toContain(HINT_GAVE_ANSWER[index === 1 || index === 6 ? 3 : 4]);
    });
  });

  it('counts the two answers the third tier states as revealed too', () => {
    const run = playLevel1('correct', { before: (section) => openTiers(section, 3) });
    expect([run.correct, run.total]).toEqual([6, 8]);
    const told = run.verdicts.map(([verdict]) => verdict.includes(HINT_GAVE_ANSWER[3]));
    expect(told).toEqual([false, true, false, false, false, false, true, false]);
  });

  it('counts a wrong first answer put right with the worked solution open as revealed too', () => {
    // The second try is free, but not an answer read off the hint.
    const run = playLevel1('second', { before: (section) => openTiers(section, 4) });
    expect([run.correct, run.total]).toEqual([0, 8]);
  });
});

/**
 * One rule in every game (Siggi, 2026-12-23): after a hint that leaves only arithmetic the
 * item is not counted, as after one that states the answer. Stig 3 has one hint a question.
 * Question 2's is the formal-charge formula with the numbers in, which leaves one sum; those
 * of questions 5, 6 and 8 are the right option in other words. The other four name a rule or
 * repeat what the screen shows, and cost nothing.
 */
describe('Lewis Stig 3, a hint that leaves no chemistry to do', () => {
  const openHint = ({ ui }: Section) =>
    fireEvent.click(ui.getByRole('button', { name: 'Vísbending' }));

  it('marks those four hints, and no other', () => {
    expect(level3.map((challenge) => challenge.hintSettles ?? null)).toEqual([
      null,
      'sum',
      null,
      null,
      'answer',
      'answer',
      null,
      'answer',
    ]);
    // A hint that writes the formula out with the numbers in is always marked.
    for (const challenge of level3) {
      if (/^FC = [+−]?\d/.test(challenge.hint)) expect(challenge.hintSettles).toBe('sum');
    }
  });

  it('counts no right answer given with one of them open, and says so', () => {
    const run = playLevel3('correct', { before: openHint });
    expect([run.correct, run.total]).toEqual([4, 8]);
    expect(run.result).toContain('4 af 8 rétt');
    run.verdicts.forEach(([verdict], index) => {
      expect(verdict).toContain('Rétt!');
      const kind = level3[index].hintSettles;
      expect(verdict.includes(HINT_SETTLED.sum), `question ${index + 1}`).toBe(kind === 'sum');
      expect(verdict.includes(HINT_SETTLED.answer), `question ${index + 1}`).toBe(
        kind === 'answer'
      );
    });
  });

  it('counts none of them put right on a second try with the hint still open', () => {
    // Question 4 has two options and so one try: it is wrong here. Of the other seven, the
    // three whose hint costs nothing count on the second try.
    const run = playLevel3('second', { before: openHint });
    expect([run.correct, run.total]).toEqual([3, 8]);
  });

  it('counts all eight when no hint is opened', () => {
    const run = playLevel3('correct');
    expect([run.correct, run.total]).toEqual([8, 8]);
    for (const [verdict] of run.verdicts) {
      expect(verdict).not.toContain(HINT_SETTLED.sum);
      expect(verdict).not.toContain(HINT_SETTLED.answer);
    }
  });

  it('starts the count afresh when the level is played again', () => {
    // `Æfa aftur` on the same screen: the second run must not carry the first run's
    // uncounted answers.
    const section = open(3);
    const { container, ui, onComplete, unmount } = section;
    const playRun = (withHints: boolean) => {
      LEVEL3_ANSWERS.forEach((_, index) => {
        if (withHints) openHint(section);
        answerLevel3(container, index, true);
        check(ui);
        advance(ui);
      });
    };
    playRun(true);
    fireEvent.click(ui.getByRole('button', { name: 'Æfa aftur' }));
    playRun(false);
    expect(onComplete.mock.calls).toEqual([
      [4, 8],
      [8, 8],
    ]);
    unmount();
  });
});
