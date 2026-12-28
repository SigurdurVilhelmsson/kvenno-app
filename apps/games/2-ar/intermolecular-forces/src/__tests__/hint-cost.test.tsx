// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { playLevel1, playLevel2, playLevel3, type Pick } from './playthrough';

/**
 * No game on the platform charges for a hint (CLAUDE.md: "Hint usage is never penalized").
 * All three levels here once did: a correct answer was worth 15 points unaided and 8 after
 * the hint in parts 1 and 2, and 12 against 6 in part 3.
 *
 * Points are gone altogether now (mobile-pass decision 1 (b)). Each level is played through
 * the real component twice, the same way, once opening the hint on every item: the count it
 * reports must be the same, and no score may show anywhere on the way.
 */

clockPastNextGuard();

const SCORE = [/\bStig:\s*\d/, /\d+\s*stig\b/i, /Heildarstig/];
const PICKS: Pick[] = ['correct', 'wrong', 'second', 'twice'];
const picks = (index: number) => PICKS[index % PICKS.length];

describe.each([
  ['1. Greina kraftana', playLevel1],
  ['2. Raða eftir eiginleikum', playLevel2],
  ['3. Skýra eiginleika efna', playLevel3],
] as const)('%s: a hint costs nothing', (_, play) => {
  it('reports the same count with the hint open on every item, and shows no score', () => {
    const plain = play(picks);
    const hinted = play(picks, { hint: true });
    expect(hinted.correct).toBe(plain.correct);
    expect(hinted.total).toBe(plain.total);
    expect(plain.correct).toBeGreaterThan(0);
    expect(plain.correct).toBeLessThan(plain.total);

    for (const run of [plain, hinted]) {
      for (const text of [...run.prompts, ...run.verdicts.flat(), run.result]) {
        for (const pattern of SCORE) expect(text).not.toMatch(pattern);
      }
    }
    // The hint was open on every item of the second run, and on none of the first.
    expect(hinted.prompts.every((text) => text.includes('Vísbending: '))).toBe(true);
    expect(plain.prompts.some((text) => text.includes('Vísbending: '))).toBe(false);
  }, 20_000);
});
