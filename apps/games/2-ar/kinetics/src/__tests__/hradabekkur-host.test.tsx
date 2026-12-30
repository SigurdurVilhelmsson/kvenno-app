// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import App from '../App';
import { HRADABEKKUR_TITLE } from '../components/Hradabekkur';
import { BENCH_ITEMS } from '../data/hradabekkur';

/**
 * Hraðatilraunin in the game: a card on the menu and a section of its own.
 *
 * A section screen opens with its own bar and carries no game header
 * (`docs/game-ux-standard.md`): the bar's `Til baka` is the one way back, to this
 * game's menu, and the header's link out to the year's games belongs to the menu.
 * The bench is beside the levels: it is never marked done and unlocks nothing, so
 * the menu shows only its best run.
 */

const KEY = 'kinetics-progress';

let scrollTo: MockInstance;
beforeEach(() => {
  scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

const card = (container: HTMLElement) =>
  container.querySelector('[data-level-card="hradabekkur"]') as HTMLElement;

function open() {
  const view = render(<App />);
  fireEvent.click(card(view.container));
  return view;
}

describe('Hraðatilraunin on the menu of Hvarfhraði', () => {
  it('is the last card before the Ítarefni, marked as an experiment and named for the class lab', () => {
    const { container } = render(<App />);
    const cards = [...container.querySelectorAll('[data-level-card]')].filter(
      (c) => c.querySelector('[data-extra-mark]') === null
    );
    expect(cards[cards.length - 1]).toBe(card(container));
    expect(card(container).textContent).toContain('Tilraun');
    expect(card(container).textContent).toContain(HRADABEKKUR_TITLE);
    expect(card(container).textContent).toContain('Tilraun 2: Hraði efnahvarfa');
  });

  it('shows no result before a run and the best run after one', () => {
    const first = render(<App />);
    expect(card(first.container).textContent).not.toMatch(/af \d+ rétt/);
    cleanup();

    localStorage.setItem(
      KEY,
      JSON.stringify({ hradabekkurCorrect: 5, hradabekkurTotal: BENCH_ITEMS.length })
    );
    const second = render(<App />);
    expect(card(second.container).textContent).toContain(`5 af ${BENCH_ITEMS.length} rétt`);
  });

  it('opens under its own bar, with no game header and no link out', () => {
    open();
    expect(screen.getByRole('heading', { level: 1, name: HRADABEKKUR_TITLE })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Til baka/ })).toBeTruthy();
    expect(screen.queryByRole('banner')).toBeNull();
    expect(screen.queryAllByRole('link', { name: /Fleiri viðfangsefni/ })).toHaveLength(0);
  });

  // The card is the last on a menu taller than a laptop screen. Opened from there
  // with the menu's scroll kept, the bench would begin with its title bar above the
  // screen. Every screen of this game opens at the top of the page at every width;
  // jsdom is not a phone, so this is the laptop.
  it('starts at the top of the page at any width', () => {
    const { container } = render(<App />);
    expect(scrollTo).not.toHaveBeenCalled();
    fireEvent.click(card(container));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
  });

  it('goes back to the top of the menu, with nothing marked done', () => {
    const { container } = open();
    scrollTo.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Til baka/ }));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(card(container)).not.toBeNull();
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    expect(saved.hradabekkurTotal).toBeUndefined();
    expect(saved.level1Completed ?? false).toBe(false);
  });
});
