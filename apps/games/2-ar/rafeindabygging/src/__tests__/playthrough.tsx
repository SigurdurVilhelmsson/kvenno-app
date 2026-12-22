import { fireEvent, render, within } from '@testing-library/react';
import { vi } from 'vitest';

import { GildiScreen, answerOf, isAnswer } from '../components/GildiScreen';
import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { configPuzzles } from '../data/electron-configs';
import { GILDI_ITEMS, type GildiItem } from '../data/gildi';
import { periodicPuzzles } from '../data/periodic-configs';
import { puzzles } from '../data/quantum-numbers';
import { sidesLabel, type Sides } from '../engine/gildi';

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
 */
export type Pick = 'correct' | 'wrong' | 'second' | 'twice';

/** One pick for every item, or a pick per item by its index. */
export type Picks = Pick | ((index: number) => Pick);

const pickAt = (picks: Picks, index: number): Pick =>
  typeof picks === 'function' ? picks(index) : picks;

/** Whether the pick's first, and its second, try is right. */
const tries = (pick: Pick): boolean[] =>
  pick === 'correct'
    ? [true]
    : pick === 'wrong'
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

/** `Næsta`, or `Sjá niðurstöður` on the last item. */
export function advance(ui: Ui) {
  const next = ui.queryByRole('button', { name: 'Næsta' });
  fireEvent.click(next ?? ui.getByRole('button', { name: 'Sjá niðurstöður' }));
}

/** The tick boxes of a Stig 1 question, in the order the student sees them. */
export function tickBoxes(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('[role="checkbox"]'));
}

/** The options of a one-answer question, in the order the student sees them. */
export function radios(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('[role="radio"]'));
}

/** Read a Stig 1 option back into numbers, whichever way it prints ½ or a minus sign. */
export function readCombination(option: HTMLElement): { l: number; ml: number; ms: number } {
  const text = option.textContent!.replace(/−/g, '-');
  const m = /l = (-?\d+),\s*mₗ = (-?\d+),\s*mₛ = ([+-]?)(½|[\d.]+)/.exec(text);
  if (!m) throw new Error(`unreadable option: ${option.textContent}`);
  const magnitude = m[4] === '½' ? 0.5 : Number(m[4]);
  return { l: Number(m[1]), ml: Number(m[2]), ms: m[3] === '-' ? -magnitude : magnitude };
}

/** Whether the combination on this option is valid, looked up in the data. */
export function isValidOption(option: HTMLElement, index: number): boolean {
  const { l, ml, ms } = readCombination(option);
  const found = puzzles[index].options.find((o) => o.l === l && o.ml === ml && o.ms === ms);
  if (!found) throw new Error(`option not in question ${index + 1}: ${option.textContent}`);
  return found.isValid;
}

/**
 * Leaves exactly the options `want` picks ticked. The ticks of a first try stay for the
 * second, so this toggles only what differs.
 */
export function setTicks(container: HTMLElement, index: number, want: (valid: boolean) => boolean) {
  for (const box of tickBoxes(container)) {
    const ticked = box.getAttribute('aria-checked') === 'true';
    if (ticked !== want(isValidOption(box, index))) fireEvent.click(box);
  }
}

interface Section {
  container: HTMLElement;
  ui: Ui;
  onComplete: ReturnType<typeof vi.fn>;
  unmount: () => void;
}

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

/** Runs every item: `answer(index, right)` enters a right or a wrong answer. */
function playItems(
  section: Section,
  count: number,
  picks: Picks,
  answer: (index: number, right: boolean) => void
): Playthrough {
  const { container, ui } = section;
  const prompts: string[] = [];
  const verdicts: string[][] = [];
  for (let index = 0; index < count; index++) {
    prompts.push(container.textContent ?? '');
    verdicts.push(
      tries(pickAt(picks, index)).map((right, attempt) => {
        if (attempt > 0) fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
        answer(index, right);
        fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
        return container.textContent ?? '';
      })
    );
    advance(ui);
  }
  return finish(section, prompts, verdicts);
}

export function startLevel1(): Section {
  const onComplete = vi.fn();
  const { container, unmount } = render(<Level1 onComplete={onComplete} onBack={vi.fn()} />);
  const ui = within(container);
  for (const label of ['Áfram', 'Áfram', 'Byrja']) {
    fireEvent.click(ui.getByRole('button', { name: label }));
  }
  return { container, ui, onComplete, unmount };
}

/** Right: exactly the valid combinations ticked. Wrong: exactly the invalid ones. */
export function playLevel1(picks: Picks): Playthrough {
  const section = startLevel1();
  return playItems(section, puzzles.length, picks, (index, right) =>
    setTicks(section.container, index, (valid) => valid === right)
  );
}

export function startLevel2(): Section {
  const onComplete = vi.fn();
  const { container, unmount } = render(<Level2 onComplete={onComplete} onBack={vi.fn()} />);
  const ui = within(container);
  fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
  return { container, ui, onComplete, unmount };
}

/** A configuration no element of the level has: readable, with 2s overfilled. */
export const WRONG_CONFIG = '1s2 2s9';

export function playLevel2(picks: Picks): Playthrough {
  const section = startLevel2();
  return playItems(section, configPuzzles.length, picks, (index, right) =>
    fireEvent.change(section.ui.getByRole('textbox'), {
      target: { value: right ? configPuzzles[index].correctConfig : WRONG_CONFIG },
    })
  );
}

export function startLevel3(): Section {
  const onComplete = vi.fn();
  const { container, unmount } = render(<Level3 onComplete={onComplete} onBack={vi.fn()} />);
  const ui = within(container);
  fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
  return { container, ui, onComplete, unmount };
}

/** The first wrong shorthand on screen for an element, in the order shown. */
export const wrongShorthand = (container: HTMLElement, index: number) =>
  radios(container).find((b) => b.textContent !== periodicPuzzles[index].fullShorthand)!;

export function playLevel3(picks: Picks): Playthrough {
  const section = startLevel3();
  return playItems(section, periodicPuzzles.length, picks, (index, right) =>
    fireEvent.click(
      right
        ? radios(section.container).find(
            (b) => b.textContent === periodicPuzzles[index].fullShorthand
          )!
        : wrongShorthand(section.container, index)
    )
  );
}

export function startGildi(): Section {
  const onComplete = vi.fn();
  const { container, unmount } = render(<GildiScreen onComplete={onComplete} onBack={vi.fn()} />);
  const ui = within(container);
  fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
  return { container, ui, onComplete, unmount };
}

/** The option for a value, by what a student reads or hears. */
export function gildiOption(ui: Ui, item: GildiItem, value: number | Sides | string): HTMLElement {
  return item.kind === 'lewis'
    ? ui.getByRole('radio', { name: `${item.symbol}, ${sidesLabel(value as Sides)}` })
    : ui.getByRole('radio', { name: String(value) });
}

/** The first wrong option an item lists. */
export const wrongGildi = (item: GildiItem) =>
  item.options.find((option) => !isAnswer(item, option.value))!;

export function playGildi(picks: Picks): Playthrough {
  const section = startGildi();
  return playItems(section, GILDI_ITEMS.length, picks, (index, right) => {
    const item = GILDI_ITEMS[index];
    fireEvent.click(gildiOption(section.ui, item, right ? answerOf(item) : wrongGildi(item).value));
  });
}
