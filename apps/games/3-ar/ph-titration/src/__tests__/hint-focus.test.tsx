// @vitest-environment jsdom
import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { LEVEL1_CHALLENGES } from '../data/level1-challenges';
import { LEVEL2_PUZZLES } from '../data/level2-puzzles';
import { LEVEL3_CHALLENGES } from '../data/level3-challenges';
import {
  button,
  chooseIndicator,
  hintsShown,
  hintWords,
  openLevel1,
  openLevel2,
  openLevel3,
  pour,
  press,
  recordEndpoint,
  settle,
  stubBrowser,
} from './play';

// Parts 2 and 3 open the hint in place of the button that opened it, so focus
// went with the button to <body> (design P3.5: focus never falls to <body>).
// Both move focus to the hint. Part 1 opens its hints one at a time from the
// same button, which goes with the last of them, so it does the same: focus is
// on the hint just opened. jsdom has no matchMedia, so this is the desktop
// path: focus moves, the page does not.

beforeAll(stubBrowser);

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const focused = () => document.activeElement as HTMLElement;

/** Opens the hint from the keyboard, as its button had focus. */
function openHint() {
  const hint = button('Vísbending')!;
  hint.focus();
  fireEvent.click(hint);
  settle();
}

describe('ph-titration hint focus', () => {
  it('part 1: each hint takes focus as it opens, the last one too', () => {
    openLevel1();
    const { topic, strategy, method } = LEVEL1_CHALLENGES[0].hints;
    for (const hint of [topic, strategy, method]) {
      openHint();
      expect(focused()).not.toBe(document.body);
      expect(hintWords(focused().textContent)).toBe(hint);
    }
    expect(button('Vísbending')).toBeNull();
  });

  it('part 2: opening the hint focuses the hint, not <body>', () => {
    openLevel2();
    openHint();
    expect(hintWords(focused().textContent)).toBe(LEVEL2_PUZZLES[0].hintIs);
    expect(button('Vísbending')).toBeNull();
  });

  it('part 3: opening the hint focuses the hint, not <body>', () => {
    openLevel3();
    openHint();
    expect(hintWords(focused().textContent)).toBe(LEVEL3_CHALLENGES[0].hintIs);
    expect(button('Vísbending')).toBeNull();
  });
});

describe('Part 2: the hint belongs to the step it was opened on', () => {
  const puzzle = LEVEL2_PUZZLES[0];

  it('is offered at every step of the bench', () => {
    openLevel2();
    expect(button('Vísbending')).toBeTruthy();
    chooseIndicator(puzzle.acceptableIndicators[0]);
    expect(button('Vísbending')).toBeTruthy();
    pour(5);
    recordEndpoint();
    expect(button('Vísbending')).toBeTruthy();
  });

  it('closes as the bench moves to the next step, and its button is there again', () => {
    openLevel2();
    press('Vísbending');
    expect(hintsShown()).toEqual([puzzle.hintIs]);

    chooseIndicator(puzzle.acceptableIndicators[0]);
    expect(hintsShown()).toEqual([]);
    expect(button('Vísbending')).toBeTruthy();

    press('Vísbending');
    expect(hintsShown()).toEqual([puzzle.hintIs]);
    pour(5);
    recordEndpoint();
    expect(hintsShown()).toEqual([]);
    expect(button('Vísbending')).toBeTruthy();
  });
});
