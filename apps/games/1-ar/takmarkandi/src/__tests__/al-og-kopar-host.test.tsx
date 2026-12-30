// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import App from '../App';
import { AL_OG_KOPAR_TITLE } from '../components/AlOgKopar';
import { ITEM_COUNT } from '../data/alOgKopar';

/**
 * Ál og kopar in the game: a card on the menu and a section of its own.
 *
 * A section screen opens with its own bar and carries no game header
 * (`docs/game-ux-standard.md`): the bar's `Til baka` is the one way back, to this
 * game's menu, and the header's link out to the year's games belongs to the menu.
 * The bench is beside the three levels: finishing it marks none of them done,
 * and the menu shows its best run on its own card.
 */

const KEY = 'takmarkandi-levels-progress';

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
  container.querySelector('[data-level-card="alOgKopar"]') as HTMLElement;

function open() {
  const view = render(<App />);
  fireEvent.click(card(view.container));
  return view;
}

describe('Ál og kopar on the menu of Takmarkandi hvarfefni', () => {
  it('is the last card, marked as an experiment and named for the class lab', () => {
    const { container } = render(<App />);
    const cards = [...container.querySelectorAll('[data-level-card]')];
    expect(cards).toHaveLength(6);
    expect(cards[cards.length - 1]).toBe(card(container));
    expect(card(container).textContent).toContain('Tilraun');
    expect(card(container).textContent).toContain(AL_OG_KOPAR_TITLE);
    expect(card(container).textContent).toContain('Verkleg æfing: Takmarkandi þáttur');
  });

  it('shows no result before a run and the best run after one', () => {
    const first = render(<App />);
    expect(card(first.container).textContent).not.toMatch(/af \d+ rétt/);
    cleanup();

    localStorage.setItem(KEY, JSON.stringify({ alOgKoparCorrect: 7, alOgKoparTotal: ITEM_COUNT }));
    const second = render(<App />);
    expect(card(second.container).textContent).toContain(`7 af ${ITEM_COUNT} rétt`);
  });

  it('is not one of the three levels', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        level1Completed: true,
        level2Completed: false,
        alOgKoparCorrect: ITEM_COUNT,
        alOgKoparTotal: ITEM_COUNT,
      })
    );
    const { container } = render(<App />);
    // A finished bench marks no level done: parts 2 and 3 carry no result.
    for (const level of [2, 3]) {
      const levelCard = container.querySelector(`[data-level-card="${level}"]`)!;
      expect(levelCard.textContent).not.toMatch(/rétt|Lokið/);
    }
    expect(card(container).textContent).toContain(`${ITEM_COUNT} af ${ITEM_COUNT} rétt`);
  });

  it('opens under its own bar, with no game header and no link out', () => {
    open();
    expect(screen.getByRole('heading', { level: 1, name: AL_OG_KOPAR_TITLE })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Til baka/ })).toBeTruthy();
    expect(screen.queryByRole('banner')).toBeNull();
    expect(screen.queryAllByRole('link', { name: /Fleiri viðfangsefni/ })).toHaveLength(0);
    expect(screen.getAllByRole('radio')).toHaveLength(6);
  });

  // The card is the last on the menu. Opened from there the bench would keep the
  // menu's scroll and begin with its title bar above the screen; jsdom is not a
  // phone, so this is the laptop.
  it('starts at the top of the page at any width', () => {
    const { container } = render(<App />);
    expect(scrollTo).not.toHaveBeenCalled();
    fireEvent.click(card(container));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
  });

  it('goes back to the menu with nothing saved and the next card in focus', () => {
    const { container } = open();
    fireEvent.click(screen.getByRole('button', { name: /Til baka/ }));
    expect(card(container)).not.toBeNull();
    expect(document.activeElement).toBe(container.querySelector('[data-level-card="blodrur"]'));
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    expect(saved.alOgKoparTotal).toBeUndefined();
    expect(saved.level1Completed ?? false).toBe(false);
  });
});
