// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { KANNA_STEPS, KANNA_TITLE } from '../data/kanna';
import { SKAUTUN_ITEMS, SKAUTUN_TITLE, answerOf, optionsOf } from '../data/skautun';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * The two sections beside the three levels on the menu: Kanna first, since its predictions are
 * the questions the levels answer, and the practice Skautuð eða óskautuð? last. Kanna is never
 * counted and shows `Lokið`; the practice shows its best run, `N af 8 rétt`. Neither is one of
 * the three levels the menu's count speaks of.
 *
 * Queries are scoped to the rendered container (vitest `retry: 2`, no RTL auto-cleanup).
 */

const STORAGE_KEY = 'vsepr-geometry-progress';

clockPastNextGuard();

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function startApp() {
  const { container } = render(<App />);
  return { container, ui: within(container) };
}

type Game = ReturnType<typeof startApp>;

const card = (container: HTMLElement, id: string) =>
  container.querySelector(`[data-level-card="${id}"]`) as HTMLElement;
const options = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');

function playKanna({ ui, container }: Game) {
  for (const _ of KANNA_STEPS) {
    fireEvent.click(options(container)[0]);
    fireEvent.click(ui.getByRole('button', { name: 'Sjá hvað gerist' }));
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
  }
}

/** Plays the practice, the first `right` molecules right and the rest wrong once. */
function playSkautun({ ui, container }: Game, right: number) {
  SKAUTUN_ITEMS.forEach((item, i) => {
    const ids = optionsOf(item).map((o) => o.id);
    const at = ids.indexOf(answerOf(item));
    fireEvent.click(options(container)[i < right ? at : (at + 1) % ids.length]);
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    fireEvent.click(ui.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
  });
}

describe('the menu', () => {
  it('lists Kanna first, the three levels, then the two practices', () => {
    const { container } = startApp();
    const order = Array.from(container.querySelectorAll('[data-level-card]')).map((c) =>
      c.getAttribute('data-level-card')
    );
    expect(order).toEqual(['kanna', '1', '2', '3', 'skautun', 'blad', 'bonds']);
    expect(card(container, 'kanna').textContent).toContain(KANNA_TITLE);
    expect(card(container, 'skautun').textContent).toContain(SKAUTUN_TITLE);
    expect(card(container, 'skautun').textContent).toContain('Æfing');
  });

  it('shows no result on either before it is played, and no progress line', () => {
    const { container } = startApp();
    expect(card(container, 'kanna').textContent).not.toContain('Lokið');
    expect(card(container, 'skautun').textContent).not.toMatch(/af \d rétt/);
    expect(container.textContent).not.toContain('hlutum lokið');
  });
});

describe('Kanna from the menu', () => {
  it('opens with its own bar and no game header, and comes back as Lokið', () => {
    const game = startApp();
    fireEvent.click(card(game.container, 'kanna'));
    expect(game.container.textContent).toContain(KANNA_STEPS[0].question);
    expect(game.container.querySelector('header')).toBeNull();
    playKanna(game);
    expect(game.container.querySelector('[data-result]')?.textContent).toBe('Lokið');
    fireEvent.click(game.ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(card(game.container, 'kanna').textContent).toContain('✓ Lokið');
    expect(stored().kannaCompleted).toBe(true);
    // It is not one of the three levels.
    expect(game.container.textContent).toContain('0 af 3 hlutum lokið');
    expect(card(game.container, '1').textContent).not.toContain('✓');
  });

  it('is not marked done when left part-way', () => {
    const game = startApp();
    fireEvent.click(card(game.container, 'kanna'));
    fireEvent.click(options(game.container)[0]);
    fireEvent.click(game.ui.getByRole('button', { name: 'Sjá hvað gerist' }));
    fireEvent.click(game.ui.getByRole('button', { name: /Til baka/ }));
    expect(card(game.container, 'kanna').textContent).not.toContain('Lokið');
    expect(stored().kannaCompleted).toBeFalsy();
  });
});

describe('the practice from the menu', () => {
  it('comes back with its count, by way of its result screen', () => {
    const game = startApp();
    fireEvent.click(card(game.container, 'skautun'));
    expect(game.container.querySelector('header')).toBeNull();
    fireEvent.click(game.ui.getByRole('button', { name: 'Byrja' }));
    playSkautun(game, 6);
    expect(game.container.querySelector('[data-result]')?.textContent).toBe('6 af 8 rétt');
    fireEvent.click(game.ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(card(game.container, 'skautun').textContent).toContain('✓ 6 af 8 rétt');
    expect(stored()).toMatchObject({ skautunCorrect: 6, skautunTotal: 8 });
    expect(game.container.textContent).toContain('0 af 3 hlutum lokið');
  });

  it('keeps the best run', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ skautunCorrect: 7, skautunTotal: 8 }));
    const game = startApp();
    expect(card(game.container, 'skautun').textContent).toContain('✓ 7 af 8 rétt');
    fireEvent.click(card(game.container, 'skautun'));
    fireEvent.click(game.ui.getByRole('button', { name: 'Byrja' }));
    playSkautun(game, 3);
    fireEvent.click(game.ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(card(game.container, 'skautun').textContent).toContain('✓ 7 af 8 rétt');
    expect(stored().skautunCorrect).toBe(7);
  });

  it('shows a run of none right as played, with its count', () => {
    const game = startApp();
    fireEvent.click(card(game.container, 'skautun'));
    fireEvent.click(game.ui.getByRole('button', { name: 'Byrja' }));
    playSkautun(game, 0);
    fireEvent.click(game.ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(card(game.container, 'skautun').textContent).toContain('0 af 8 rétt');
  });
});

describe('starting over', () => {
  it('is offered once either section is played, and clears both', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ kannaCompleted: true, skautunCorrect: 5, skautunTotal: 8 })
    );
    const { container, ui } = startApp();
    expect(card(container, 'kanna').textContent).toContain('✓ Lokið');
    expect(card(container, 'skautun').textContent).toContain('✓ 5 af 8 rétt');
    expect(container.textContent).toContain('0 af 3 hlutum lokið');
    // Asked for twice, as on every menu.
    fireEvent.click(ui.getByRole('button', { name: 'Endurstilla' }));
    expect(card(container, 'kanna').textContent).toContain('✓ Lokið');
    fireEvent.click(ui.getByRole('button', { name: 'Já, endurstilla' }));
    expect(card(container, 'kanna').textContent).not.toContain('Lokið');
    expect(card(container, 'skautun').textContent).not.toMatch(/af \d rétt/);
    expect(container.textContent).not.toContain('hlutum lokið');
    expect(stored().kannaCompleted).toBeFalsy();
    expect(stored().skautunTotal).toBeUndefined();
  });
});
