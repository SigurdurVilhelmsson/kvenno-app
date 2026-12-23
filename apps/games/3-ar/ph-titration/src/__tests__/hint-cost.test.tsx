// @vitest-environment jsdom
import { cleanup } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  answer1,
  answer3,
  button,
  hintsShown,
  onward,
  openHints,
  openLevel1,
  openLevel2,
  openLevel3,
  playPuzzle,
  press,
  stubBrowser,
} from './play';
import { LEVEL1_CHALLENGES } from '../data/level1-challenges';
import { LEVEL2_PUZZLES } from '../data/level2-puzzles';
import { LEVEL3_CHALLENGES } from '../data/level3-challenges';

// Level 1 scaled its award by the shared HintSystem's tier multiplier
// (1.0 / 0.8 / 0.6 / 0.4 / 0.4), so revealing all four tiers cut a correct
// answer from 100 points to 40 — a real penalty, unlike Levels 2 and 3, which
// only *claimed* one while awarding a flat 100 and 20 respectively. The
// multiplier went in August 2026; the points went in October (mobile-pass
// decision 1 (b)), and the level now reports how many questions were right.
//
// This drives the real components through every item twice, once opening
// every hint first, and the two runs must report the same count. The hints
// open from the one button every game has, "Vísbending" (2026-12-22).

beforeAll(stubBrowser);

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const text = () => document.body.textContent ?? '';

describe('ph-titration hints cost nothing', () => {
  it('Stig 1 counts every right answer even when every hint is open', () => {
    const play = (useHints: boolean) => {
      const onComplete = vi.fn();
      openLevel1(onComplete);
      for (const challenge of LEVEL1_CHALLENGES) {
        if (useHints) expect(openHints()).toBe(3);
        expect(text()).not.toMatch(/Stig: \d+ \/ \d+/);
        answer1(challenge);
        onward();
      }
      return onComplete;
    };
    const n = LEVEL1_CHALLENGES.length;
    expect(play(false)).toHaveBeenCalledWith(n, n);
    cleanup();
    expect(play(true)).toHaveBeenCalledWith(n, n);
  });

  it('Stig 2 counts every right titration with the hint open', () => {
    const onComplete = vi.fn();
    openLevel2(onComplete);
    for (const puzzle of LEVEL2_PUZZLES) {
      press('Vísbending');
      expect(hintsShown()).toEqual([puzzle.hintIs]);
      playPuzzle(puzzle);
      onward();
    }
    const n = LEVEL2_PUZZLES.length;
    expect(onComplete).toHaveBeenCalledWith(n, n);
  });

  it('Stig 3 counts every right answer with the hint open', () => {
    const onComplete = vi.fn();
    openLevel3(onComplete);
    for (const challenge of LEVEL3_CHALLENGES) {
      press('Vísbending');
      expect(hintsShown()).toEqual([challenge.hintIs]);
      answer3(challenge);
      onward();
    }
    const n = LEVEL3_CHALLENGES.length;
    expect(onComplete).toHaveBeenCalledWith(n, n);
  });

  it('says nowhere that a hint costs anything', () => {
    openLevel1();
    openHints();
    expect(text()).not.toMatch(/kostar|\(\d+ stig\)/);
    cleanup();
    openLevel2();
    openHints();
    expect(text()).not.toMatch(/kostar|\(\d+ stig\)/);
    cleanup();
    openLevel3();
    openHints();
    expect(text()).not.toMatch(/kostar|\(\d+ stig\)/);
  });
});

describe('Stig 1 opens its hints one at a time, and never the one that states the answer', () => {
  it('offers the topic, the strategy and the method, then no more', () => {
    openLevel1();
    for (const challenge of LEVEL1_CHALLENGES) {
      const { topic, strategy, method, solution } = challenge.hints;
      press('Vísbending');
      expect(hintsShown()).toEqual([topic]);
      press('Vísbending');
      expect(hintsShown()).toEqual([topic, strategy]);
      press('Vísbending');
      expect(hintsShown()).toEqual([topic, strategy, method]);
      // The data's fourth tier states the answer. The loop prints the answer
      // itself after a second wrong try, so the tier is not offered.
      expect(button('Vísbending')).toBeNull();
      expect(text()).not.toContain(solution);
      answer1(challenge);
      onward();
      // A new question starts with its hints closed and the button back.
      expect(hintsShown()).toEqual([]);
    }
  });

  it('keeps the open hints through a second try, and closes them with the verdict', () => {
    openLevel1();
    const [first] = LEVEL1_CHALLENGES;
    press('Vísbending');
    answer1(first, 'twice');
    expect(hintsShown()).toEqual([]);
  });
});
