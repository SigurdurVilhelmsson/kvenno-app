// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App, { PROGRESS_KEY, type Progress } from '../App';
import { HLEDSLA_ITEMS } from '../data/hledsla';
import {
  FOUND,
  KANNA_SUMMARY,
  LARGER,
  QUANTITIES,
  SEARCH,
  SEARCH_PAGE,
  SMALLER,
  symbolAt,
} from '../data/kanna';
import { COVALENT } from '../data/radii';
import { clockPastNextGuard } from './next-guard-clock';
import { player } from './play';

clockPastNextGuard();
beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

const saved = () => JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? 'null') as Progress | null;
const open = () => {
  const { container } = render(<App />);
  const card = (id: string) =>
    fireEvent.click(container.querySelector(`[data-level-card="${id}"]`)!);
  return { container, card, ...player(container) };
};

describe('the number the search is for', () => {
  /** Whether a number rises in every step where the atoms shrink, and falls where they grow. */
  const fits = (of: (z: number) => number) =>
    SEARCH.slice(1).every((z, i) => {
      const before = SEARCH[i];
      const shrinks = COVALENT[symbolAt(z)] < COVALENT[symbolAt(before)];
      return shrinks ? of(z) > of(before) : of(z) < of(before);
    });

  it('is the only one of the four that follows the size', () => {
    expect(QUANTITIES.filter((q) => fits(q.of)).map((q) => q.id)).toEqual([FOUND]);
  });
});

describe('Kanna', () => {
  it('predicts twice, then opens the way on only when the number is found', () => {
    const game = open();
    game.card('kanna');
    for (const card of [SMALLER, LARGER]) {
      const wrong = card.options.find((o) => o.id !== card.outcome)!;
      fireEvent.click(game.ui.getByRole('radio', { name: wrong.label }));
      game.press('Sjá hvað gerist');
      expect(game.container.textContent).toContain(card.explanation);
      game.press('Áfram');
    }
    for (const quantity of QUANTITIES) {
      expect(game.has('Áfram')).toBe(false);
      expect(game.container.textContent).not.toContain(SEARCH_PAGE.found);
      const button = game.ui
        .getAllByRole('button')
        .find((b) => b.textContent?.replace(/\s/g, '') === quantity.text.replace(/\s/g, ''))!;
      fireEvent.click(button);
      expect(game.container.querySelector('[data-finding]')!.textContent).toBe(quantity.finding);
    }
    expect(game.container.textContent).toContain(SEARCH_PAGE.found);
    game.press('Áfram');
    expect(game.container.textContent).toContain(KANNA_SUMMARY);
    expect(saved()?.kanna).toBe(true);
  });

  it('does not say on the menu what the student is to find', () => {
    const { container } = open();
    const card = container.querySelector('[data-level-card="kanna"]')!.textContent!;
    expect(card).not.toContain('kjarnhleðsl');
    expect(card).not.toContain('kjarnarafeind');
  });
});

describe('the menu', () => {
  it('shows a run and keeps the best one', () => {
    const game = open();
    const play = (right: number) => {
      game.card('hledsla');
      game.press('Byrja');
      HLEDSLA_ITEMS.forEach((item, i) => {
        game.enter(item, i < right);
        game.press('Athuga');
        game.next();
      });
      game.press('Til baka í valmynd');
    };
    const total = HLEDSLA_ITEMS.length;
    const card = () => game.container.querySelector('[data-level-card="hledsla"]')!.textContent;
    play(total - 1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    play(1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    expect(saved()?.results.hledsla).toEqual({ correct: total - 1, total });
  });

  it('opens each section under the name on its card', () => {
    const game = open();
    const cards = [...game.container.querySelectorAll('[data-level-card]')].map((c) => ({
      id: c.getAttribute('data-level-card')!,
      text: c.textContent!,
    }));
    expect(cards.length).toBeGreaterThan(4);
    for (const { id, text } of cards) {
      game.card(id);
      const name = within(game.container).getByRole('heading', { level: 1 }).textContent!;
      expect(text, id).toContain(name);
      game.press(/Til baka/);
    }
  });

  it('numbers the parts that build on each other, and says Stig nowhere', () => {
    const { container } = open();
    expect(container.textContent).not.toMatch(/\bstig(i|s|um|a)?\b/i);
  });
});
