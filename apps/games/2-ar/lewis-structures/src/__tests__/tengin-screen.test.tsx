// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import { TenginScreen } from '../components/TenginScreen';
import { CC_BONDS, TENGIN_STEPS, TENGIN_SUMMARY, angstrom } from '../data/tengin';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * Kanna, played through its real buttons: three predictions on measured bonds. The student
 * commits before the measurement is shown, nothing is counted, and it ends `Lokið`
 * (docs/game-ux-standard.md).
 *
 * Every query is scoped to the container rendered here: vitest runs with retries and no RTL
 * auto-cleanup, so a document-wide query could see an earlier attempt's DOM.
 */

afterEach(cleanup);
clockPastNextGuard();

function open() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<TenginScreen onComplete={onComplete} onBack={onBack} />);
  return { container, ui: within(container), onComplete, onBack };
}

const options = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLButtonElement>('[role="radio"]'));

type Game = ReturnType<typeof open>;

/** Picks an option by its place and shows what happens. */
function predict({ ui, container }: Game, place: number) {
  fireEvent.click(options(container)[place]);
  fireEvent.click(ui.getByRole('button', { name: 'Sjá hvað gerist' }));
}

/** Predicts every step (`right`: what happens, or the option after it) and goes on. */
function playAll(game: Game, right: boolean) {
  for (const step of TENGIN_STEPS) {
    const at = step.options.findIndex((o) => o.id === step.outcome);
    predict(game, right ? at : (at + 1) % step.options.length);
    fireEvent.click(game.ui.getByRole('button', { name: 'Áfram' }));
  }
}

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

describe('a prediction', () => {
  framesAtOnce();

  it('asks before it shows: the measurement is not on screen until the prediction is in', () => {
    const game = open();
    const { container, ui } = game;
    expect(container.textContent).toContain(TENGIN_STEPS[0].setup);
    expect(container.textContent).toContain(TENGIN_STEPS[0].question);
    for (const bond of CC_BONDS) expect(container.textContent).not.toContain(angstrom(bond.length));
    expect(container.querySelector('[aria-label^="Tengilengdir"]')).toBeNull();
    const reveal = ui.getByRole('button', { name: 'Sjá hvað gerist' }) as HTMLButtonElement;
    expect(reveal.disabled).toBe(true);
    expect(ui.queryByRole('button', { name: 'Áfram' })).toBeNull();

    predict(game, 0);
    expect(container.querySelector('[aria-label^="Tengilengdir"]')).not.toBeNull();
    expect(container.textContent).toContain(TENGIN_STEPS[0].explanation);
    expect(ui.getByRole('button', { name: 'Áfram' })).toBeTruthy();
  });

  it('says whether the prediction held, in blue and never as right or wrong', () => {
    for (const held of [true, false]) {
      const game = open();
      const step = TENGIN_STEPS[0];
      const at = step.options.findIndex((o) => o.id === step.outcome);
      predict(game, held ? at : (at + 1) % step.options.length);
      const text = game.container.textContent ?? '';
      expect(text).toContain(held ? 'Spáin stóðst' : 'Spáin stóðst ekki');
      if (held) expect(text).not.toContain('Spáin stóðst ekki');
      expect(text).not.toMatch(/Rétt!|Rangt/);
      cleanup();
    }
  });

  it('shows its place among the three', () => {
    const game = open();
    TENGIN_STEPS.forEach((step, index) => {
      expect(game.container.textContent).toContain(`${index + 1}/${TENGIN_STEPS.length}`);
      expect(game.container.textContent).toContain(step.question);
      predict(game, 0);
      fireEvent.click(game.ui.getByRole('button', { name: 'Áfram' }));
    });
  });

  it('moves focus to what happened, never to Áfram', () => {
    const game = open();
    predict(game, 0);
    const group = game.container.querySelector('[data-prediction] [role="group"]');
    expect(group).not.toBeNull();
    expect(document.activeElement).toBe(group);
  });
});

describe('the carbonate ion', () => {
  it('is drawn before the prediction, without formal charges, and the measurement after', () => {
    const game = open();
    const { container } = game;
    for (let i = 0; i < 2; i++) {
      predict(game, 0);
      fireEvent.click(game.ui.getByRole('button', { name: 'Áfram' }));
    }
    const formula = container.querySelector('[aria-label^="Lewis-formúla karbónatjónarinnar"]');
    expect(formula).not.toBeNull();
    expect(container.querySelector('[data-formal-charge]')).toBeNull();
    expect(container.querySelector('[data-measured-ion]')?.getAttribute('data-measured-ion')).toBe(
      'asked'
    );
    expect(container.textContent).not.toContain('öll þrjú tengin eins');
    predict(game, 0);
    expect(container.querySelector('[data-measured-ion]')?.getAttribute('data-measured-ion')).toBe(
      'shown'
    );
    expect(container.textContent).toContain('öll þrjú tengin eins');
    expect(container.textContent).toContain(TENGIN_STEPS[2].explanation);
  });
});

describe('the bond energies', () => {
  it('ask for the double bond on a scale that marks the single one and twice it', () => {
    const game = open();
    const { container } = game;
    predict(game, 0);
    fireEvent.click(game.ui.getByRole('button', { name: 'Áfram' }));
    const energies = () =>
      Array.from(container.querySelectorAll('[data-energy]'), (bar) =>
        Number(bar.getAttribute('data-energy'))
      );
    expect(energies()).toEqual([CC_BONDS[0].energy]);
    expect(container.querySelectorAll('[data-unknown]')).toHaveLength(1);
    predict(game, 0);
    expect(energies()).toEqual(CC_BONDS.map((bond) => bond.energy));
    expect(container.querySelector('[data-unknown]')).toBeNull();
  });
});

describe('the end', () => {
  it('is Lokið whatever was predicted, with the summary, and is reported once', () => {
    for (const right of [true, false]) {
      const game = open();
      playAll(game, right);
      expect(game.container.querySelector('[data-result]')?.textContent).toBe('Lokið');
      expect(game.container.textContent).toContain(TENGIN_SUMMARY);
      expect(game.container.textContent).not.toMatch(/\d af \d rétt/);
      expect(game.onComplete).toHaveBeenCalledTimes(1);
      // A second run would be the same three screens: there is no Æfa aftur.
      expect(game.ui.queryByRole('button', { name: 'Æfa aftur' })).toBeNull();
      fireEvent.click(game.ui.getByRole('button', { name: 'Til baka í valmynd' }));
      expect(game.onBack).toHaveBeenCalledTimes(1);
      cleanup();
    }
  });

  it('is not reported before the last prediction is passed', () => {
    const game = open();
    predict(game, 0);
    fireEvent.click(game.ui.getByRole('button', { name: 'Áfram' }));
    predict(game, 0);
    fireEvent.click(game.ui.getByRole('button', { name: 'Áfram' }));
    predict(game, 0);
    expect(game.onComplete).not.toHaveBeenCalled();
  });
});
