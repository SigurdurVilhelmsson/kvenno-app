// @vitest-environment jsdom
import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { openTiers, playLevel1 } from './playthrough';
import { HINT_GAVE_ANSWER } from '../components/Level1';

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
