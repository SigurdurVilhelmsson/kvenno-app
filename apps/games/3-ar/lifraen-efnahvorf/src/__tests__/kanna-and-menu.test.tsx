// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SectionsProgress } from '@shared/components/Sections';

import App, { PROGRESS_KEY } from '../App';
import { MARKED_ITEMS } from '../data/hverGefur';
import {
  bothNames,
  KANNA_SUMMARY,
  meet,
  SEARCH_PAGE,
  SUBSTANCES,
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
  /** To the search, past the two predictions, each answered wrong. */
  const toSearch = () => {
    const game = open();
    game.card('kanna');
    for (const card of [WHICH_ATOM, WHERE_PROTON]) {
      game.choose(String(card.options.find(({ id }) => id !== card.outcome)!.label));
      game.press('Sjá hvað gerist');
      expect(game.container.textContent).toContain(onScreen(card.explanation));
      game.press('Áfram');
    }
    const tile = (id: string) =>
      within(within(game.container).getByRole('group', { name: 'Efnin sex' })).getAllByRole(
        'button'
      )[SUBSTANCES.findIndex((each) => each.id === id)];
    const press = (...ids: string[]) => ids.forEach((id) => fireEvent.click(tile(id)));
    const text = (selector: string) => game.container.querySelector(selector)?.textContent ?? '';
    return { ...game, tile, press, text, button: game.press };
  };

  it('asks what it takes only once every substance has reacted with some other', () => {
    const { press, text, has, container, choose, button } = toSearch();
    press('hydroxid', 'ammoniak');
    expect(text('[data-finding]')).toBe(meet('hydroxid', 'ammoniak').finding);
    expect(text('[data-met="ekkert"]')).toBe('OH⁻ og NH₃');
    for (const [one, other] of [
      ['ammoniak', 'vetnisbromid'],
      ['hydroxid', 'katjon'],
      ['eten', 'proton'],
    ]) {
      expect(container.querySelector('[data-question]')).toBeNull();
      press(one, other);
      const { finding, equation } = meet(one, other);
      expect(text('[data-finding]')).toBe(`${finding}${equation}`);
      expect(text('[data-met="hvarf"]')).toContain(bothNames(one, other));
    }
    for (const { text: rule, reply } of SEARCH_PAGE.rules) {
      if (reply === null) continue;
      choose(rule);
      expect(text('[data-reply]')).toBe(reply);
      expect(has('Áfram')).toBe(false);
      expect(container.textContent).not.toMatch(/kjarnsæk|rafsæk/i);
    }
    choose(SEARCH_PAGE.rules.find(({ reply }) => reply === null)!.text);
    expect(container.textContent).toContain(onScreen(SEARCH_PAGE.found));
    button('Áfram');
    expect(container.textContent).toContain(onScreen(KANNA_SUMMARY));
    expect(saved()?.kanna).toBe(true);
  });

  it('begins the next two with any button, and takes a lone pick back', () => {
    const { press, tile, text, container } = toSearch();
    const pressed = () =>
      SUBSTANCES.filter(({ id }) => tile(id).getAttribute('aria-pressed') === 'true').map(
        ({ id }) => id
      );
    press('eten');
    expect(pressed()).toEqual(['eten']);
    press('eten');
    expect(pressed()).toEqual([]);
    press('eten', 'proton');
    press('eten');
    expect(pressed()).toEqual(['eten']);
    // The same two in the other order are written once.
    press('eten', 'proton', 'eten');
    expect(text('[data-met="hvarf"]')).toBe('Eten og H⁺');
    expect(container.querySelector('[data-question]')).toBeNull();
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
