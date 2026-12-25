// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { hintCostLabel } from '@shared/components';

import { HINT_NOT_COUNTED, Level3 } from '../components/Level3';
import type { Problem } from '../types';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * What a hint costs in Stig 3 (Siggi, 2026-12-23: "After a hint that leaves
 * only arithmetic the item is not counted", for every game; a hint that states
 * the answer has counted as a revealed answer since 2026-10-23, REVIEW-QUEUE
 * C3).
 *
 * Every problem's three hints run the same way: the formula, then the numbers
 * put into it, then the answer. The first is an ordinary hint and costs
 * nothing. A right answer checked with the second or the third open is told so
 * and is not counted. Until this test the level counted the item after all
 * three, the last of which is the answer itself.
 *
 * The button says so before it opens (Siggi, 2026-12-24: "A hint warns before
 * it costs the count"): the first reads `Vísbending`, and the two that would do
 * the problem's work say what opens and that the answer will not count.
 *
 * The level is the real component, played through its buttons.
 */

// The problems are random; record each one the real generators make, so the
// test can look up the answer to the question on screen.
const generated: Problem[] = [];
vi.mock('../utils/problem-generator', async (importOriginal) => {
  const real = await importOriginal<typeof import('../utils/problem-generator')>();
  return {
    ...real,
    generateProblem: (...args: Parameters<typeof real.generateProblem>) => {
      const p = real.generateProblem(...args);
      generated.push(p);
      return p;
    },
  };
});
vi.mock('../utils/concentration-units', async (importOriginal) => {
  const real = await importOriginal<typeof import('../utils/concentration-units')>();
  return {
    ...real,
    generateUnitProblem: (...args: Parameters<typeof real.generateUnitProblem>) => {
      const p = real.generateUnitProblem(...args);
      generated.push(p);
      return p;
    },
  };
});

afterEach(cleanup);
clockPastNextGuard();

const TOTAL = 11;
/** What the hint button reads before the first, second and third hint. */
const HINT_BUTTONS = ['Vísbending', hintCostLabel('arithmetic'), hintCostLabel('answer')];
const NOT_COUNTED = /telst ekki með/;

function start() {
  generated.length = 0;
  const onComplete = vi.fn();
  const { container } = render(<Level3 onComplete={onComplete} onBack={vi.fn()} />);
  const ui = within(container);
  const press = (name: string | RegExp) => fireEvent.click(ui.getByRole('button', { name }));
  const problem = () => {
    const question = container.querySelector('[data-item-start] p.text-lg')?.textContent;
    return generated.find((p) => p.question === question)!;
  };
  const type = (value: number) =>
    fireEvent.change(ui.getByRole('textbox'), {
      target: { value: String(value).replace('.', ',') },
    });
  const hints = (n: number) => {
    for (let i = 0; i < n; i++) press(HINT_BUTTONS[i]);
  };
  /** The yellow button's whole text, or null once every hint is open. */
  const hintButton = () =>
    container.querySelector('button.bg-yellow-100')?.textContent?.replace(/\s+/g, ' ') ?? null;
  /** Answer the problem on screen right, with `n` hints opened first. */
  const right = (n = 0) => {
    hints(n);
    type(problem().answer);
    press('Athuga');
  };
  const verdict = () => container.querySelector('.feedback-panel')?.textContent ?? '';
  const next = () => press(/^(Næsta|Sjá niðurstöður)$/);
  const finish = () => {
    while (!container.querySelector('[data-result]')) {
      if (!container.querySelector('.feedback-panel')) right();
      next();
    }
    return container.querySelector('[data-result]')!.textContent;
  };
  return {
    container,
    ui,
    press,
    problem,
    type,
    hints,
    hintButton,
    right,
    verdict,
    next,
    finish,
    onComplete,
  };
}

describe('Stig 3: what a hint costs', () => {
  it('the three hints are the formula, the numbers in it, and the answer', () => {
    const { container, hints, problem } = start();
    hints(3);
    const shown = [...container.querySelectorAll('[data-item-start] ~ * p, p')]
      .map((p) => p.textContent ?? '')
      .filter((t) => /^Vísbending \d:/.test(t));
    expect(shown).toHaveLength(3);
    expect(shown[2]).toContain(problem().hints[2]);
  });

  it('the button warns before a hint that costs the count, and only then', () => {
    const { press, hintButton, container } = start();
    const costs = () =>
      container.querySelector('[data-hint-costs]')?.getAttribute('data-hint-costs') ?? null;

    // The formula costs nothing, and its button says no more than its name.
    expect(hintButton()).toBe('Vísbending');
    expect(costs()).toBeNull();

    // The next hint puts the numbers in: the button says so before it opens.
    press('Vísbending');
    expect(hintButton()).toBe('Sýna útreikninginn (svarið telst þá ekki með)');
    expect(costs()).toBe('arithmetic');

    // The last states the answer.
    press(HINT_BUTTONS[1]);
    expect(hintButton()).toBe('Sýna svarið (svarið telst þá ekki með)');
    expect(costs()).toBe('answer');

    press(HINT_BUTTONS[2]);
    expect(hintButton()).toBeNull();
  });

  it('the warning and the verdict agree: what the button said would not count is not counted', () => {
    for (const open of [2, 3] as const) {
      const { hints, hintButton, press, type, problem, verdict } = start();
      hints(open - 1);
      // The button for the hint about to open carries the warning…
      expect(hintButton()).toMatch(/\(svarið telst þá ekki með\)$/);
      press(HINT_BUTTONS[open - 1]);
      type(problem().answer);
      press('Athuga');
      // …and the verdict after it says the same of the answer.
      expect(verdict()).toContain(HINT_NOT_COUNTED[open]);
      cleanup();
    }
  });

  it('no hint: a right answer counts and is told nothing about hints', () => {
    const { right, verdict, finish, onComplete } = start();
    right();
    expect(verdict()).toContain('Rétt!');
    expect(verdict()).not.toMatch(NOT_COUNTED);
    expect(finish()).toBe(`${TOTAL} af ${TOTAL} rétt`);
    expect(onComplete).toHaveBeenCalledWith(TOTAL, TOTAL);
  });

  it('the first hint, the formula, costs nothing', () => {
    const { right, verdict, finish, onComplete } = start();
    right(1);
    expect(verdict()).toContain('Rétt!');
    expect(verdict()).not.toMatch(NOT_COUNTED);
    expect(finish()).toBe(`${TOTAL} af ${TOTAL} rétt`);
    expect(onComplete).toHaveBeenCalledWith(TOTAL, TOTAL);
  });

  it('the second hint leaves only arithmetic: the answer is right, and not counted', () => {
    const { right, verdict, finish, onComplete } = start();
    right(2);
    expect(verdict()).toContain('Rétt!');
    expect(verdict()).toContain(HINT_NOT_COUNTED[2]);
    expect(verdict()).toContain('Rétt svar:');
    expect(finish()).toBe(`${TOTAL - 1} af ${TOTAL} rétt`);
    expect(onComplete).toHaveBeenCalledWith(TOTAL - 1, TOTAL);
  });

  it('the third hint states the answer: not counted, and the verdict says which hint', () => {
    const { right, verdict, finish, onComplete } = start();
    right(3);
    expect(verdict()).toContain(HINT_NOT_COUNTED[3]);
    expect(verdict()).not.toContain(HINT_NOT_COUNTED[2]);
    expect(finish()).toBe(`${TOTAL - 1} af ${TOTAL} rétt`);
    expect(onComplete).toHaveBeenCalledWith(TOTAL - 1, TOTAL);
  });

  it('a hint opened before the second try counts the same', () => {
    const { type, press, problem, hints, verdict, finish } = start();
    type(problem().answer / 3);
    press('Athuga');
    expect(verdict()).toContain('Rangt');
    press('Reyna aftur');
    hints(2);
    type(problem().answer);
    press('Athuga');
    expect(verdict()).toContain('Rétt!');
    expect(verdict()).toContain(HINT_NOT_COUNTED[2]);
    expect(finish()).toBe(`${TOTAL - 1} af ${TOTAL} rétt`);
  });

  it('the note is about that problem only: the next one counts again', () => {
    const { right, verdict, next, finish } = start();
    right(3);
    next();
    right();
    expect(verdict()).not.toMatch(NOT_COUNTED);
    expect(finish()).toBe(`${TOTAL - 1} af ${TOTAL} rétt`);
  });

  it('a wrong answer is told nothing about hints, whatever was open', () => {
    const { type, press, problem, hints, verdict } = start();
    hints(3);
    type(problem().answer / 3);
    press('Athuga');
    expect(verdict()).toContain('Rangt');
    expect(verdict()).not.toMatch(NOT_COUNTED);
  });

  it('a new run starts its count again', () => {
    const { right, next, finish, press, container } = start();
    right(2);
    next();
    expect(finish()).toBe(`${TOTAL - 1} af ${TOTAL} rétt`);
    press('Æfa aftur');
    expect(container.querySelector('[data-result]')).toBeNull();
    expect(finish()).toBe(`${TOTAL} af ${TOTAL} rétt`);
  });

  it('both sentences say the answer is not counted, and neither names a penalty', () => {
    for (const line of Object.values(HINT_NOT_COUNTED)) {
      expect(line).toMatch(/svo svarið telst ekki með\.$/);
      expect(line).not.toMatch(/stig|kostar|refs/i);
    }
  });
});
