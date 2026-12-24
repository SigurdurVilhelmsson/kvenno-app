import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, vi, type MockInstance } from 'vitest';

import App from '../App';
import { equilibria } from '../data/equilibria';
import type { Equilibrium, ShiftDirection, Stress } from '../types';
import { calculateShift, getStressDescriptionIs } from '../utils/le-chatelier';

/**
 * How the tests play the game: by the buttons a student presses.
 *
 * `Math.random` is pinned to 0, so a run meets the equilibria in the order of
 * the data (`drawRun` in `utils/run.ts` takes the first of what is left each
 * time) and Keppnishamur puts each one's first stress on it.
 *
 * `Næsta`, `Reyna aftur`, `Prófa annað álag`, the stress buttons and the
 * result screen's buttons ignore a press within 400 ms of appearing, and
 * `Athuga` one within 400 ms of `Reyna aftur` or `Næsta` (the double-tap
 * guards in `@shared/utils`). A test presses at once, which no student does,
 * so every read of the clock here is half a second after the last.
 */

export const STORAGE_KEY = 'kvenno-chemistry-equilibrium-shifter';
export const LEARNING_KEY = 'equilibrium-shifter-laerdomshamur';
export const HINT_GAVE_ANSWER = 'Síðasta vísbendingin gaf svarið, svo svarið telst ekki með.';
/**
 * The button for the fourth hint, which names the direction: it says what opens and that
 * the answer will then not count, before the student presses it (Siggi, 2026-12-24). The
 * first three say `Vísbending`. The words are the shared `HintButton`'s.
 */
export const LAST_HINT = 'Sýna svarið (svarið telst þá ekki með)';

export const LABEL: Record<ShiftDirection, RegExp> = {
  left: /Til vinstri/,
  right: /Til hægri/,
  none: /Engin hliðrun/,
};

const DIRECTIONS: ShiftDirection[] = ['left', 'none', 'right'];

export const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

/** Fake timers, a pinned draw, the clock past every guard, and a clean store. */
export function playSetup(): void {
  let clock: MockInstance<() => number> | undefined;
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    // jsdom implements neither scrollIntoView nor scrollTo, nor a canvas.
    Element.prototype.scrollIntoView = vi.fn();
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.spyOn(Math, 'random').mockReturnValue(0);
    // After vi.useFakeTimers(), which would otherwise replace the clock spied on.
    let now = 0;
    clock = vi.spyOn(performance, 'now').mockImplementation(() => (now += 500));
  });
  afterEach(() => {
    cleanup();
    clock?.mockRestore();
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });
}

export const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }));

export function openLearning(): void {
  render(<App />);
  press(/Æfingahamur/);
  advance(300);
}

/** Keppnishamur opens after five finished problems. */
export function seedProblems(problemsCompleted = 5): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      currentLevel: 0,
      problemsCompleted,
      lastPlayedDate: '2026-01-01T00:00:00.000Z',
      totalTimeSpent: 0,
      levelProgress: {},
    })
  );
}

export function openChallenge(): void {
  seedProblems();
  render(<App />);
  press(/Keppnishamur/);
  advance(300);
}

export const savedProblems = (): number =>
  JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{"problemsCompleted":0}').problemsCompleted;

/** The equilibrium on screen, read off its equation. */
export function onScreen(): Equilibrium {
  const equation = document.querySelector('[data-item-start]')?.textContent;
  return equilibria.find((eq) => eq.equation === equation)!;
}

/** Put stress `i` of the equilibrium on screen on it (Æfingahamur). */
export function chooseStress(i = 0): Stress {
  const stress = onScreen().possibleStresses[i];
  press(getStressDescriptionIs(stress));
  return stress;
}

const option = (direction: ShiftDirection) => screen.getByRole('radio', { name: LABEL[direction] });

/** Pick the right answer, or the first wrong one (the second wrong one with `other`). */
export function pick(stress: Stress, right: boolean, other = false): ShiftDirection {
  const answer = calculateShift(onScreen(), stress).direction;
  const wrong = DIRECTIONS.filter((d) => d !== answer);
  const choice = right ? answer : wrong[other ? 1 : 0];
  fireEvent.click(option(choice));
  return choice;
}

/** Pick and press Athuga. */
export function answer(stress: Stress, right: boolean): void {
  pick(stress, right);
  press('Athuga');
}

/** Keppnishamur: the stress the game put on, given the pinned draw. */
export const challengeStress = (): Stress => onScreen().possibleStresses[0];
