import { fireEvent, within } from '@testing-library/react';
import { afterEach, beforeEach, vi, type MockInstance } from 'vitest';

/**
 * Plays the sections by their buttons, for the tests that need a whole run. The labels are
 * the fixed ones of `docs/game-ux-standard.md`: `Áfram`, `Byrja`, `Athuga`, `Reyna aftur`,
 * `Næsta`, `Sjá niðurstöður`, `Vísbending`.
 *
 * Every query is scoped to a container the test rendered: the repo runs vitest with
 * `retry: 2` and no RTL auto-cleanup, so a document-wide query could see an earlier
 * attempt's DOM.
 */

export type Ui = ReturnType<typeof within>;

/**
 * `Næsta` ignores a press within 400 ms of appearing (`useArmedAfter`), and so does the
 * `Athuga` that comes back after `Reyna aftur`. These tests press at once, which no student
 * does, so every read of the clock is half a second after the last. Call once at the top of
 * a test file.
 */
export function clockPastGuards(): void {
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

export const press = (ui: Ui, name: string | RegExp) =>
  fireEvent.click(ui.getByRole('button', { name }));
export const check = (ui: Ui) => press(ui, 'Athuga');
export const retry = (ui: Ui) => press(ui, 'Reyna aftur');
export const begin = (ui: Ui) => press(ui, 'Byrja');
export const onward = (ui: Ui) => press(ui, 'Áfram');
export const openHint = (ui: Ui) => press(ui, 'Vísbending');

/** `Næsta`, or `Sjá niðurstöður` on the last item. */
export function advance(ui: Ui) {
  const next = ui.queryByRole('button', { name: 'Næsta' });
  fireEvent.click(next ?? ui.getByRole('button', { name: 'Sjá niðurstöður' }));
}

/** The verdict panel's text: `Rétt!` or `Rangt`, and the reason under it. */
export const verdictText = (container: HTMLElement) =>
  (container.querySelector('.feedback-panel')?.textContent ?? '').replace(/\s+/g, ' ').trim();

/** The position the section bar shows, as `3/10`. */
export const position = (container: HTMLElement) =>
  [...container.querySelectorAll('[aria-label]')]
    .map((el) => el.textContent?.trim() ?? '')
    .find((text) => /^\d+\/\d+$/.test(text)) ?? '';

// --- Stig 1 and Stig 3: teaching pages, then choices ---------------------------------------

/**
 * Stig 1's three teaching pages. The third is the chain to try things on, and its button
 * comes only once both of its controls have been used. A page's button ignores a press within
 * 400 ms of the page opening, so a test that holds the clock passes `tick` to move it on.
 */
export function throughLevel1Teaching(ui: Ui, tick: () => void = () => {}) {
  tick();
  onward(ui);
  tick();
  onward(ui);
  press(ui, 'Bæta við kolefni');
  fireEvent.click(ui.getByRole('button', { name: /^Tengið milli C1 og C2/ }));
  tick();
  begin(ui);
}

/** Stig 3's two teaching pages: the four groups, then the ester. */
export function throughLevel3Teaching(ui: Ui, tick: () => void = () => {}) {
  tick();
  onward(ui);
  tick();
  begin(ui);
}

/**
 * From Stig 3's result into its Ítarefni: the button on the result, then the two pages
 * (eter, amín og amíð; cis og trans) that come before the seven uncounted questions.
 */
export function openLevel3Extras(ui: Ui, tick: () => void = () => {}) {
  tick();
  press(ui, 'Opna ítarefni');
  tick();
  onward(ui);
  tick();
  begin(ui);
}

/** The options of the question on screen, in the order shown. */
export const options = (container: HTMLElement) => [
  ...container.querySelectorAll<HTMLButtonElement>('[role="radio"]'),
];
export const optionTexts = (container: HTMLElement) =>
  options(container).map((option) => option.textContent!.trim());

/** Picks the option with this text. */
export function pick(container: HTMLElement, text: string) {
  const option = options(container).find((o) => o.textContent!.trim() === text);
  if (!option) throw new Error(`no option "${text}" among ${optionTexts(container).join(' | ')}`);
  fireEvent.click(option);
}

/** Answers this many questions with the first option shown, and moves on from each. */
export function answerThrough(ui: Ui, container: HTMLElement, count: number) {
  for (let question = 0; question < count; question++) {
    fireEvent.click(options(container)[0]);
    check(ui);
    advance(ui);
  }
}

/** The question on screen: the text of the element each new item starts at. */
export const questionText = (container: HTMLElement) =>
  (container.querySelector('[data-item-start]')?.textContent ?? '').replace(/\s+/g, ' ').trim();

// --- Stig 2: a name built from parts, or typed ---------------------------------------------

export const nameField = (container: HTMLElement) =>
  container.querySelector<HTMLInputElement>('input[type=text]');

/** Types a name. The field is there for a branched molecule, and after `Skrifa nafnið í staðinn`. */
export function typeName(container: HTMLElement, name: string) {
  const field = nameField(container);
  if (!field) throw new Error('no name field on screen');
  fireEvent.change(field, { target: { value: name } });
}

/** Moves a part from the pool to a zone of the name builder, by tapping each. */
export function place(container: HTMLElement, label: string, zoneId: string) {
  const pool = container.querySelector('[data-drop-pool]') as HTMLElement;
  fireEvent.click(within(pool).getByRole('button', { name: label }));
  fireEvent.click(container.querySelector(`[data-zone-id="${zoneId}"]`) as HTMLElement);
}

/** The name the placed parts spell. */
export const builtName = (container: HTMLElement) =>
  container.querySelector('[data-built-name]')!.lastElementChild!.textContent!.trim();

// --- Byggja sameindir ----------------------------------------------------------------------

/** The bond buttons of the chain, in order: `bond(container, 3)` is the bond C3–C4. */
export const bond = (container: HTMLElement, from: number) =>
  container.querySelectorAll<HTMLButtonElement>('[data-chain] button')[from - 1];
