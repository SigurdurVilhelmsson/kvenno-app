// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { printDecimal } from '@shared/utils';

import { Level1 } from '../components/Level1';
import { CHALLENGES } from '../data/challenges';
import {
  advance,
  answerLevel1,
  begin,
  clockPastNextGuard,
  level1Options,
  retry,
  type Ui,
} from './level-play';

/**
 * Stig 1's tool on the drawn equation, `Snúa við` and `Margfalda með`, prints the ΔH of the
 * equation as the student has turned and multiplied it. On items 2 and 3 one press printed
 * the answer's number before the try. Siggi ruled on 2026-12-24 that the tool opens after the
 * verdict there. It waits for the last verdict, since a first wrong one leaves a second try.
 *
 * Queries are scoped to the rendered container (vitest `retry: 2`, no RTL auto-cleanup).
 */

clockPastNextGuard();
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** The ΔH the tool prints after one press: turned round, or multiplied by 2 or by 3. */
const onePress = (deltaH: number) => [-deltaH, 2 * deltaH, 3 * deltaH];
const signed = (value: number) => `${value > 0 ? '+' : ''}${printDecimal(value)} kJ`;

function start(index: number) {
  const { container } = render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
  const ui = within(container);
  begin(ui);
  for (let i = 0; i < index; i++) {
    answerLevel1(ui, level1Options(i).right);
    advance(ui);
  }
  return { container, ui };
}
const turn = (ui: Ui) => ui.queryByRole('button', { name: 'Snúa við' });
const times = (ui: Ui, n: number) => ui.queryByRole('button', { name: `Margfalda með ${n}` });
const indexOf = (id: number) => CHALLENGES.findIndex((c) => c.id === id);

describe('which items have the tool, and when', () => {
  it('is on items 2 to 4 only', () => {
    expect(CHALLENGES.filter((c) => c.tool).map((c) => c.id)).toEqual([2, 3, 4]);
  });

  it('is live before the try only where no single press prints the answer', () => {
    for (const challenge of CHALLENGES.filter((c) => c.tool)) {
      const right = challenge.options.find((o) => o.correct)!.text;
      const reached = onePress(challenge.equation.deltaH).map(signed).includes(right);
      expect(challenge.tool, `item ${challenge.id}: ${right}`).toBe(
        reached ? 'afterVerdict' : 'live'
      );
    }
  });
});

describe.each([2, 3])('item %i: the tool opens with the last verdict', (id) => {
  const index = indexOf(id);

  it('is closed while the question is open, after a wrong first try and on the second try', () => {
    const { ui } = start(index);
    expect(turn(ui)).toBeNull();
    expect(times(ui, 2)).toBeNull();
    answerLevel1(ui, level1Options(index).wrong);
    expect(turn(ui)).toBeNull();
    retry(ui);
    expect(turn(ui)).toBeNull();
    expect(times(ui, 3)).toBeNull();
  });

  it('opens with a right answer, and the equation follows it', () => {
    const { ui, container } = start(index);
    answerLevel1(ui, level1Options(index).right);
    expect(turn(ui)).not.toBeNull();
    const before = container.textContent!;
    fireEvent.click(id === 2 ? turn(ui)! : times(ui, 3)!);
    expect(container.textContent).not.toBe(before);
    expect(container.textContent).toContain(
      `ΔH = ${signed(onePress(CHALLENGES[index].equation.deltaH)[id === 2 ? 0 : 2])}/mól`
    );
  });

  it('opens with the answer after a second wrong try', () => {
    const { ui } = start(index);
    const [first, second] = level1Options(index).wrongs;
    answerLevel1(ui, first);
    retry(ui);
    answerLevel1(ui, second);
    expect(turn(ui)).not.toBeNull();
    expect(times(ui, 2)).not.toBeNull();
  });

  it('starts the next item with its own equation, unturned', () => {
    const { ui } = start(index);
    answerLevel1(ui, level1Options(index).right);
    fireEvent.click(turn(ui)!);
    advance(ui);
    const next = CHALLENGES[index + 1];
    const pressed = ui
      .queryAllByRole('button', { pressed: true })
      // The panel under the item has a pick of its own, which reaction it shows.
      .filter((b) => !b.closest('[data-state-paths]'));
    // Item 4's tool is live: nothing pressed but ×1. Item 3's is closed.
    expect(pressed.map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual(
      next.tool === 'live' ? ['Margfalda með 1'] : []
    );
  });
});

describe('item 4: both rules, so the tool is live until the item is checked', () => {
  it('is open before the try and closed with the verdict', () => {
    const index = indexOf(4);
    const { ui } = start(index);
    expect(turn(ui)).not.toBeNull();
    expect(times(ui, 2)).not.toBeNull();
    answerLevel1(ui, level1Options(index).right);
    expect(turn(ui)).toBeNull();
  });
});
