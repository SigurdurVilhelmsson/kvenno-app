import { act, fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';

import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { indicators } from '../data/indicators';
import { LEVEL1_CHALLENGES, type Level1Challenge } from '../data/level1-challenges';
import { formatMolarity, LEVEL2_PUZZLES, type Level2Puzzle } from '../data/level2-puzzles';
import { LEVEL3_EXTRAS, LEVEL3_TAUGHT, type Level3Challenge } from '../data/level3-challenges';
import { getTitrationById } from '../data/titrations';
import type { IndicatorType, MonoproticTitration } from '../types';

/**
 * Playing the three levels through their own controls, as a student does, for
 * the tests that need a screen some way in. Nothing here is a test.
 *
 * A file that uses it runs on fake timers (`vi.useFakeTimers()` before each
 * test) and calls `stubBrowser()` once: every press here is followed by
 * `settle()`, which runs the timers past the 400 ms in which a button that has
 * just come in ignores a press, and past the level's own reveals.
 */

/** What jsdom lacks and the levels use: scrolling, a canvas, a size observer. */
export function stubBrowser() {
  window.scrollBy = (() => {}) as never;
  window.scrollTo = (() => {}) as never;
  HTMLCanvasElement.prototype.getContext = (() => null) as never;
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as never;
}

export const settle = () => act(() => vi.advanceTimersByTime(450));

export const button = (name: string) => screen.queryByRole('button', { name });

/** Presses the button with exactly this name, and waits out the guard. */
export function press(name: string) {
  fireEvent.click(screen.getByRole('button', { name }));
  settle();
}

/** Whichever of Næsta and "Sjá niðurstöður" the row shows. */
export function onward() {
  fireEvent.click(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
  settle();
}

/** The verdict panel on screen: `Rétt!` or `Rangt`, and the reason under it. */
export const panelText = () => document.querySelector('.feedback-panel')?.textContent ?? '';

/** How many verdict panels are on screen. */
export const panels = () => document.querySelectorAll('.feedback-panel').length;

/** Whether the panel on screen says the answer was right; null with no panel. */
export function verdict(): boolean | null {
  const word = panelText().match(/Rétt!|Rangt/);
  return word ? word[0] === 'Rétt!' : null;
}

/** Where the bar says the student is: `3/7`, or nothing where it counts nothing. */
export const position = () => document.querySelector('[aria-label*=" af "]')?.textContent ?? '';

/** The line that asks for an entry again. The verdict panel is an alert too. */
export const entryAlert = () =>
  screen
    .queryAllByRole('alert')
    .filter((el) => !el.closest('.feedback-panel'))
    .map((el) => el.textContent)
    .join(' ');

/** Opens every hint the item has, as a student who wanted all the help would. */
export function openHints(): number {
  let opened = 0;
  for (let hint = button('Vísbending'); hint; hint = button('Vísbending')) {
    fireEvent.click(hint);
    opened += 1;
    if (opened > 10) throw new Error('the hint button never runs out');
  }
  return opened;
}

/** A hint's own words, without the heading its box carries. */
export const hintWords = (text: string | null) => (text ?? '').replace(/^Vísbending:? ?/, '');

/** The hints on screen, in order. */
export const hintsShown = () =>
  [...document.querySelectorAll('[data-hints]')].flatMap((box) =>
    box.tagName === 'UL'
      ? [...box.children].map((li) => hintWords(li.textContent))
      : [hintWords(box.textContent)]
  );

/** How an item is played: right at once, right on the second try, or wrong twice. */
export type Play = 'right' | 'second' | 'twice';

// ---------------------------------------------------------------- part 1

type Callback = (correct: number, total: number) => void;

/** Part 1 past its teaching page. */
export function openLevel1(onComplete: Callback = () => {}, onBack: () => void = () => {}) {
  const view = render(<Level1 onComplete={onComplete} onBack={onBack} />);
  press('Byrja');
  return view;
}

/** The answer options on screen, in the order they are drawn. */
export const options = () => screen.queryAllByRole('radio') as HTMLButtonElement[];

/** The option of this question that carries this label. */
export const optionOf = (label: string) =>
  screen.getByText(label).closest('[role="radio"]') as HTMLButtonElement;

/** Picks a right or a wrong option of the question on screen. */
export function pick1(challenge: Level1Challenge, right: boolean) {
  const option = challenge.options!.find((o) => o.isCorrect === right)!;
  fireEvent.click(optionOf(option.labelIs));
  return option;
}

/** One part 1 question, up to its last verdict. */
export function answer1(challenge: Level1Challenge, how: Play = 'right') {
  if (how !== 'right') {
    pick1(challenge, false);
    press('Athuga');
    press('Reyna aftur');
  }
  pick1(challenge, how !== 'twice');
  press('Athuga');
}

/** Part 1 from its first question to its result, each question played as `how` says. */
export function playLevel1(how: (index: number, challenge: Level1Challenge) => Play) {
  LEVEL1_CHALLENGES.forEach((challenge, i) => {
    answer1(challenge, how(i, challenge));
    onward();
  });
}

// ---------------------------------------------------------------- part 2

/** The sample is the stored titration, so a test knows its concentration. */
export const stockMolarity = (base: MonoproticTitration) => base.analyte.molarity;

/**
 * Part 2 at its first sample. A bench button ignores a press in its first
 * 400 ms on screen, so the level is let stand that long, as it is by anyone
 * reading the task.
 */
export function openLevel2(onComplete: Callback = () => {}, onBack: () => void = () => {}) {
  const view = render(
    <Level2 onComplete={onComplete} onBack={onBack} drawMolarity={stockMolarity} />
  );
  settle();
  return view;
}

export const titrationOf = (puzzle: Level2Puzzle) =>
  getTitrationById(puzzle.titrationId) as MonoproticTitration;

export const indicatorName = (id: IndicatorType) => indicators.find((i) => i.id === id)!.name;

/** The card of a litvísir in the list. */
export const indicatorCard = (id: IndicatorType) =>
  screen.getByRole('button', { name: new RegExp(`^${indicatorName(id)}`) });

/** Picks a litvísir and puts it in the flask. */
export function chooseIndicator(id: IndicatorType) {
  fireEvent.click(indicatorCard(id));
  press('Setja litvísinn í flöskuna');
}

/** Pours `ml` (a multiple of 0,05) with the +5, +1 and +0,05 buttons. */
export function pour(ml: number) {
  let rest = Math.round(ml * 100);
  const add = (name: string, n: number) => {
    const control = screen.getByRole('button', { name });
    for (let i = 0; i < n; i++) fireEvent.click(control);
  };
  add('Bæta við 5 mL títrants', Math.floor(rest / 500));
  rest %= 500;
  add('Bæta við 1 mL títrants', Math.floor(rest / 100));
  rest %= 100;
  add('Bæta við 0,05 mL títrants', Math.round(rest / 5));
}

export const recordEndpoint = () => press('Skrá endapunkt');

export const concentrationField = () => screen.getByLabelText(/^Styrkur/) as HTMLInputElement;

export const typeConcentration = (text: string) =>
  fireEvent.change(concentrationField(), { target: { value: text } });

/** Types a concentration and checks the titration. */
export function answer(text: string) {
  typeConcentration(text);
  press('Athuga');
}

/** The nearest burette reading to a volume: the burette is read to 0,05 mL. */
export const reading = (ml: number) => Math.round(ml * 20) / 20;

/** The concentration a student would write from an endpoint. */
export function concentrationFrom(t: MonoproticTitration, endpointMl: number): string {
  return formatMolarity((t.titrant.molarity * endpointMl) / t.analyte.volume);
}

/** A litvísir the puzzle does not accept. */
export const wrongIndicator = (puzzle: Level2Puzzle): IndicatorType =>
  indicators.find((i) => !puzzle.acceptableIndicators.includes(i.id))!.id;

/**
 * One titration from the flask on: pours to the equivalence volume plus
 * `offset`, records it and types the concentration that endpoint gives.
 */
export function titrate(puzzle: Level2Puzzle, offset = 0) {
  const t = titrationOf(puzzle);
  const endpoint = reading(t.equivalenceVolume + offset);
  pour(endpoint);
  recordEndpoint();
  answer(concentrationFrom(t, endpoint));
}

/** A puzzle played right from its start: a litvísir it accepts, then the titration. */
export function playPuzzle(puzzle: Level2Puzzle, offset = 0) {
  chooseIndicator(puzzle.acceptableIndicators[0]);
  titrate(puzzle, offset);
}

/** A puzzle played wrong twice: right at the bench, a wrong number typed both times. */
export function failPuzzle(puzzle: Level2Puzzle) {
  const t = titrationOf(puzzle);
  chooseIndicator(puzzle.acceptableIndicators[0]);
  pour(reading(t.equivalenceVolume));
  recordEndpoint();
  answer('9,99');
  press('Reyna aftur');
  answer('8,88');
}

export { LEVEL2_PUZZLES };

// ---------------------------------------------------------------- part 3

/** A number no problem has as an answer or as a known mistake. */
export const WRONG = '999';

export function openLevel3(onComplete: Callback = () => {}, onBack: () => void = () => {}) {
  return render(<Level3 onComplete={onComplete} onBack={onBack} />);
}

export const answerField = () => screen.getByLabelText(/^Svar/) as HTMLInputElement;

export const type3 = (text: string) => fireEvent.change(answerField(), { target: { value: text } });

/** A problem's answer as a student types it. */
export const typed = (challenge: Level3Challenge) =>
  String(challenge.correctAnswer).replace('.', ',');

/** One part 3 problem, up to its last verdict. */
export function answer3(challenge: Level3Challenge, how: Play = 'right') {
  if (how !== 'right') {
    type3(WRONG);
    press('Athuga');
    press('Reyna aftur');
  }
  type3(how === 'twice' ? WRONG : typed(challenge));
  press('Athuga');
}

/**
 * Part 3 from its first counted problem to its result, each problem played as `how` says.
 * The two Ítarefni problems come after that result (`openExtras3`).
 */
export function playLevel3(how: (index: number, challenge: Level3Challenge) => Play) {
  LEVEL3_TAUGHT.forEach((challenge, i) => {
    answer3(challenge, how(i, challenge));
    onward();
  });
}

/** From part 3's result into its Ítarefni problems. */
export const openExtras3 = () => press('Opna ítarefni');

/**
 * Every part 3 problem in the order the level shows it: the counted ones, then, from the
 * result, the Ítarefni ones. `visit` is handed each problem while it is on screen and must
 * leave its last verdict up; the walk then goes on, and ends on the result.
 */
export function walkLevel3(
  visit: (challenge: Level3Challenge, index: number, list: Level3Challenge[]) => void
) {
  for (const list of [LEVEL3_TAUGHT, LEVEL3_EXTRAS]) {
    if (list === LEVEL3_EXTRAS) openExtras3();
    list.forEach((challenge, i) => {
      visit(challenge, i, list);
      onward();
    });
  }
}

/** Plays part 3 right up to `target`, which is then on screen and unanswered. */
export function reachLevel3(target: Level3Challenge) {
  const lists = target.extra ? [LEVEL3_TAUGHT, LEVEL3_EXTRAS] : [LEVEL3_TAUGHT];
  for (const list of lists) {
    if (list === LEVEL3_EXTRAS) openExtras3();
    for (const challenge of list) {
      if (challenge === target) return;
      answer3(challenge);
      onward();
    }
  }
}
