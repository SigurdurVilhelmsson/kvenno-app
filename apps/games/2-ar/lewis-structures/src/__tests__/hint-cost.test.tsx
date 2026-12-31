// @vitest-environment jsdom
import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { challenges as level3 } from '../data/level3';
import { clockPastNextGuard } from './next-guard-clock';
import { openTiers, playLevel1, playLevel3, type Section } from './playthrough';

/**
 * Hints are free. Part 1 used to pay 15 × the HintSystem tier multiplier (0.8
 * down to 0.4) and show the cost; part 3 paid 15 without its hint and 8 with it,
 * and said nothing. `CLAUDE.md` recorded that no game charged for a hint any
 * more; this one had been missed (mobile-pass decision 2, ruled (b) 2026-09-30).
 *
 * Each level is played through twice, once opening every hint, and must report
 * the same result. Queries are scoped to each rendered container.
 */

afterEach(cleanup);
clockPastNextGuard();

/** No cost shown for a hint, and no running score. */
const noPoints = (screens: string[]) => {
  for (const screen of screens) {
    expect(screen).not.toMatch(/Stig: \d/);
    expect(screen).not.toMatch(/\d+ stig\b/);
  }
};

describe('a hint never changes the result', () => {
  // Tiers 1 and 2 never state the answer. The tier that does is a revealed answer
  // (REVIEW-QUEUE C3, extended 2026-11-15): hint-reveals-answer.test.tsx.
  it('part 1 reports 8 of 8 with or without its first two hint tiers open', () => {
    const plain = playLevel1();
    expect([plain.correct, plain.total]).toEqual([8, 8]);
    const hinted = playLevel1('correct', { before: (section) => openTiers(section, 2) });
    expect([hinted.correct, hinted.total]).toEqual([8, 8]);
    noPoints([...plain.screens.flat(), ...hinted.screens.flat(), hinted.result]);
  });

  // Three of the hints on part 3's five counted questions leave chemistry to do, and those cost
  // nothing. The other two settle the answer, and a right answer given with one open is not counted (Siggi,
  // 2026-12-23): hint-reveals-answer.test.tsx.
  it('part 3 reports 5 of 5 with every hint open that leaves chemistry to do', () => {
    const plain = playLevel3();
    expect([plain.correct, plain.total]).toEqual([5, 5]);
    const openHint = ({ ui }: Section, index: number) => {
      if (!level3[index].hintSettles)
        fireEvent.click(ui.getByRole('button', { name: 'Vísbending' }));
    };
    const hinted = playLevel3('correct', { before: openHint });
    expect([hinted.correct, hinted.total]).toEqual([5, 5]);
    noPoints([...plain.screens.flat(), ...hinted.screens.flat(), hinted.result]);
  });
});
