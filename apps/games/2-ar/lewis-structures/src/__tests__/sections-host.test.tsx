// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { KANNA_TITLE } from '../components/TenginScreen';
import { BESTA_ITEMS, BESTA_TITLE, answerOf } from '../data/besta';
import { TENGIN_STEPS } from '../data/tengin';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * Kanna and Besta myndin in the game: two cards on the menu, a section each.
 *
 * Kanna stands just before part 3: its measurements are why part 3's two formulas for one ion
 * are needed. Besta myndin comes after part 3, which teaches the formal charge it uses.
 * Neither is a level: they are not part of `N af 3 hlutum lokið`, and a section screen carries
 * its own bar and no game header (`docs/game-ux-standard.md`).
 */

const KEY = 'lewis-structures-progress';

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});
clockPastNextGuard();

const cards = (container: HTMLElement) =>
  [...container.querySelectorAll('[data-level-card]')].map((card) =>
    card.getAttribute('data-level-card')
  );
const card = (container: HTMLElement, id: string) =>
  container.querySelector(`[data-level-card="${id}"]`) as HTMLElement;
const options = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

/** Every question of Besta myndin answered wrong twice, through to its result. */
function missEverything(container: HTMLElement) {
  press('Byrja');
  for (const item of BESTA_ITEMS) {
    const best = answerOf(item).best.formula;
    const wrong = () =>
      options(container).find((o) =>
        [...o.querySelectorAll('[aria-hidden="true"]')].every((n) => n.textContent !== best)
      )!;
    fireEvent.click(wrong());
    press('Athuga');
    press('Reyna aftur');
    fireEvent.click(wrong());
    press('Athuga');
    press(/^(Næsta|Sjá niðurstöður)$/);
  }
}

describe('the menu of Lewis-myndir', () => {
  it('sets Kanna just before part 3 and Besta myndin after it', () => {
    const { container } = render(<App />);
    expect(cards(container)).toEqual([
      '1',
      'tegundir',
      'grindarorka',
      '2',
      'kanna',
      '3',
      'besta',
      'blad',
    ]);
    expect(card(container, 'kanna').textContent).toContain(KANNA_TITLE);
    expect(card(container, 'besta').textContent).toContain('Æfing');
    expect(card(container, 'besta').textContent).toContain(BESTA_TITLE);
  });

  it('shows no result on either card before a run', () => {
    const { container } = render(<App />);
    expect(card(container, 'kanna').textContent).not.toContain('Lokið');
    expect(card(container, 'besta').textContent).not.toMatch(/af \d+ rétt/);
    expect(screen.queryByText(/hlutum lokið/)).toBeNull();
  });

  it('shows Kanna as done and the best run of Besta myndin, and counts neither as a level', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ kannaCompleted: true, bestaCorrect: 3, bestaTotal: BESTA_ITEMS.length })
    );
    const { container } = render(<App />);
    expect(card(container, 'kanna').textContent).toContain('Lokið');
    expect(card(container, 'besta').textContent).toContain(`3 af ${BESTA_ITEMS.length} rétt`);
    expect(screen.getByText('0 af 3 hlutum lokið')).toBeTruthy();
  });

  it('still sends the student back to the first level not done', () => {
    const { container } = render(<App />);
    fireEvent.click(card(container, 'kanna'));
    press(/Til baka/);
    expect(document.activeElement).toBe(card(container, '1'));
  });
});

describe.each([
  ['kanna', KANNA_TITLE],
  ['besta', BESTA_TITLE],
])('the section %s', (id, title) => {
  it('opens under its own bar, with no game header, and goes back to the menu', () => {
    const { container } = render(<App />);
    fireEvent.click(card(container, id));

    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(title);
    expect(container.querySelector('main')).not.toBeNull();
    expect(screen.queryByRole('link', { name: /Fleiri viðfangsefni/ })).toBeNull();
    expect(container.querySelector('[data-level-card]')).toBeNull();

    press(/Til baka/);
    expect(cards(container)).toContain(id);
    // Leaving a section part-way records nothing.
    expect(card(container, id).textContent).not.toMatch(/Lokið|af \d+ rétt/);
  });
});

describe('a finished section', () => {
  it('Kanna is Lokið on its card once its last prediction is passed', () => {
    const { container } = render(<App />);
    fireEvent.click(card(container, 'kanna'));
    for (let i = 0; i < TENGIN_STEPS.length; i++) {
      fireEvent.click(options(container)[0]);
      press('Sjá hvað gerist');
      press('Áfram');
    }
    press('Til baka í valmynd');
    expect(card(container, 'kanna').textContent).toContain('Lokið');
    expect(card(container, 'besta').textContent).not.toMatch(/af \d+ rétt/);
  });

  it('Besta myndin shows its count on the card', () => {
    const { container } = render(<App />);
    fireEvent.click(card(container, 'besta'));
    missEverything(container);
    press('Til baka í valmynd');
    expect(card(container, 'besta').textContent).toContain(`0 af ${BESTA_ITEMS.length} rétt`);
    expect(card(container, 'kanna').textContent).not.toContain('Lokið');
  });

  it('a worse run of Besta myndin does not replace a better one', () => {
    localStorage.setItem(KEY, JSON.stringify({ bestaCorrect: 3, bestaTotal: BESTA_ITEMS.length }));
    const { container } = render(<App />);
    fireEvent.click(card(container, 'besta'));
    missEverything(container);
    press('Til baka í valmynd');
    expect(card(container, 'besta').textContent).toContain(`3 af ${BESTA_ITEMS.length} rétt`);
  });
});
