// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Level1 from '../components/Level1';
import { LEVEL2_PUZZLES, LEVEL3_PUZZLES } from '../data';
import { clockPastNextGuard } from './next-guard-clock';
import {
  onward,
  openHints,
  openLevel2,
  openLevel3,
  playDirection,
  playMasses,
  playMoles,
  playRatio,
  playVolumes,
  truth2,
  truth3,
} from './play';

/**
 * Hints are free, and nothing here is paid in points (mobile-pass decisions
 * 2 (b) and 1 (b)).
 *
 * All three levels once paid 100 points times the shared HintSystem's tier
 * multiplier (1.0 / 0.8 / 0.6 / 0.4), so a student who opened every tier earned
 * 40. Parts 2 and 3 are played here twice, once opening every hint of every
 * step before answering, and the two runs must end on the same count, with no
 * point on screen in either. Part 1 has nothing to check and so no hint at all.
 */

clockPastNextGuard();

beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.body.innerHTML = '';
});

function expectNoPoints(where: string) {
  const text = document.body.textContent ?? '';
  // The level headings ("part 2: …") are not matched: neither form has a number
  // before the word or a number straight after its colon.
  expect(text, where).not.toMatch(/Stig:\s*\d/);
  expect(text, where).not.toMatch(/\d+\s*stig\b/);
}

/** Part 2 played right throughout; returns what it reported and how many hints opened. */
function runLevel2(withHints: boolean) {
  const onResult = vi.fn();
  let opened = 0;
  const help = () => {
    if (withHints) opened += openHints();
    expectNoPoints('2. Henderson-Hasselbalch-jafnan');
  };
  openLevel2(0, onResult);
  for (const puzzle of LEVEL2_PUZZLES) {
    help();
    playDirection(puzzle);
    help();
    playRatio(truth2(puzzle).ratio);
    help();
    playMasses(puzzle);
    expectNoPoints('2. Henderson-Hasselbalch-jafnan');
    onward();
  }
  const shown = document.querySelector('[data-result]')?.textContent;
  cleanup();
  localStorage.clear();
  return { result: onResult.mock.calls, shown, opened };
}

function runLevel3(withHints: boolean) {
  const onResult = vi.fn();
  let opened = 0;
  const help = () => {
    if (withHints) opened += openHints();
    expectNoPoints('3. Stuðpúði úr stofnlausnum');
  };
  openLevel3(0, onResult);
  for (const puzzle of LEVEL3_PUZZLES) {
    help();
    playRatio(truth3(puzzle).ratio);
    help();
    playMoles(puzzle);
    help();
    playVolumes(puzzle);
    expectNoPoints('3. Stuðpúði úr stofnlausnum');
    onward();
  }
  const shown = document.querySelector('[data-result]')?.textContent;
  cleanup();
  localStorage.clear();
  return { result: onResult.mock.calls, shown, opened };
}

describe('a hint never changes the result', () => {
  it('part 2 ends the same with or without every hint open', () => {
    const plain = runLevel2(false);
    const helped = runLevel2(true);
    // Three steps a puzzle, each with at least two hints.
    expect(helped.opened).toBeGreaterThanOrEqual(LEVEL2_PUZZLES.length * 6);
    expect(plain.opened).toBe(0);
    expect(helped.result).toEqual(plain.result);
    expect(helped.result).toEqual([[5, 5]]);
    expect(helped.shown).toBe('5 af 5 rétt');
  });

  it('part 3 ends the same with or without every hint open', () => {
    const plain = runLevel3(false);
    const helped = runLevel3(true);
    expect(helped.opened).toBeGreaterThanOrEqual(LEVEL3_PUZZLES.length * 6);
    expect(helped.result).toEqual(plain.result);
    expect(helped.result).toEqual([[5, 5]]);
    expect(helped.shown).toBe('5 af 5 rétt');
  });

  it('part 1 offers no hint and shows no point', () => {
    render(<Level1 onComplete={() => {}} onBack={() => {}} />);
    expect(screen.queryByRole('button', { name: /Vísbending/ })).toBeNull();
    expectNoPoints('1. Hugmyndin');
  });
});

describe('the hints of a step', () => {
  it('open one at a time, stay open, and are gone once the step is checked', () => {
    const puzzle = openLevel2();
    const hints = () => document.querySelectorAll('[data-hints] li').length;
    expect(hints()).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Vísbending' }));
    expect(hints()).toBe(1);
    const all = 1 + openHints();
    expect(hints()).toBe(all);
    // Every hint is open: no button offers another.
    expect(screen.queryByRole('button', { name: 'Vísbending' })).toBeNull();
    playDirection(puzzle);
    // The next step has its own hints, and opens with none showing.
    expect(hints()).toBe(0);
    expect(screen.getByRole('button', { name: 'Vísbending' })).toBeTruthy();
  });
});
