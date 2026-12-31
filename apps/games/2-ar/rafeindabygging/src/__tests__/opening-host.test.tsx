// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { KANNA_TITLE } from '../components/KannaScreen';
import { SVIGRUM_ITEMS, SVIGRUM_TITLE } from '../data/svigrum';

/**
 * Kanna and Svigrúmsmyndir in the game: two cards on the menu, a section each.
 *
 * Kanna comes before part 1, since it is the evidence the levels' rules rest on,
 * and Svigrúmsmyndir after part 2, which teaches the order of filling it uses.
 * Neither is a level: they are not part of `N af 3 hlutum lokið`, and a section
 * screen carries its own bar and no game header (`docs/game-ux-standard.md`).
 */

const KEY = 'rafeindabygging-progress';
const LEVELS_DONE = { level1Completed: false, level2Completed: false, level3Completed: false };

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

const cards = (container: HTMLElement) =>
  [...container.querySelectorAll('[data-level-card]')].map((card) =>
    card.getAttribute('data-level-card')
  );
const card = (container: HTMLElement, id: string) =>
  container.querySelector(`[data-level-card="${id}"]`) as HTMLElement;

describe('the menu of Rafeindabygging', () => {
  it('opens on Kanna and sets a practice after part 2 and two after part 3', () => {
    const { container } = render(<App />);
    expect(cards(container)).toEqual([
      'kanna',
      '1',
      '2',
      'svigrum',
      '3',
      'gildi',
      'edalgos',
      'blad',
      'blokkir',
    ]);
    expect(card(container, 'kanna').textContent).toContain(KANNA_TITLE);
    expect(card(container, 'svigrum').textContent).toContain('Æfing');
    expect(card(container, 'svigrum').textContent).toContain(SVIGRUM_TITLE);
  });

  it('shows no result on either card before a run', () => {
    const { container } = render(<App />);
    expect(card(container, 'kanna').textContent).not.toContain('Lokið');
    expect(card(container, 'svigrum').textContent).not.toMatch(/af \d+ rétt/);
    expect(screen.queryByText(/hlutum lokið/)).toBeNull();
  });

  it('shows Kanna as done and the best run of Svigrúmsmyndir, and counts neither as a level', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        ...LEVELS_DONE,
        kannaCompleted: true,
        svigrumCorrect: 4,
        svigrumTotal: SVIGRUM_ITEMS.length,
      })
    );
    const { container } = render(<App />);
    expect(card(container, 'kanna').textContent).toContain('Lokið');
    expect(card(container, 'svigrum').textContent).toContain(`4 af ${SVIGRUM_ITEMS.length} rétt`);
    expect(screen.getByText('0 af 3 hlutum lokið')).toBeTruthy();
  });

  it('sends a student who has not begun to Kanna, and one past part 1 to the next level', () => {
    const fresh = render(<App />);
    fireEvent.click(card(fresh.container, '1'));
    fireEvent.click(screen.getByRole('button', { name: /Til baka/ }));
    expect(document.activeElement).toBe(card(fresh.container, 'kanna'));
    cleanup();

    localStorage.setItem(KEY, JSON.stringify({ ...LEVELS_DONE, level1Completed: true }));
    const later = render(<App />);
    fireEvent.click(card(later.container, '1'));
    fireEvent.click(screen.getByRole('button', { name: /Til baka/ }));
    expect(document.activeElement).toBe(card(later.container, '2'));
  });
});

describe.each([
  ['kanna', KANNA_TITLE],
  ['svigrum', SVIGRUM_TITLE],
])('the section %s', (id, title) => {
  it('opens under its own bar, with no game header, and goes back to the menu', () => {
    const { container } = render(<App />);
    fireEvent.click(card(container, id));

    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(title);
    expect(container.querySelector('main')).not.toBeNull();
    expect(screen.queryByRole('link', { name: /Fleiri viðfangsefni/ })).toBeNull();
    expect(container.querySelector('[data-level-card]')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Til baka/ }));
    expect(cards(container)).toContain(id);
    // Leaving a section part-way records nothing.
    expect(card(container, id).textContent).not.toMatch(/Lokið|af \d+ rétt/);
  });
});
