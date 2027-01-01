// @vitest-environment jsdom
import { act, cleanup, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SectionsProgress } from '@shared/components/Sections';

import App, { PROGRESS_KEY } from '../App';
import { FITUSYRUR_ITEMS } from '../data/fitusyrur';
import { FIRST, FRIDGE, SEARCH, SUMMARY } from '../data/kanna';
import { clockPastNextGuard } from './next-guard-clock';
import { answer, onScreen, player } from './play';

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

function openSearch() {
  const game = open();
  game.card('kanna');
  expect(game.container.textContent).not.toMatch(/\d °C/);
  game.choose(FIRST.options[0].label);
  game.press('Sjá hvað gerist');
  expect(game.container.textContent).toContain(FIRST.explanation);
  game.press('Áfram');
  const within = (group: string) => game.ui.getByRole('group', { name: group });
  const button = (group: string, text: number) =>
    [...within(group).querySelectorAll('button')].find((each) => each.textContent === `${text}`)!;
  return {
    ...game,
    button,
    set: (group: string, text: number) => button(group, text).click(),
    finding: () => game.container.querySelector('[data-finding]')!.textContent!,
    points: () => game.container.querySelectorAll('[data-point]').length,
    asked: () => game.container.querySelector('[data-question]') !== null,
  };
}

describe('Kanna', () => {
  it('draws a point for each acid tried, and asks once both comparisons are seen', () => {
    const game = openSearch();
    const set = (group: string, text: number) => act(() => game.set(group, text));
    expect(game.finding()).toBe('');
    expect(game.button('Tvítengi', 0).disabled).toBe(true);
    set('Kolefni', 12);
    expect(game.finding()).toContain('43 °C');
    expect(game.button('Tvítengi', 1).disabled).toBe(true);
    set('Kolefni', 18);
    set('Kolefni', 18);
    expect(game.finding()).toContain('69 °C');
    expect(game.points()).toBe(2);
    expect(game.asked()).toBe(false);
    set('Tvítengi', 1);
    expect(game.finding()).toContain('Fljótandi við stofuhita');
    expect(game.points()).toBe(3);
    expect(game.asked()).toBe(true);

    for (const { text, reply } of SEARCH.rules.filter((rule) => rule.reply)) {
      game.choose(text);
      expect(game.container.textContent).toContain(reply);
      expect(game.has('Áfram')).toBe(false);
    }
    game.choose(SEARCH.rules.find(({ reply }) => reply === null)!.text);
    expect(game.container.textContent).toContain(onScreen(SEARCH.found));
    game.press('Áfram');

    expect(game.container.textContent).not.toMatch(/70 %/);
    game.choose(FRIDGE.options[0].label);
    game.press('Sjá hvað gerist');
    expect(game.container.textContent).toMatch(/70 %/);
    game.press('Áfram');
    expect(game.container.textContent).toContain(SUMMARY);
    expect(saved()?.kanna).toBe(true);
  });

  it('does not say on the menu what the student is to find', () => {
    const card = open().container.querySelector('[data-level-card="kanna"]')!.textContent!;
    expect(card).not.toMatch(/tvítengi|bein|beyg|löng|mettuð/i);
  });
});

describe('the menu', () => {
  it('shows a run and keeps the best one', () => {
    const game = open();
    const total = FITUSYRUR_ITEMS.length;
    const play = (right: number) => {
      game.card('fitusyrur');
      game.press('Byrja');
      FITUSYRUR_ITEMS.forEach((item, i) => {
        answer(game, item, i < right);
        game.press('Athuga');
        game.next();
      });
      game.press('Til baka í valmynd');
    };
    const card = () => game.container.querySelector('[data-level-card="fitusyrur"]')!.textContent;
    play(total - 1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    play(1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    expect(saved()?.results.fitusyrur).toEqual({ correct: total - 1, total });
    expect(game.container.textContent).toContain('1 af 4 hlutum lokið');
  });

  it('opens each section under the name on its card', () => {
    const game = open();
    const cards = [...game.container.querySelectorAll('[data-level-card]')].map((card) => ({
      id: card.getAttribute('data-level-card')!,
      text: card.textContent!,
    }));
    expect(cards.map(({ id }) => id)).toEqual([
      'kanna',
      'fitusyrur',
      'thriglyserid',
      'flokkar',
      'sapa',
      'aefing',
      'blad',
    ]);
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
