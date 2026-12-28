import { fireEvent, render, within } from '@testing-library/react';
import { vi } from 'vitest';

import { KerspennaScreen, answerOf } from '../components/KerspennaScreen';
import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { problems as balancing, STEPS } from '../data/half-reactions';
import { KER_ITEMS, type KerItem } from '../data/kerspenna';
import { problems as numbers } from '../data/oxidation-numbers';
import { questionTypes, reactions } from '../data/redox-reactions';
import { answerTo } from '../utils/slips';

/**
 * Plays a section from its first screen to its result, the way a student does, through the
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
  /** What was on screen after each check, per item: one entry a try. */
  verdicts: string[][];
  /** The right answers the section reported to `onComplete`. */
  correct: number;
  /** The number of items it reported them out of. */
  total: number;
  /** How often the section reported: once, when its result opened. */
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
  verdicts: string[][]
) {
  const result = container.textContent ?? '';
  const [correct, total] = onComplete.mock.calls[0] ?? [];
  const run: Playthrough = {
    prompts,
    verdicts,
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
  /** Whether item `index` has a second try. Every item has, when left out. */
  secondTry?: (index: number) => boolean;
}

/** Runs every item: `answer(index, right)` enters a right or a wrong answer. */
function playItems(
  section: Section,
  count: number,
  picks: Picks,
  answer: (index: number, right: boolean) => void,
  { before, secondTry = () => true }: Options = {}
): Playthrough {
  const { container, ui } = section;
  const prompts: string[] = [];
  const verdicts: string[][] = [];
  for (let index = 0; index < count; index++) {
    prompts.push(container.textContent ?? '');
    before?.(section, index);
    verdicts.push(
      tries(pickAt(picks, index), secondTry(index)).map((right, attempt) => {
        if (attempt > 0) fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
        answer(index, right);
        check(ui);
        return container.textContent ?? '';
      })
    );
    advance(ui);
  }
  return finish(section, prompts, verdicts);
}

function start(
  build: (onComplete: () => void, onBack: () => void) => React.ReactElement,
  pages: string[],
  /** Run before each page's button is pressed, by a test that moves the clock itself. */
  beforePage?: () => void
) {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container, unmount } = render(build(onComplete, onBack));
  const ui = within(container);
  for (const label of pages) {
    beforePage?.();
    fireEvent.click(ui.getByRole('button', { name: label }));
  }
  return { container, ui, onComplete, onBack, unmount };
}

/**
 * The item's hint button, where it is still there: `Vísbending`, or the words of a hint
 * that keeps the answer from counting (`HintButton costs`).
 */
export const hintButton = ({ ui, container }: Section): HTMLElement | null =>
  container.querySelector<HTMLElement>('button[data-hint-costs]') ??
  ui.queryByRole('button', { name: 'Vísbending' });

/** Opens the item's hint, where the hint button is still there. */
export const openHint = (section: Section) => {
  const hint = hintButton(section);
  if (hint) fireEvent.click(hint);
};

/** Opens every hint the item has: the free one, then the one behind it. */
export const openEveryHint = (section: Section) => {
  while (hintButton(section)) openHint(section);
};

// --- part 1: ten oxidation numbers, typed ---

export const startLevel1 = (): Section =>
  start(
    (onComplete, onBack) => <Level1 onComplete={onComplete} onBack={onBack} />,
    ['Áfram', 'Byrja']
  );

export const typeNumber = (ui: Ui, value: number | string) =>
  fireEvent.change(ui.getByRole('spinbutton', { name: 'Oxunartala' }), {
    target: { value: String(value) },
  });

/** A wrong oxidation number: one above the right one. */
export const wrongNumber = (index: number) => numbers[index].correctAnswer + 1;

export function playLevel1(picks: Picks, options?: Options): Playthrough {
  const section = startLevel1();
  return playItems(
    section,
    numbers.length,
    picks,
    (index, right) =>
      typeNumber(section.ui, right ? numbers[index].correctAnswer : wrongNumber(index)),
    options
  );
}

// --- part 2: four two-option questions about each of eight reactions ---

export const LEVEL2_TOTAL = reactions.length * questionTypes.length;

export const startLevel2 = (): Section =>
  start((onComplete, onBack) => <Level2 onComplete={onComplete} onBack={onBack} />, ['Byrja']);

/** The right answer to part 2's item `index`. */
export const level2Answer = (index: number) =>
  answerTo(
    reactions[Math.floor(index / questionTypes.length)],
    questionTypes[index % questionTypes.length].type
  );

/** Picks the right option of part 2's item `index`, or the other one. */
export function pickLevel2(container: HTMLElement, index: number, right: boolean) {
  const answer = level2Answer(index);
  fireEvent.click(radios(container).find((option) => (option.textContent === answer) === right)!);
}

export function playLevel2(picks: Picks, options?: Options): Playthrough {
  const section = startLevel2();
  return playItems(
    section,
    LEVEL2_TOTAL,
    picks,
    (index, right) => pickLevel2(section.container, index, right),
    { ...options, secondTry: () => false }
  );
}

// --- part 3: four steps for each of six equations ---

export const LEVEL3_TOTAL = balancing.length * STEPS.length;

export const startLevel3 = (): Section =>
  start((onComplete, onBack) => <Level3 onComplete={onComplete} onBack={onBack} />, ['Byrja']);

/** `Cu²⁺` → `Cu`, `O₂` → `O`: the answer form the identify step has always accepted. */
export const elementSymbol = (species: string) => species.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻₀₁₂₃₄₅₆₇₈₉]/g, '');

const setField = (field: HTMLElement, value: string | number) =>
  fireEvent.change(field, { target: { value: String(value) } });

/**
 * Answers part 3's item `index`, right or wrong. A wrong identify swaps the two species; a
 * wrong count is one too many. `identify` writes a species the way the student would.
 */
export function answerLevel3(ui: Ui, index: number, right: boolean, identify = elementSymbol) {
  const problem = balancing[Math.floor(index / STEPS.length)];
  const step = STEPS[index % STEPS.length];
  const { oxidationHalf: ox, reductionHalf: red } = problem;
  if (step === 'identify') {
    setField(ui.getByLabelText('Hvað oxast?'), identify(right ? ox.species : red.species));
    setField(ui.getByLabelText('Hvað afoxast?'), identify(right ? red.species : ox.species));
  } else if (step === 'balance') {
    const [first, second] = ui.getAllByRole('spinbutton');
    setField(first, problem.multiplierOx + (right ? 0 : 1));
    setField(second, problem.multiplierRed);
  } else {
    const electrons = (step === 'write-ox' ? ox : red).electrons;
    setField(ui.getByRole('spinbutton'), electrons + (right ? 0 : 1));
  }
}

export function playLevel3(
  picks: Picks,
  options?: Options & { identify?: (species: string) => string }
): Playthrough {
  const section = startLevel3();
  return playItems(
    section,
    LEVEL3_TOTAL,
    picks,
    (index, right) => answerLevel3(section.ui, index, right, options?.identify),
    options
  );
}

// --- Kerspenna: ten items, numbers and choices ---

export const startKerspenna = (beforePage?: () => void): Section =>
  start(
    (onComplete, onBack) => <KerspennaScreen onComplete={onComplete} onBack={onBack} />,
    ['Áfram', 'Áfram', 'Byrja'],
    beforePage
  );

/** A number the way a student types it: a decimal comma, two decimals for volts, one for kJ. */
export const typed = (n: number, digits: number) => n.toFixed(digits).replace('.', ',');

/** Já or Nei: two options, so no second try. */
export const hasSecondTry = (item: KerItem) => item.kind !== 'stefna';

/** A wrong answer to a Kerspenna item: the reversed sign, or the first other option. */
export function answerKerspenna(
  { container, ui }: { container: HTMLElement; ui: Ui },
  item: KerItem,
  right: boolean
) {
  const key = answerOf(item);
  if (typeof key === 'number') {
    const digits = item.kind === 'ecell' ? 2 : 1;
    setField(ui.getByLabelText(/^Svar í/), typed(right ? key : -key, digits));
    return;
  }
  fireEvent.click(radios(container).find((option) => (option.textContent === key) === right)!);
}

export function playKerspenna(picks: Picks, options?: Options): Playthrough {
  const section = startKerspenna();
  return playItems(
    section,
    KER_ITEMS.length,
    picks,
    (index, right) => answerKerspenna(section, KER_ITEMS[index], right),
    { ...options, secondTry: (index) => hasSecondTry(KER_ITEMS[index]) }
  );
}
