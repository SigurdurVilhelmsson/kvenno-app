import { fireEvent, within } from '@testing-library/react';
import { afterEach, beforeEach, vi, type MockInstance } from 'vitest';

import { EXTRAS_OPEN } from '@shared/components';

import { CHALLENGES } from '../data/challenges';
import { PUZZLES, type Puzzle } from '../data/puzzles';
import { gameTranslations } from '../i18n';

/**
 * Plays the levels by their buttons, for the tests that need a whole run. The answers come
 * from where the level itself gets them: Stig 1's correct option and Stig 2's stored
 * solution in the data files, Stig 3's from its own last verdict. A change to the ΔH°f
 * values does not break the runs.
 *
 * Every query is scoped to a container the test rendered: the repo runs vitest with
 * `retry: 2` and no RTL auto-cleanup, so a document-wide query could see an earlier
 * attempt's DOM.
 */

export type Ui = ReturnType<typeof within>;

/**
 * Næsta ignores a press within 400 ms of appearing (`useArmedAfter`), and so does the
 * Athuga that comes back after Reyna aftur. These tests press at once, so every read of the
 * clock is half a second after the last. Call once at the top of a test file.
 */
export function clockPastNextGuard(): void {
  let spy: MockInstance<() => number> | undefined;
  beforeEach(() => {
    let now = 0;
    spy = vi.spyOn(performance, 'now').mockImplementation(() => (now += 500));
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
    Element.prototype.scrollIntoView = vi.fn();
  });
  afterEach(() => spy?.mockRestore());
}

/** The game's own Icelandic strings, as `useGameI18n` hands them to Stig 3. */
export const tIs = (key: string, fallback?: string): string => {
  const found = key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node as Record<string, unknown> | undefined)?.[part],
      gameTranslations.is
    );
  return typeof found === 'string' ? found : (fallback ?? key);
};

/** Stig 3's `t` stub: keys stay visible as text. */
export const t = (key: string, fallback?: string) => fallback ?? key;

export const check = (ui: Ui) => fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
export const retry = (ui: Ui) => fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
export const openHint = (ui: Ui) => fireEvent.click(ui.getByRole('button', { name: 'Vísbending' }));
export const begin = (ui: Ui) => fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));

/** `Næsta`, or `Sjá niðurstöður` on the last item. */
export function advance(ui: Ui) {
  const next = ui.queryByRole('button', { name: 'Næsta' });
  fireEvent.click(next ?? ui.getByRole('button', { name: 'Sjá niðurstöður' }));
}

/** The verdict panel's text: `Rétt!` or `Rangt`, and the reason under it. */
export const verdictText = (container: HTMLElement) =>
  (container.querySelector('.feedback-panel')?.textContent ?? '').replace(/\s+/g, ' ').trim();

/** The text of challenge `index`'s correct option, and of its wrong ones, in Stig 1. */
export function level1Options(index: number) {
  const { options } = CHALLENGES[index];
  return {
    right: options.find((o) => o.correct)!.text,
    wrong: options.find((o) => !o.correct)!.text,
    wrongs: options.filter((o) => !o.correct).map((o) => o.text),
  };
}

/** Pick `option` on the Stig 1 challenge on screen and check it. */
export function answerLevel1(ui: Ui, option: string, withHint = false) {
  if (withHint && ui.queryByRole('button', { name: 'Vísbending' })) openHint(ui);
  fireEvent.click(ui.getByRole('radio', { name: option }));
  check(ui);
}

/** Answer every Stig 1 challenge from `from` up to (not including) `to` right. */
export function passLevel1(ui: Ui, to: number, from = 0) {
  for (let i = from; i < to; i++) {
    answerLevel1(ui, level1Options(i).right);
    advance(ui);
  }
}

export const cards = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('[data-equation-card]'));

/** Build `puzzle`'s stored solution on the cards and check it. */
export function solvePuzzle(ui: Ui, container: HTMLElement, puzzle: Puzzle, withHint = false) {
  if (withHint) openHint(ui);
  const all = cards(container);
  for (const step of puzzle.solution) {
    const element = all[puzzle.availableEquations.findIndex((e) => e.id === step.equationId)];
    const card = within(element);
    if (step.reverse) fireEvent.click(card.getByRole('button', { name: 'Snúa við jöfnu' }));
    if (step.multiply !== 1) {
      fireEvent.click(card.getByRole('button', { name: `Margfalda með ${step.multiply}` }));
    }
    fireEvent.click(element.querySelector('[data-equation-select]') as HTMLElement);
  }
  check(ui);
}

/** One card alone is never a puzzle's target: check it, for a wrong verdict. */
export function missPuzzle(ui: Ui, container: HTMLElement) {
  fireEvent.click(container.querySelector('[data-equation-select]') as HTMLElement);
  check(ui);
}

/** Pass the puzzle on screen uncounted: a wrong check, then the grey `Sleppa`. */
export function skipPuzzle(ui: Ui, container: HTMLElement) {
  missPuzzle(ui, container);
  fireEvent.click(ui.getByRole('button', { name: 'Sleppa' }));
}

/** The puzzles Stig 2 counts, in order. Its result follows the last of them. */
export const TAUGHT = PUZZLES.filter((p) => !p.extra);
/** The Ítarefni puzzles, which Stig 2's result offers and never counts. */
export const EXTRAS = PUZZLES.filter((p) => p.extra);

/** On Stig 2's result: opens the Ítarefni puzzles at the first. */
export const openExtras = (ui: Ui) =>
  fireEvent.click(ui.getByRole('button', { name: EXTRAS_OPEN }));

/** Solves every taught puzzle of Stig 2, which leaves its result on screen. */
export function solveTaught(ui: Ui, container: HTMLElement) {
  for (const puzzle of TAUGHT) {
    solvePuzzle(ui, container, puzzle);
    advance(ui);
  }
}

/**
 * Every puzzle of Stig 2 in the order a student meets it: the taught ones, the result, then
 * the Ítarefni ones opened from it. `each` gets a puzzle when its cards are on screen and
 * must leave it solved or skipped; this presses on.
 */
export function playAll(ui: Ui, each: (puzzle: Puzzle) => void) {
  for (const puzzle of TAUGHT) {
    each(puzzle);
    if (ui.queryByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ })) advance(ui);
  }
  openExtras(ui);
  for (const puzzle of EXTRAS) {
    each(puzzle);
    if (ui.queryByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ })) advance(ui);
  }
}

/** Type `value` into the Stig 3 field and check it. */
export function answerLevel3(ui: Ui, value: string, withHint = false) {
  if (withHint && ui.queryByRole('button', { name: 'Vísbending' })) openHint(ui);
  fireEvent.change(ui.getByRole('textbox'), { target: { value } });
  check(ui);
}

/**
 * Answer the Stig 3 challenge on screen wrong twice with `value`; return the answer its
 * last verdict prints, as a student would type it.
 */
export function readLevel3Answer(ui: Ui, container: HTMLElement, value = '0'): string {
  answerLevel3(ui, value);
  retry(ui);
  check(ui);
  return /Rétt svar:\s+(\S+)/.exec(verdictText(container))![1];
}
