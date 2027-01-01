import { fireEvent, render, within } from '@testing-library/react';
import { vi } from 'vitest';

import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';

/**
 * Plays a level from its first screen to its result, the way a student does, through the
 * real buttons, and records what was on screen after every check.
 *
 * Every query is scoped to the container this helper rendered. The repo runs vitest with
 * retries and no RTL auto-cleanup, so a document-wide query could see an earlier attempt's DOM.
 */

/**
 * What the student does with one item (docs/game-ux-standard.md):
 *
 * - `correct`: right on the first try;
 * - `wrong`: wrong, then `Næsta` without using the second try;
 * - `second`: wrong, `Reyna aftur`, then right. It counts;
 * - `twice`: wrong, `Reyna aftur`, wrong again. The answer is printed.
 *
 * An item with two options has no second try, so `second` and `twice` play it as `wrong`.
 */
export type Pick = 'correct' | 'wrong' | 'second' | 'twice';

/** One pick for every item, or a pick per item by its index. */
export type Picks = Pick | ((index: number) => Pick);

const pickAt = (picks: Picks, index: number): Pick =>
  typeof picks === 'function' ? picks(index) : picks;

/** Whether the pick's first, and its second, try is right. */
const tries = (pick: Pick, secondTry: boolean): boolean[] =>
  pick === 'correct'
    ? [true]
    : pick === 'wrong' || !secondTry
      ? [false]
      : pick === 'second'
        ? [false, true]
        : [false, false];

export interface Playthrough {
  /** What was on screen before each item's first try. */
  prompts: string[];
  /** The verdict panel after each check, per item: one entry a try. */
  verdicts: string[][];
  /** The whole screen after each check, per item: one entry a try. */
  screens: string[][];
  /** The right answers the level reported to `onComplete`. */
  correct: number;
  /** The number of items it reported them out of. */
  total: number;
  /** How often the level reported: once, when its result opened. */
  reports: number;
  /** The result screen, as read. */
  result: string;
}

type Ui = ReturnType<typeof within>;

export interface Section {
  container: HTMLElement;
  ui: Ui;
  onComplete: ReturnType<typeof vi.fn>;
  onBack: ReturnType<typeof vi.fn>;
  unmount: () => void;
}

const LEVELS = { 1: Level1, 2: Level2, 3: Level3 } as const;

/** Renders a level on its first screen: its teaching page or worked example. */
export function mount(level: 1 | 2 | 3): Section {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const Level = LEVELS[level];
  const { container, unmount } = render(<Level onComplete={onComplete} onBack={onBack} />);
  return { container, ui: within(container), onComplete, onBack, unmount };
}

/**
 * Leaves the page a level opens on (teach before test, docs/REVIEW-QUEUE.md C6): `Byrja` under
 * part 1's teaching page and part 3's worked example, `Sleppa dæminu` past part 2's
 * walkthrough, which ends in `Byrja` only at its last step.
 */
export function start({ ui }: Section): void {
  const button =
    ui.queryByRole('button', { name: 'Sleppa dæminu' }) ??
    ui.queryByRole('button', { name: 'Byrja' });
  if (!button) throw new Error('This level opened on no page to move past.');
  fireEvent.click(button);
}

/** A level, past its opening page. */
export function open(level: 1 | 2 | 3): Section {
  const section = mount(level);
  start(section);
  return section;
}

/** `Næsta`, or `Sjá niðurstöður` on the last item. */
export function advance(ui: Ui) {
  const next = ui.queryByRole('button', { name: 'Næsta' });
  fireEvent.click(next ?? ui.getByRole('button', { name: 'Sjá niðurstöður' }));
}

export const check = (ui: Ui) => fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));

/** The options of a one-answer question, in the order the student sees them. */
export function radios(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('[role="radio"]'));
}

/** The verdict panel's text: `Rétt!` or `Rangt`, and the reason under it. */
export const verdictText = (container: HTMLElement) =>
  container.querySelector('.feedback-panel')?.textContent ?? '';

function finish(
  { container, onComplete, unmount }: Section,
  prompts: string[],
  verdicts: string[][],
  screens: string[][]
): Playthrough {
  const result = container.textContent ?? '';
  const [correct, total] = onComplete.mock.calls[0] ?? [];
  const run = {
    prompts,
    verdicts,
    screens,
    correct,
    total,
    reports: onComplete.mock.calls.length,
    result,
  };
  unmount();
  return run;
}

interface Options {
  /** Runs before each item's first try, e.g. to open its hint. */
  before?: (section: Section, index: number) => void;
}

/** Runs every item: `answer(index, right)` enters a right or a wrong answer. */
function playItems(
  section: Section,
  count: number,
  picks: Picks,
  answer: (index: number, right: boolean) => void,
  secondTry: (index: number) => boolean,
  { before }: Options = {}
): Playthrough {
  const { container, ui } = section;
  const prompts: string[] = [];
  const verdicts: string[][] = [];
  const screens: string[][] = [];
  for (let index = 0; index < count; index++) {
    prompts.push(container.textContent ?? '');
    before?.(section, index);
    const panels: string[] = [];
    const pages: string[] = [];
    tries(pickAt(picks, index), secondTry(index)).forEach((right, attempt) => {
      if (attempt > 0) fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
      answer(index, right);
      check(ui);
      panels.push(verdictText(container));
      pages.push(container.textContent ?? '');
    });
    verdicts.push(panels);
    screens.push(pages);
    advance(ui);
  }
  return finish(section, prompts, verdicts, screens);
}

// ---------------------------------------------------------------------------
// part 1
// ---------------------------------------------------------------------------

/**
 * Part 1's answers, written out so the tests do not grade themselves: seven typed counts and
 * the one choice, the octet question.
 */
export const LEVEL1_ANSWERS: (number | string)[] = [4, 7, 8, 8, 16, 8, '8 rafeindir', 1];

/** The count field of a typed question: the one number field on the screen. */
export const field = (container: HTMLElement) =>
  within(container).queryByRole<HTMLInputElement>('spinbutton');

/** Types a count into the field without checking it. */
export function typeCount(container: HTMLElement, value: string) {
  fireEvent.change(field(container)!, { target: { value } });
}

/** Opens the first `tiers` hint tiers of the question on screen. */
export function openTiers({ ui }: Section, tiers: number) {
  for (let tier = 1; tier <= tiers; tier++) {
    fireEvent.click(ui.getByRole('button', { name: new RegExp(`Vísbending ${tier}/4`) }));
  }
}

/** Enters part 1's answer to question `index`: the right one, or one that is wrong. */
export function answerLevel1(container: HTMLElement, index: number, right: boolean) {
  const answer = LEVEL1_ANSWERS[index];
  if (typeof answer === 'number') {
    typeCount(container, String(right ? answer : answer + 1));
    return;
  }
  const option = radios(container).find((radio) => (radio.textContent === answer) === right);
  fireEvent.click(option!);
}

export function playLevel1(picks: Picks = 'correct', options: Options = {}): Playthrough {
  const section = open(1);
  return playItems(
    section,
    LEVEL1_ANSWERS.length,
    picks,
    (index, right) => answerLevel1(section.container, index, right),
    () => true,
    options
  );
}

// ---------------------------------------------------------------------------
// part 2
// ---------------------------------------------------------------------------

/** Each molecule's drawing: clicks per bond (1 single, 2 double), then pairs. */
export const DRAWINGS: { bonds: number[]; central: number; outer: Record<string, number> }[] = [
  { bonds: [1, 1], central: 2, outer: {} }, // H₂O
  { bonds: [1, 1, 1], central: 1, outer: {} }, // NH₃
  { bonds: [2, 2], central: 0, outer: { 'O nr. 1': 2, 'O nr. 2': 2 } }, // CO₂
  { bonds: [1, 1, 1, 1], central: 0, outer: {} }, // CH₄
  { bonds: [2], central: 1, outer: { O: 2 } }, // NO
  { bonds: [1], central: 3, outer: {} }, // HCl
  { bonds: [1, 1, 1, 1], central: 0, outer: {} }, // NH₄⁺
  // NO₃⁻ and CO₃²⁻, each with its double bond at another O than the data writes it.
  { bonds: [1, 2, 1], central: 0, outer: { 'O nr. 1': 3, 'O nr. 2': 2, 'O nr. 3': 3 } },
  { bonds: [1, 1, 2], central: 0, outer: { 'O nr. 1': 3, 'O nr. 2': 3, 'O nr. 3': 2 } },
  { bonds: [1, 1, 1], central: 0, outer: { 'F nr. 1': 3, 'F nr. 2': 3, 'F nr. 3': 3 } }, // BF₃
  {
    bonds: [1, 1, 1, 1, 1],
    central: 0,
    outer: { 'Cl nr. 1': 3, 'Cl nr. 2': 3, 'Cl nr. 3': 3, 'Cl nr. 4': 3, 'Cl nr. 5': 3 },
  }, // PCl₅
  {
    bonds: [1, 1, 1, 1, 1, 1],
    central: 0,
    outer: { 'F nr. 1': 3, 'F nr. 2': 3, 'F nr. 3': 3, 'F nr. 4': 3, 'F nr. 5': 3, 'F nr. 6': 3 },
  }, // SF₆
];

/** Draws molecule `index` right on the board, from an empty board. */
export function draw(ui: Ui, index: number) {
  const drawing = DRAWINGS[index];
  drawing.bonds.forEach((clicks, i) => {
    const bond = ui.getByRole('button', { name: new RegExp(`^Tengi ${i + 1} af`) });
    for (let c = 0; c < clicks; c++) fireEvent.click(bond);
  });
  const centralPlus = ui.getByRole('button', { name: /^Bæta ótengdu pari við .* \(miðatóm\)$/ });
  for (let c = 0; c < drawing.central; c++) fireEvent.click(centralPlus);
  for (const [atom, pairs] of Object.entries(drawing.outer)) {
    const plus = ui.getByRole('button', { name: `Bæta ótengdu pari við ${atom} (ytri)` });
    for (let c = 0; c < pairs; c++) fireEvent.click(plus);
  }
}

/** `Sýna lausn`, whatever stands under its name (part 2 says there what it costs). */
export const solutionButton = (ui: Ui) => ui.queryByRole('button', { name: /^Sýna lausn/ });

/** Two wrong checks of a one-bond drawing, then `Sýna lausn`, then the board cleared. */
export function openSolution(ui: Ui) {
  fireEvent.click(ui.getAllByRole('button', { name: /^Tengi 1 af/ })[0]);
  check(ui);
  check(ui);
  fireEvent.click(solutionButton(ui)!);
  fireEvent.click(ui.getByRole('button', { name: 'Hreinsa' }));
}

/**
 * Part 2, every molecule drawn right. `solutionOn` names the molecules whose solution is
 * opened first; `before` runs on each board before anything is drawn.
 */
export function playLevel2(
  solutionOn: (index: number) => boolean = () => false,
  { before }: Options = {}
): Playthrough {
  const section = open(2);
  const { container, ui } = section;
  const prompts: string[] = [];
  const verdicts: string[][] = [];
  const screens: string[][] = [];
  DRAWINGS.forEach((_, index) => {
    prompts.push(container.textContent ?? '');
    before?.(section, index);
    if (solutionOn(index)) openSolution(ui);
    draw(ui, index);
    check(ui);
    verdicts.push([verdictText(container)]);
    screens.push([container.textContent ?? '']);
    advance(ui);
  });
  return finish(section, prompts, verdicts, screens);
}

// ---------------------------------------------------------------------------
// part 3
// ---------------------------------------------------------------------------

/** Part 3's correct options, in question order, written out as the student reads them. */
export const LEVEL3_ANSWERS = [
  'Gildisrafeindir − (ótengdar + ½ × tengdar)',
  '0',
  '+1',
  'C≡O með þrítengi',
  'Formlegu hleðslurnar eru sem næst núlli',
  // The three on vokmyndir, which are Ítarefni.
  '2 vokmyndir',
  '3 vokmyndir',
  'Sameindin er vokblendingur beggja vokmyndanna',
];

/** The first five are counted; the rest come after the result, marked and not counted. */
export const LEVEL3_COUNTED = 5;

/** The questions with two options: a wrong pick is told the answer at once. */
export const LEVEL3_ONE_TRY = [3];

/** Picks part 3's answer to question `index`: the right option, or the first wrong one. */
export function answerLevel3(container: HTMLElement, index: number, right: boolean) {
  const option = radios(container).find(
    (radio) => (radio.textContent === LEVEL3_ANSWERS[index]) === right
  );
  fireEvent.click(option!);
}

export function playLevel3(picks: Picks = 'correct', options: Options = {}): Playthrough {
  const section = open(3);
  return playItems(
    section,
    LEVEL3_COUNTED,
    picks,
    (index, right) => answerLevel3(section.container, index, right),
    (index) => !LEVEL3_ONE_TRY.includes(index),
    options
  );
}

/** Answers the counted questions right and stops on the result. */
export function finishCounted({ container, ui }: Section) {
  for (let index = 0; index < LEVEL3_COUNTED; index++) {
    answerLevel3(container, index, true);
    check(ui);
    advance(ui);
  }
}

/** From the result, past the page the Ítarefni open on, to the first question on vokmyndir. */
export function openVok({ ui }: Section) {
  fireEvent.click(ui.getByRole('button', { name: 'Opna ítarefni' }));
  fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
}

/** The three questions on vokmyndir, back to the result. `index` counts from the first of them. */
export function playVok(picks: Picks = 'correct', options: Options = {}): Playthrough {
  const section = open(3);
  finishCounted(section);
  openVok(section);
  return playItems(
    section,
    LEVEL3_ANSWERS.length - LEVEL3_COUNTED,
    picks,
    (index, right) => answerLevel3(section.container, LEVEL3_COUNTED + index, right),
    () => true,
    options
  );
}
