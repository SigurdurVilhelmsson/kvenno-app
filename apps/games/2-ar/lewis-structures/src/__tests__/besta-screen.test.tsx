// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { BestaScreen } from '../components/BestaScreen';
import {
  BESTA_EXAMPLE,
  BESTA_ITEMS,
  GUIDELINES,
  answerOf,
  chargeList,
  comparison,
  firstMiss,
  type BestaItem,
} from '../data/besta';

/**
 * Besta formúlan, played through its real buttons: three drawn Lewis formulas of one species,
 * every atom with its octet, and the student says which is preferred. Formal charge is all that
 * tells them apart, so the charges are the answer: they are drawn only with the last verdict.
 *
 * Every query is scoped to the container rendered here: vitest runs with retries and no RTL
 * auto-cleanup, so a document-wide query could see an earlier attempt's DOM.
 */

afterEach(cleanup);
clockPastNextGuard();

type Ui = ReturnType<typeof within>;

function open() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<BestaScreen onComplete={onComplete} onBack={onBack} />);
  const ui = within(container);
  return { container, ui, onComplete, onBack };
}

/** Past the worked example, to the first question. */
function start() {
  const game = open();
  fireEvent.click(game.ui.getByRole('button', { name: 'Byrja' }));
  return game;
}

const options = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLButtonElement>('[role="radio"]'));

/** The option that shows this formula. Each option prints its formula on a line of its own. */
const optionOf = (container: HTMLElement, formula: string) =>
  options(container).find((o) =>
    Array.from(o.querySelectorAll('[aria-hidden="true"]')).some((n) => n.textContent === formula)
  )!;

const verdict = (container: HTMLElement) =>
  container.querySelector('[role="group"][aria-label="Niðurstaða"]')?.textContent ?? '';

const check = (ui: Ui) => fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
const next = (ui: Ui) =>
  fireEvent.click(ui.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));

const best = (item: BestaItem) => answerOf(item).best;
const wrongOnes = (item: BestaItem) => item.candidates.filter((c) => c !== best(item));

/** The reveal after a commit waits one frame before it moves focus: here a frame runs at once. */
function framesAtOnce() {
  let spy: MockInstance<typeof window.requestAnimationFrame> | undefined;
  beforeEach(() => {
    spy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 0;
    });
  });
  afterEach(() => spy?.mockRestore());
}

describe('the worked example', () => {
  it('comes before any question, and is not one of them', () => {
    const { container, ui } = open();
    expect(options(container)).toHaveLength(0);
    expect(ui.queryByRole('button', { name: 'Athuga' })).toBeNull();
    expect(container.textContent).toContain('koldíoxíð');
    expect(BESTA_ITEMS.map((item) => item.species)).not.toContain(BESTA_EXAMPLE.species);
  });

  it("states the book's four guidelines", () => {
    const { container } = open();
    expect(GUIDELINES.map((g) => g.number)).toEqual([1, 2, 3, 4]);
    for (const g of GUIDELINES) expect(container.textContent).toContain(g.text);
  });

  it('shows the three formulas with the charges worked out from the drawings', () => {
    const { container } = open();
    for (const c of BESTA_EXAMPLE.candidates) {
      expect(container.textContent).toContain(c.formula);
      expect(container.textContent).toContain(chargeList(c));
    }
    expect(container.textContent).toContain(comparison(BESTA_EXAMPLE));
    expect(best(BESTA_EXAMPLE).formula).toBe('O=C=O');
    expect(container.textContent).toContain('O=C=O er því æskilegust');
  });
});

describe('a question', () => {
  it('shows three formulas and no formal charge before the answer', () => {
    const { container } = start();
    const item = BESTA_ITEMS[0];
    expect(options(container)).toHaveLength(3);
    for (const c of item.candidates) {
      expect(optionOf(container, c.formula)).toBeTruthy();
      expect(container.textContent).not.toContain(chargeList(c));
    }
    expect(container.textContent).not.toContain('Æskilegast');
    // No badge is drawn in any option's picture.
    for (const o of options(container)) expect(o.querySelector('[data-formal-charge]')).toBeNull();
  });

  it('names each picture for a screen reader without its charges', () => {
    const { container } = start();
    for (const o of options(container)) {
      const label = o.querySelector('[role="img"]')?.getAttribute('aria-label') ?? '';
      expect(label).toMatch(/Stök rafeindapör/);
      expect(label).not.toMatch(/[+−]\d/);
    }
  });

  it('cannot be checked before a formula is picked', () => {
    const { ui, container } = start();
    expect((ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(options(container)[0]);
    expect((ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('does not always list the preferred formula first', () => {
    // The data lists it first; the screen shuffles. Over twelve openings it moves.
    const places = new Set<number>();
    for (let run = 0; run < 12; run++) {
      const { container } = start();
      places.add(options(container).indexOf(optionOf(container, best(BESTA_ITEMS[0]).formula)));
      cleanup();
    }
    expect(places.size).toBeGreaterThan(1);
  });
});

describe('a first wrong try', () => {
  it('is told the charges of the formula chosen and how it falls short, never which is right', () => {
    for (const wrong of wrongOnes(BESTA_ITEMS[0])) {
      const { ui, container } = start();
      const item = BESTA_ITEMS[0];
      fireEvent.click(optionOf(container, wrong.formula));
      check(ui);
      const text = verdict(container);
      expect(text).toContain('Rangt');
      expect(text).toContain(firstMiss(item, wrong));
      expect(text).toContain(chargeList(wrong));
      expect(text).not.toContain('Rétt svar');
      for (const other of item.candidates.filter((c) => c !== wrong)) {
        expect(text, `${wrong.formula} names ${other.formula}`).not.toContain(other.formula);
        // The other formulas' charges stay hidden, in the list as in the verdict.
        expect(optionOf(container, other.formula).textContent).not.toContain(chargeList(other));
        expect(optionOf(container, other.formula).querySelector('[data-formal-charge]')).toBeNull();
      }
      expect(container.textContent).not.toContain('Æskilegast');
      cleanup();
    }
  });

  it('offers Reyna aftur beside Næsta, and Reyna aftur clears the choice', () => {
    const { ui, container } = start();
    fireEvent.click(optionOf(container, wrongOnes(BESTA_ITEMS[0])[0].formula));
    check(ui);
    expect(ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    expect(ui.getByRole('button', { name: 'Næsta' })).toBeTruthy();
    expect(ui.queryByRole('button', { name: 'Athuga' })).toBeNull();
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    expect(verdict(container)).toBe('');
    expect(options(container).every((o) => o.getAttribute('aria-checked') === 'false')).toBe(true);
    expect((ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement).disabled).toBe(true);
    // The list holds still between the two tries.
    expect(options(container)).toHaveLength(3);
  });

  it('keeps the formulas in the same order for the second try', () => {
    const { ui, container } = start();
    const before = options(container).map((o) => o.textContent);
    fireEvent.click(optionOf(container, wrongOnes(BESTA_ITEMS[0])[0].formula));
    check(ui);
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    expect(options(container).map((o) => o.textContent)).toEqual(before);
  });
});

describe('the last verdict', () => {
  it('a right answer shows every charge, marks the preferred formula and says why', () => {
    const { ui, container } = start();
    const item = BESTA_ITEMS[0];
    fireEvent.click(optionOf(container, best(item).formula));
    check(ui);
    const text = verdict(container);
    expect(text).toContain('Rétt!');
    expect(text).toContain(comparison(item));
    for (const c of item.candidates) {
      expect(optionOf(container, c.formula).textContent).toContain(chargeList(c));
    }
    expect(optionOf(container, best(item).formula).textContent).toContain('Æskilegast');
    for (const c of wrongOnes(item)) {
      expect(optionOf(container, c.formula).textContent).not.toContain('Æskilegast');
    }
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('a second wrong try prints the answer and the comparison', () => {
    const { ui, container } = start();
    const item = BESTA_ITEMS[0];
    const [first, second] = wrongOnes(item);
    fireEvent.click(optionOf(container, first.formula));
    check(ui);
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    fireEvent.click(optionOf(container, second.formula));
    check(ui);
    const text = verdict(container);
    expect(text).toContain('Rangt');
    expect(text).toContain(`Rétt svar: ${best(item).formula}`);
    expect(text).toContain(comparison(item));
    expect(optionOf(container, best(item).formula).textContent).toContain('Æskilegast');
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(ui.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });

  it('draws the charges in the pictures only now', () => {
    const { ui, container } = start();
    const item = BESTA_ITEMS[0];
    fireEvent.click(optionOf(container, best(item).formula));
    check(ui);
    // Every wrong formula of the first question carries at least one charge that is not zero.
    for (const c of wrongOnes(item)) {
      expect(optionOf(container, c.formula).querySelector('[data-formal-charge]')).not.toBeNull();
    }
  });
});

describe('a run', () => {
  /** Plays every question: `plan(index)` says how. Returns what the result screen says. */
  function play(plan: (index: number) => 'right' | 'second' | 'twice' | 'wrong') {
    const game = start();
    const { ui, container } = game;
    BESTA_ITEMS.forEach((item, index) => {
      const how = plan(index);
      const [first, second] = wrongOnes(item);
      if (how !== 'right') {
        fireEvent.click(optionOf(container, first.formula));
        check(ui);
        if (how !== 'wrong') {
          fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
          fireEvent.click(optionOf(container, (how === 'second' ? best(item) : second).formula));
          check(ui);
        }
      } else {
        fireEvent.click(optionOf(container, best(item).formula));
        check(ui);
      }
      next(ui);
    });
    return { ...game, result: container.querySelector('[data-result]')?.textContent ?? '' };
  }

  it('every question can be answered right, to a full count', () => {
    const { result, onComplete } = play(() => 'right');
    expect(result).toBe(`${BESTA_ITEMS.length} af ${BESTA_ITEMS.length} rétt`);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(BESTA_ITEMS.length, BESTA_ITEMS.length);
  });

  it('a right second try counts, and a wrong one does not', () => {
    const plans = ['right', 'second', 'twice', 'wrong'] as const;
    const { result, onComplete } = play((index) => plans[index % 4]);
    expect(result).toBe(`2 af ${BESTA_ITEMS.length} rétt`);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(2, BESTA_ITEMS.length);
  });

  it('shows its place in the run, and ends on Sjá niðurstöður', () => {
    const { ui, container } = start();
    BESTA_ITEMS.forEach((item, index) => {
      expect(container.textContent).toContain(`${index + 1}/${BESTA_ITEMS.length}`);
      expect(container.textContent).toContain(item.species);
      fireEvent.click(optionOf(container, best(item).formula));
      check(ui);
      const last = index === BESTA_ITEMS.length - 1;
      expect(ui.getByRole('button', { name: last ? 'Sjá niðurstöður' : 'Næsta' })).toBeTruthy();
      next(ui);
    });
  });

  it('Æfa aftur starts again at the first question, with nothing picked', () => {
    const { ui, container, onComplete } = play(() => 'right');
    fireEvent.click(ui.getByRole('button', { name: 'Æfa aftur' }));
    expect(container.textContent).toContain(`1/${BESTA_ITEMS.length}`);
    expect(options(container)).toHaveLength(3);
    expect(options(container).every((o) => o.getAttribute('aria-checked') === 'false')).toBe(true);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('Til baka í valmynd leaves the section', () => {
    const { ui, onBack } = play(() => 'wrong');
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('focus', () => {
  framesAtOnce();

  it('moves to the verdict after Athuga, never to Næsta', () => {
    const { ui, container } = start();
    fireEvent.click(optionOf(container, best(BESTA_ITEMS[0]).formula));
    check(ui);
    const group = container.querySelector('[role="group"][aria-label="Niðurstaða"]');
    expect(document.activeElement).toBe(group);
  });

  it('returns to the formulas after Reyna aftur', () => {
    const { ui, container } = start();
    fireEvent.click(optionOf(container, wrongOnes(BESTA_ITEMS[0])[0].formula));
    check(ui);
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    expect(document.activeElement).toBe(container.querySelector('[role="radiogroup"]'));
  });
});
