// @vitest-environment jsdom
import { cleanup, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SectionsProgress } from '@shared/components/Sections';

import App, { PROGRESS_KEY } from '../App';
import { GROUP_ITEMS } from '../data/hopar';
import { ALIKE, SEARCH, SUMMARY, UNLIKE } from '../data/kanna';
import { clockPastNextGuard } from './next-guard-clock';
import { ENTER, onScreen, player } from './play';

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

const saved = () =>
  JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? 'null') as SectionsProgress | null;
const open = () => {
  const { container } = render(<App />);
  const game = player(container);
  return { ...game, card: (id: string) => game.pick(`[data-level-card="${id}"]`) };
};
const TRY_ALL = 'Prófa allar 12 stöðurnar';

function openSearch() {
  const game = open();
  game.card('kanna');
  for (const card of [ALIKE, UNLIKE]) {
    game.choose(String(card.options.find(({ id }) => id !== card.outcome)!.label));
    game.press('Sjá hvað gerist');
    expect(game.container.textContent).toContain(card.explanation);
    game.press('Áfram');
  }
  const text = (name: string) => game.container.querySelector(`[data-${name}]`)!.textContent!;
  return {
    ...game,
    text,
    listed: (result: string) =>
      game.container.querySelector(`[data-result="${result}"]`)!.textContent!,
    ball: (place: number) => game.pick(`[data-press-ball="${place}"]`),
    asked: () => game.container.querySelector('[data-question]') !== null,
  };
}

describe('Kanna', () => {
  it('asks for the rule only once two new molecules have been tried', () => {
    const game = openSearch();
    expect(game.listed('saman')).toBe('CH₂BrCl');
    expect(game.listed('aldrei')).toBe('CHBrClF');
    // One that is written down already is no new one.
    game.press(TRY_ALL);
    expect(game.asked()).toBe(false);
    game.ball(0);
    expect(game.text('formula')).toBe('CHBrClF');
    game.press(TRY_ALL);
    expect(game.text('finding')).toContain('Engin af stöðunum 12 passar');
    expect(game.asked()).toBe(false);
    game.ball(1);
    expect(game.text('formula')).toBe('CHBr₂F');
    game.press(TRY_ALL);
    expect(game.text('finding')).toContain('Myndirnar falla saman');
    expect(game.asked()).toBe(false);
    game.ball(0);
    game.press(TRY_ALL);
    expect(game.asked()).toBe(true);
    expect(game.has('Áfram')).toBe(false);
  });

  it('meets each wrong rule with a molecule, and names the word only at the right one', () => {
    const game = openSearch();
    for (const place of [1, 2]) {
      game.ball(place);
      game.press(TRY_ALL);
    }
    for (const { text, reply } of SEARCH.options.filter((option) => option.reply)) {
      game.choose(text);
      expect(game.text('reply')).toBe(reply);
      expect(game.container.textContent).not.toMatch(/hendnimiðj/);
      expect(game.has('Áfram')).toBe(false);
    }
    game.choose(SEARCH.options.find(({ reply }) => reply === null)!.text);
    expect(game.container.textContent).toContain(onScreen(SEARCH.found));
    // A second tap of the finger can land on another rule, since the page has moved under it.
    const wrong = SEARCH.options.find(({ reply }) => reply !== null)!;
    game.choose(wrong.text);
    expect(game.text('reply')).toBe(wrong.reply);
    expect(game.container.textContent).toContain(onScreen(SEARCH.found));
    game.press('Áfram');
    expect(game.container.textContent).toContain(SUMMARY);
    expect(saved()?.kanna).toBe(true);
  });

  it('writes down a molecule the student turned into place without trying all twelve', () => {
    const game = openSearch();
    game.ball(1);
    const name = game.text('formula');
    for (const turn of ['Snúa', 'Snúa', 'Velta', 'Snúa', 'Snúa', 'Velta', 'Snúa', 'Snúa', 'Velta'])
      if (!game.listed('saman').includes(name)) game.press(turn);
    expect(game.listed('saman')).toContain(name);
  });

  it('does not say on the menu what the student is to find', () => {
    const card = open().container.querySelector('[data-level-card="kanna"]')!.textContent!;
    expect(card).not.toMatch(/ólík|hendnimiðj|fjór/);
  });
});

describe('the menu', () => {
  it('shows a run and keeps the best one', () => {
    const game = open();
    const total = GROUP_ITEMS.length;
    const play = (right: number) => {
      game.card('hopar');
      game.press('Byrja');
      GROUP_ITEMS.forEach(({ id }, i) => {
        ENTER.hopar(game, id, i < right);
        game.press('Athuga');
        game.next();
      });
      game.press('Til baka í valmynd');
    };
    const card = () => game.container.querySelector('[data-level-card="hopar"]')!.textContent;
    play(total - 1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    play(1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    expect(saved()?.results.hopar).toEqual({ correct: total - 1, total });
    expect(game.container.textContent).toContain('1 af 3 hlutum lokið');
  });

  it('opens each section under the name on its card', () => {
    const game = open();
    const cards = [...game.container.querySelectorAll('[data-level-card]')].map((card) => ({
      id: card.getAttribute('data-level-card')!,
      text: card.textContent!,
    }));
    expect(cards.map(({ id }) => id)).toEqual(['kanna', 'hopar', 'midjur', 'handhverfur', 'blad']);
    for (const { id, text } of cards) {
      game.card(id);
      const name = within(game.container).getByRole('heading', { level: 1 }).textContent!;
      expect(text, id).toContain(name);
      game.press(/Til baka/);
    }
  });

  it('says Stig nowhere', () => {
    expect(open().container.textContent).not.toMatch(/\bstig(i|s|um|a)?\b/i);
  });
});
