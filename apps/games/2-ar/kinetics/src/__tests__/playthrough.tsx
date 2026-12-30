import { fireEvent, render, within } from '@testing-library/react';
import { vi } from 'vitest';

import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { challenges as level1Challenges } from '../data/level1-questions';
import {
  challenges as level2Challenges,
  rateConstantOf,
  rateConstantUnitOf,
} from '../data/level2-questions';
import { challenges as level3Challenges } from '../data/level3-questions';

/**
 * jsdom has no ResizeObserver, and Level 1's collision demo sizes itself with one. A no-op is
 * enough: the drawings then keep their default size, which is all these tests read.
 */
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

/**
 * Plays a level from its first screen to its result, the way a student does — through the
 * real buttons — and records everything the student could read on the way: the visible text
 * of every screen (SVG labels included) and every accessible name.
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

/** One pick for every challenge, or a pick per challenge by its index. */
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
  /** Everything read on every screen, joined. */
  text: string;
  /** What was on screen after each check, per challenge: one entry a try. */
  verdicts: string[][];
  /** The right answers the level reported to `onComplete`. */
  correct: number;
  /** The number of challenges it reported them out of. */
  total: number;
  /** How often the level reported: once, when its result opened. */
  reports: number;
  /** The result screen, as read. */
  result: string;
}

/** Visible text plus accessible names, so an English aria-label is caught as well. */
export function readable(container: HTMLElement): string {
  const labels = Array.from(container.querySelectorAll('[aria-label]')).map(
    (el) => el.getAttribute('aria-label') ?? ''
  );
  return [container.textContent ?? '', ...labels].join('\n');
}

/** The option buttons of a multiple-choice item, in the order the student sees them. */
export function optionButtons(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('[role="radio"]'));
}

/** An option's own text. */
export function optionTextOf(button: HTMLElement): string {
  return button.textContent!.trim();
}

/**
 * Matched exactly rather than by substring, because several options are substrings of their
 * siblings: part 3 offers both `NO₂` and `NO₂F`.
 */
export function clickOption(container: HTMLElement, text: string) {
  const button = optionButtons(container).find((b) => optionTextOf(b) === text);
  if (!button) throw new Error(`option not on screen: ${text}`);
  fireEvent.click(button);
}

/** `Næsta`, or `Sjá niðurstöður` on the last item. */
export function advance(ui: ReturnType<typeof within>) {
  const next = ui.queryByRole('button', { name: 'Næsta' });
  fireEvent.click(next ?? ui.getByRole('button', { name: 'Sjá niðurstöður' }));
}

interface ChoiceChallenge {
  options?: { text: string; correct: boolean }[];
}

/** Plays a multiple-choice level whose teaching page has already been left. */
function playChoices(
  container: HTMLElement,
  challenges: ChoiceChallenge[],
  picks: Picks,
  useHints: boolean,
  seen: string[]
): string[][] {
  const ui = within(container);
  return challenges.map((challenge, index) => {
    const options = challenge.options!;
    if (useHints) fireEvent.click(ui.getByRole('button', { name: 'Vísbending' }));
    seen.push(readable(container));
    const verdicts = tries(pickAt(picks, index)).map((right, attempt) => {
      if (attempt > 0) fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
      clickOption(container, options.find((o) => o.correct === right)!.text);
      fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      const read = readable(container);
      seen.push(read);
      return read;
    });
    advance(ui);
    return verdicts;
  });
}

function finished(
  container: HTMLElement,
  onComplete: ReturnType<typeof vi.fn>,
  seen: string[],
  verdicts: string[][]
): Playthrough {
  const result = readable(container);
  seen.push(result);
  const [correct, total] = onComplete.mock.calls[0] ?? [];
  return {
    text: seen.join('\n'),
    verdicts,
    correct,
    total,
    reports: onComplete.mock.calls.length,
    result,
  };
}

export function playLevel1(picks: Picks, { useHints = false } = {}): Playthrough {
  const onComplete = vi.fn();
  const { container, unmount } = render(<Level1 onComplete={onComplete} onBack={vi.fn()} />);
  const ui = within(container);
  const seen: string[] = [readable(container)];
  fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
  const verdicts = playChoices(container, level1Challenges, picks, useHints, seen);
  const run = finished(container, onComplete, seen, verdicts);
  unmount();
  return run;
}

/** The order buttons (0, 1, 2) in the row of one substance, named as the table names it. */
export function orderButton(container: HTMLElement, species: string, order: number): HTMLElement {
  const row = container.querySelector<HTMLElement>(`[data-order-row="${species}"]`);
  if (!row) throw new Error(`no order row for ${species}`);
  const button = Array.from(row.querySelectorAll('button')).find(
    (b) => b.textContent?.trim() === String(order)
  );
  if (!button) throw new Error(`no order button ${order} for ${species}`);
  return button;
}

export function playLevel2(
  picks: Picks,
  onEachResult?: (index: number, c: HTMLElement) => void
): Playthrough {
  const onComplete = vi.fn();
  const { container, unmount } = render(<Level2 onComplete={onComplete} onBack={vi.fn()} />);
  const ui = within(container);
  const seen: string[] = [readable(container)];
  fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));

  const verdicts = level2Challenges.map((challenge, index) => {
    fireEvent.click(ui.getByRole('button', { name: 'Vísbending' }));
    const hasB = challenge.data.some((d) => d.concentrationB > 0);
    const wrong = (n: number) => (n + 1) % 3;
    const read = tries(pickAt(picks, index)).map((right, attempt) => {
      if (attempt > 0) fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
      fireEvent.click(
        orderButton(
          container,
          challenge.substances[0],
          right ? challenge.correctOrderA : wrong(challenge.correctOrderA)
        )
      );
      if (hasB) {
        fireEvent.click(
          orderButton(
            container,
            challenge.substances[1]!,
            right ? challenge.correctOrderB : wrong(challenge.correctOrderB)
          )
        );
      }
      if (challenge.asksForRateConstant) {
        const k = rateConstantOf(challenge);
        fireEvent.change(ui.getByLabelText('k ='), {
          target: { value: String(right ? k : k * 2).replace('.', ',') },
        });
      }
      fireEvent.click(ui.getByRole('button', { name: rateConstantUnitOf(challenge) }));
      seen.push(readable(container));
      fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      const after = readable(container);
      seen.push(after);
      return after;
    });
    onEachResult?.(index, container);
    advance(ui);
    return read;
  });

  const run = finished(container, onComplete, seen, verdicts);
  unmount();
  return run;
}

export function playLevel3(picks: Picks): Playthrough {
  const onComplete = vi.fn();
  const { container, unmount } = render(<Level3 onComplete={onComplete} onBack={vi.fn()} />);
  const ui = within(container);
  const seen: string[] = [readable(container)];
  fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
  const verdicts = playChoices(container, level3Challenges, picks, true, seen);
  const run = finished(container, onComplete, seen, verdicts);
  unmount();
  return run;
}

/** Every string anywhere in a data structure, including hint tiers no screen shows yet. */
export function allStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(allStrings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(allStrings);
  return [];
}
