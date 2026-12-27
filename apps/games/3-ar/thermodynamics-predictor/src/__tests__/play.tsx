import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, vi, type MockInstance } from 'vitest';

import App from '../App';
import { PROBLEMS } from '../data';
import { LEVEL } from '../levels';
import type { Difficulty, Problem, Spontaneity } from '../types';
import { formatRounded } from '../utils/format';
import { calculateDeltaG, getSpontaneity } from '../utils/thermo-calculations';

/**
 * How the tests play the game: by the labels and roles a student meets
 * (`docs/game-ux-standard.md`), scoped to one render's container. The repo runs vitest with
 * retries and no automatic cleanup, so a document-wide query can find what a failed attempt
 * left behind. Nothing here is a test.
 */

/** Every problem, with where it sits: the pool it is drawn from and its index there. */
export const ALL_PROBLEMS: { problem: Problem; difficulty: Difficulty; index: number }[] = (
  ['beginner', 'intermediate', 'advanced'] as const
).flatMap((difficulty) =>
  PROBLEMS[difficulty].map((problem, index) => ({ problem, difficulty, index }))
);

/** The problem with this id, and where it sits. */
export function problemById(id: number) {
  const found = ALL_PROBLEMS.find((p) => p.problem.id === id);
  if (!found) throw new Error(`No problem with id ${id}`);
  return found;
}

/** What jsdom lacks and the screens use: scrolling and a canvas. */
export function stubBrowser() {
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  Element.prototype.scrollIntoView = () => {};
  // The graph and the particle panels cope with a missing context.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
}

/**
 * A button that has just come in drops a press for 400 ms, so the second tap of a double tap
 * cannot skip a verdict or spend a try (`useArmedAfter`, `useArmedSince`). These tests press
 * at once, which no student does, so every read of the clock here is half a second after the
 * last and no guard drops a press. Call once at the top of a test file.
 */
export function clockPastGuards(): { now: () => MockInstance<() => number> } {
  let spy: MockInstance<() => number> | undefined;
  beforeEach(() => {
    let now = 0;
    spy = vi.spyOn(performance, 'now').mockImplementation(() => (now += 500));
  });
  afterEach(() => {
    spy?.mockRestore();
  });
  return { now: () => spy! };
}

/** The name of the menu card or button that opens a level, or Keppnishamur on it. */
export const startName = (difficulty: Difficulty, mode: 'learning' | 'challenge') =>
  mode === 'challenge'
    ? `Byrja keppni: Stig ${LEVEL[difficulty].number}`
    : new RegExp(`Stig ${LEVEL[difficulty].number}: ${LEVEL[difficulty].name}`);

/**
 * Render the game and open a level, or Keppnishamur, on problem `id`. A level shuffles its
 * problems forward and Keppnishamur draws one, both with `Math.random`, so pinning it to the
 * problem's slot puts that problem first. It stays pinned for the rest of the test.
 */
export function openProblem(id: number, mode: 'learning' | 'challenge' = 'learning') {
  const { difficulty, index } = problemById(id);
  vi.spyOn(Math, 'random').mockReturnValue((index + 0.5) / PROBLEMS[difficulty].length);
  const view = render(<App />);
  press(view.container, startName(difficulty, mode));
  return view;
}

export const button = (container: HTMLElement, name: string | RegExp) =>
  within(container).getByRole('button', { name });

export const press = (container: HTMLElement, name: string | RegExp) =>
  fireEvent.click(button(container, name));

export const has = (container: HTMLElement, name: string | RegExp) =>
  within(container).queryByRole('button', { name }) !== null;

/** `Næsta`, or `Sjá niðurstöður` on the last problem of a level. */
export const next = (container: HTMLElement) => press(container, /^(Næsta|Sjá niðurstöður)$/);

/** The ΔG° field. Its name carries the temperature the question is asked at. */
export const field = (container: HTMLElement) =>
  within(container).getByLabelText(/^ΔG° við \d+ K í kJ\/mól$/) as HTMLInputElement;

const RADIO: Record<Spontaneity, string> = {
  spontaneous: 'Sjálfgengt',
  equilibrium: 'Jafnvægi',
  'non-spontaneous': 'Ekki sjálfgengt',
};

export const radio = (container: HTMLElement, verdict: Spontaneity) =>
  within(container).getByRole('radio', { name: RADIO[verdict] }) as HTMLButtonElement;

export const type = (container: HTMLElement, value: string) =>
  fireEvent.change(field(container), { target: { value } });

export const pick = (container: HTMLElement, verdict: Spontaneity) =>
  fireEvent.click(radio(container, verdict));

export const check = (container: HTMLElement) => press(container, 'Athuga');

/** Type a ΔG°, pick a verdict and check. A part that is locked on a second try is left. */
export function answer(container: HTMLElement, value: string, verdict: Spontaneity) {
  if (!field(container).disabled) type(container, value);
  if (!radio(container, verdict).disabled) pick(container, verdict);
  check(container);
}

/** The level's temperature slider; Keppnishamur has none. */
export const slider = (container: HTMLElement) =>
  within(container).queryByRole('slider', {
    name: 'Hitastig í kelvinum',
  }) as HTMLInputElement | null;

export const setTemperature = (container: HTMLElement, kelvin: number) =>
  fireEvent.change(slider(container)!, { target: { value: String(kelvin) } });

/** The problem on screen, by the heading the prompt carries. */
export function problemOnScreen(container: HTMLElement): Problem {
  const name = container.querySelector('#problem-display h2')?.textContent;
  const found = ALL_PROBLEMS.find(({ problem }) => problem.name === name);
  if (!found) throw new Error(`No problem named "${name}" on screen`);
  return found.problem;
}

/** The temperature the question on screen is asked at, read off the field's name. */
export const askedAt = (container: HTMLElement) =>
  Number(
    field(container)
      .getAttribute('aria-label')!
      .match(/við (\d+) K/)![1]
  );

/** The right answer to the problem on screen, as a student would type and pick it. */
export function rightAnswer(container: HTMLElement): { value: string; verdict: Spontaneity } {
  const problem = problemOnScreen(container);
  const deltaG = calculateDeltaG(problem.deltaH, problem.deltaS, askedAt(container));
  return { value: formatRounded(deltaG, 1), verdict: getSpontaneity(deltaG, problem.deltaH) };
}

/** A verdict that is wrong for the problem on screen. */
export function wrongVerdict(container: HTMLElement): Spontaneity {
  return rightAnswer(container).verdict === 'equilibrium' ? 'spontaneous' : 'equilibrium';
}

/** Answer the problem on screen right. */
export function answerRight(container: HTMLElement) {
  const right = rightAnswer(container);
  answer(container, right.value, right.verdict);
}

/** Answer the problem on screen wrong in both parts: no ΔG° here is near 99999. */
export function answerWrong(container: HTMLElement) {
  answer(container, '99999', wrongVerdict(container));
}

/** Both tries of a level's problem wrong, so its answer and worked solution are out. */
export function failTwice(container: HTMLElement) {
  answerWrong(container);
  press(container, 'Reyna aftur');
  answerWrong(container);
}

/** The verdict panel's text: `Rétt!` or `Rangt`, and the reason under it. Null with no panel. */
export const panel = (container: HTMLElement) =>
  container.querySelector('.feedback-panel')?.textContent ?? null;

/** The reason the panel gives under `Rangt`; empty with no panel or a right answer. */
export const reason = (container: HTMLElement) =>
  container.querySelector('.feedback-panel')?.textContent?.match(/Af hverju\?(.*)$/s)?.[1] ?? '';

/** Whether the panel on screen says the answer was right; null with no panel. */
export function isRight(container: HTMLElement): boolean | null {
  const word = panel(container)?.match(/Rétt!|Rangt/);
  return word ? word[0] === 'Rétt!' : null;
}

/** Everything in the group focus moves to after Athuga: the panel and what stands under it. */
export const verdictGroup = (container: HTMLElement) =>
  within(container).queryByRole('group', { name: 'Niðurstaða' });

/** The line that asks for an entry again. The verdict panel is an alert too. */
export const entryAlert = (container: HTMLElement) =>
  within(container)
    .queryAllByRole('alert')
    .filter((el) => !el.closest('.feedback-panel'))
    .map((el) => el.textContent)
    .join(' ');

/** Where the bar says the student is, `3 af 10`; null where it counts nothing. */
export const position = (container: HTMLElement) =>
  [...container.querySelectorAll('[aria-label*=" af "]')]
    .map((el) => el.getAttribute('aria-label')!)
    .find((name) => /^\d+ af \d+$/.test(name)) ?? null;

/** The result screen's count, `N af M rétt`. */
export const resultCount = (container: HTMLElement) =>
  container.querySelector('[data-result]')?.textContent ?? null;
