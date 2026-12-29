// @vitest-environment jsdom
import { cleanup, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SectionsProgress } from '@shared/components/Sections';

import App, { PROGRESS_KEY } from '../App';
import { MARKED_ITEMS } from '../data/hverGefur';
import {
  KANNA_SUMMARY,
  MEETINGS,
  notHere,
  SEARCH_PAGE,
  WHERE_PROTON,
  WHICH_ATOM,
} from '../data/kanna';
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

describe('Kanna', () => {
  it('predicts twice, then opens the way on only when all four pairs are found', () => {
    const game = open();
    game.card('kanna');
    for (const card of [WHICH_ATOM, WHERE_PROTON]) {
      game.choose(String(card.options.find(({ id }) => id !== card.outcome)!.label));
      game.press('Sjá hvað gerist');
      expect(game.container.textContent).toContain(onScreen(card.explanation));
      game.press('Áfram');
    }
    const finding = () => game.container.querySelector('[data-finding]')!.textContent;
    for (const meeting of MEETINGS) {
      expect(game.has('Áfram')).toBe(false);
      expect(game.container.textContent).not.toContain(onScreen(SEARCH_PAGE.found));
      game.press(meeting.text);
      // The atom that takes the pair is not the place, and what is said does not give it away.
      const taker = { atom: meeting.arrows[0].to };
      game.place(taker);
      expect(finding()).toBe(onScreen(notHere(meeting.scene, taker)));
      game.place(meeting.arrows[0].from);
      expect(finding()).toBe(onScreen(meeting.finding));
    }
    expect(game.container.textContent).toContain(onScreen(SEARCH_PAGE.found));
    game.press('Áfram');
    expect(game.container.textContent).toContain(onScreen(KANNA_SUMMARY));
    expect(saved()?.kanna).toBe(true);
  });

  it('does not say on the menu what the student is to find', () => {
    const card = open().container.querySelector('[data-level-card="kanna"]')!.textContent!;
    expect(card).not.toMatch(/stak|stök|π/);
  });
});

describe('the menu', () => {
  it('shows a run and keeps the best one', () => {
    const game = open();
    const play = (right: number) => {
      game.card('hver');
      game.press('Byrja');
      MARKED_ITEMS.forEach(({ id }, i) => {
        ENTER.hver(game, id, i < right);
        game.press('Athuga');
        game.next();
      });
      game.press('Til baka í valmynd');
    };
    const total = MARKED_ITEMS.length;
    const card = () => game.container.querySelector('[data-level-card="hver"]')!.textContent;
    play(total - 1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    play(1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    expect(saved()?.results.hver).toEqual({ correct: total - 1, total });
    expect(game.container.textContent).toContain('1 af 8 hlutum lokið');
  });

  it('opens each section under the name on its card', () => {
    const game = open();
    const cards = [...game.container.querySelectorAll('[data-level-card]')].map((card) => ({
      id: card.getAttribute('data-level-card')!,
      text: card.textContent!,
    }));
    expect(cards.map(({ id }) => id)).toEqual([
      'kanna',
      'hver',
      'orvar',
      'skipti',
      'leidir',
      'bensen',
      'alagning',
      'redox',
      'stakeindir',
      'blandad',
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
