import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

import { drawChainRun } from '../data/skeletons';
import { nameParts } from '../utils/nameTray';
import { longestChains, nameSkeleton, type Skeleton } from '../utils/skeleton';

/**
 * "Lengsta keðjan" played through its real buttons, for the tests of the screen and of
 * the menu around it. Each item has three steps, and the first two must be right before
 * the next opens, so a run can only be finished by finding every chain: these helpers
 * find them the way a student does, by pressing carbons.
 */

// The clock every double-tap guard reads, and the dice a run is drawn with.
const state = { clock: 1000, seed: 7 };
const dice = () => {
  state.seed = (state.seed * 16807) % 2147483647;
  return (state.seed - 1) / 2147483646;
};

/** Call once in a test file: a clock the test moves, and the same run every time. */
export function setUpChainPlay(): void {
  beforeEach(() => {
    state.clock = 1000;
    state.seed = 7;
    vi.spyOn(performance, 'now').mockImplementation(() => state.clock);
    vi.spyOn(Math, 'random').mockImplementation(dice);
    // jsdom has no layout and no scrolling.
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    localStorage.clear();
  });
}

/** Starts the dice again, so the next run drawn is the first one. */
export const sameRunAgain = (): void => {
  state.seed = 7;
};

/** Lets `ms` pass on the clock the guards read. */
export const wait = (ms: number): void => {
  state.clock += ms;
};

/** The drawings the next `drawChainRun` will give, without spending the dice. */
export function comingRun(): Skeleton[] {
  const before = state.seed;
  const run = drawChainRun();
  state.seed = before;
  return run;
}

/** A deliberate press: well past every guard. */
export const press = (name: string | RegExp): void => {
  wait(1000);
  fireEvent.click(screen.getByRole('button', { name }));
};
export const button = (name: string) =>
  screen.queryByRole('button', { name }) as HTMLButtonElement | null;
export const tap = (id: string) => fireEvent.click(document.querySelector(`[data-cell="${id}"]`)!);
export const chip = (row: string, name: string) =>
  fireEvent.click(within(screen.getByRole('group', { name: row })).getByRole('button', { name }));
export const verdict = () => screen.queryByRole('group', { name: 'Niðurstaða' });

export function predict(label: string): void {
  fireEvent.click(screen.getByRole('radio', { name: label }));
  press('Sjá hvað gerist');
  press('Áfram');
}

export const solved = (skeleton: Skeleton) => {
  const chain = longestChains(skeleton)[0];
  const named = nameSkeleton(skeleton, chain);
  return { chain, named, parts: nameParts(named) };
};

export function markChain(skeleton: Skeleton): void {
  for (const id of solved(skeleton).chain) tap(id);
  press('Athuga');
}

export function pickEnd(skeleton: Skeleton, which: 'right' | 'wrong' = 'right'): void {
  const { named } = solved(skeleton);
  tap(which === 'right' ? named.numbered[0] : named.numbered.at(-1)!);
  press('Athuga');
}

/** Picks the right name, or the right name with the parts in `change` swapped. */
export function pickName(
  skeleton: Skeleton,
  change: Partial<ReturnType<typeof nameParts>> = {}
): void {
  const parts = { ...solved(skeleton).parts, ...change };
  for (const [row, part] of [
    ['Tölur', parts.locants],
    ['Hliðarhópur', parts.branch],
    ['Keðja', parts.parent],
  ] as const) {
    const on = within(screen.getByRole('group', { name: row })).getByRole('button', {
      name: part,
    });
    if (on.getAttribute('aria-pressed') !== 'true') fireEvent.click(on);
  }
  press('Athuga');
}

/** Plays every item from `from` on without a slip, through to the result. */
export function finish(run: Skeleton[], from = 0): void {
  run.slice(from).forEach((skeleton, i) => {
    markChain(skeleton);
    pickEnd(skeleton);
    pickName(skeleton);
    press(from + i === run.length - 1 ? 'Sjá niðurstöður' : 'Næsta');
  });
}

/** On the first drawing, a chain that is too short: its straight row. */
export const STRAIGHT_ROW = ['0-0', '0-1', '0-2'];
