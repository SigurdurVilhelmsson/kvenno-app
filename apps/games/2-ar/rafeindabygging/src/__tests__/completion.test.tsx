// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { clockPastNextGuard } from './next-guard-clock';
import { radios, setTicks } from './playthrough';
import { periodicPuzzles } from '../data/periodic-configs';
import { puzzles } from '../data/quantum-numbers';
import type { Progress } from '../utils/progress';

/**
 * How a level ends. Until 2026-12-22 a "Til hamingju! Þú hefur lokið öllum
 * stigum!" screen followed whichever level completed the set, and before that
 * it followed Stig 3 whatever had been played, congratulating a student who
 * started there beside two empty results. A game now has a menu, section
 * screens and a result screen and nothing else (docs/game-ux-standard.md):
 * every level ends on the shared result, which leads back to the menu.
 *
 * Queries are scoped to this render's container: vitest runs with `retry: 2`
 * and no RTL auto-cleanup, so a failed attempt leaves its DOM behind.
 */

const KEY = 'rafeindabygging-progress';
const NONE: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

clockPastNextGuard();

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  delete (Element.prototype as Partial<Element>).scrollIntoView;
  vi.restoreAllMocks();
  localStorage.clear();
  document.body.innerHTML = '';
});

function renderApp(saved: Partial<Progress> = {}) {
  localStorage.setItem(KEY, JSON.stringify({ ...NONE, ...saved }));
  const rendered = render(<App />);
  return { ui: within(rendered.container), container: rendered.container };
}

type Ui = ReturnType<typeof within>;

const next = (ui: Ui) =>
  fireEvent.click(
    ui.queryByRole('button', { name: 'Næsta' }) ??
      ui.getByRole('button', { name: 'Sjá niðurstöður' })
  );

function playLevel3(ui: Ui, container: HTMLElement) {
  fireEvent.click(ui.getByRole('button', { name: /Stig 3: Lotukerfi og rafeindir/ }));
  fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
  for (const puzzle of periodicPuzzles) {
    fireEvent.click(radios(container).find((b) => b.textContent === puzzle.fullShorthand)!);
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    next(ui);
  }
}

function playLevel1(ui: Ui, container: HTMLElement) {
  fireEvent.click(ui.getByRole('button', { name: /Stig 1: Skammtatölur/ }));
  for (const label of ['Áfram', 'Áfram', 'Byrja']) {
    fireEvent.click(ui.getByRole('button', { name: label }));
  }
  puzzles.forEach((_, index) => {
    setTicks(container, index, (valid) => valid);
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    next(ui);
  });
}

const ALL_DONE = /Til hamingju|lokið öllum stigum/;
const MENU = /Af hverju rafeindabygging\?/;

describe('after Stig 3', () => {
  it('ends on its result, then the menu, when Stig 1 and Stig 2 have not been played', () => {
    const { ui, container } = renderApp();
    playLevel3(ui, container);
    expect(
      ui.getByRole('heading', { level: 1, name: 'Stig 3: Lotukerfi og rafeindir' })
    ).toBeTruthy();
    expect(container.textContent).toContain('8 af 8 rétt');
    expect(container.textContent).not.toMatch(MENU);

    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(container.textContent).toMatch(MENU);
    expect(container.textContent).toMatch(/✓ 8 af 8 rétt/);
    expect(container.textContent).toContain('1 af 3 stigum lokið');
  });

  it('opens no screen for having finished all three, and names Stig 3 as the menu does', () => {
    const { ui, container } = renderApp({
      level1Completed: true,
      level1Correct: 6,
      level1Total: 8,
      level2Completed: true,
      level2Correct: 7,
      level2Total: 8,
    });
    playLevel3(ui, container);
    expect(container.textContent).not.toMatch(ALL_DONE);
    expect(container.textContent).toContain('Stig 3: Lotukerfi og rafeindir');
    expect(container.textContent).not.toContain('Stig 3: Eðalgasstytting');

    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(container.textContent).not.toMatch(ALL_DONE);
    expect(container.textContent).toContain('3 af 3 stigum lokið');
  });
});

describe('after Stig 1', () => {
  it('ends on its result when it is the level that completes the set', () => {
    const { ui, container } = renderApp({
      level2Completed: true,
      level3Completed: true,
    });
    playLevel1(ui, container);
    expect(container.textContent).not.toMatch(ALL_DONE);
    expect(ui.getByRole('heading', { level: 1, name: 'Stig 1: Skammtatölur' })).toBeTruthy();
    expect(container.textContent).toContain('8 af 8 rétt');
  });

  it('runs again from its result, with the first question back', () => {
    const { ui, container } = renderApp();
    playLevel1(ui, container);
    fireEvent.click(ui.getByRole('button', { name: 'Æfa aftur' }));
    expect(container.querySelector('[aria-label="1 af 8"]')).toBeTruthy();
    expect(container.querySelector('[role="checkbox"][aria-checked="true"]')).toBeNull();
  });
});
