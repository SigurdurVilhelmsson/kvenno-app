// @vitest-environment jsdom
import { cleanup, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SectionsProgress } from '@shared/components/Sections';

import App, { PROGRESS_KEY } from '../App';
import { IN_WATER, NEW_GROUP, SEARCH, SUMMARY } from '../data/kanna';
import { CHAIN_ITEMS } from '../data/kedja';
import { GLUCOSE } from '../data/sugars';
import { chainAtoms } from '../engine/sugar';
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

const ATOMS = chainAtoms(GLUCOSE.chain);
function openSearch() {
  const game = open();
  game.card('kanna');
  expect(game.container.querySelector('[data-ring]')).toBeNull();
  game.choose(IN_WATER.options[0].label);
  game.press('Sjá hvað gerist');
  expect(game.container.querySelector('[data-ring]')).not.toBeNull();
  expect(game.container.textContent).toContain(IN_WATER.explanation);
  game.press('Áfram');
  return {
    ...game,
    /** Presses the carbon with this number in the chain. */
    carbon: (number: number) => game.pick(`button[data-atom="${ATOMS[number - 1]}"]`),
    size: () => game.container.querySelector('[data-closed]')?.getAttribute('data-closed') ?? null,
    finding: () => game.container.querySelector('[data-finding]')!.textContent!,
    asked: () => game.container.querySelector('[data-question]') !== null,
  };
}

describe('Kanna', () => {
  it('closes a ring from each carbon with an OH, and asks once three are tried', () => {
    const game = openSearch();
    game.carbon(1);
    expect(game.size()).toBeNull();
    expect(game.finding()).toContain('Kolefni 1 ber C=O');
    game.carbon(3);
    expect(game.size()).toBe('4');
    expect(game.finding()).toContain('90°');
    // The same one again is no new one.
    game.carbon(3);
    game.carbon(5);
    expect(game.size()).toBe('6');
    expect(game.finding()).toContain('120°');
    expect(game.asked()).toBe(false);
    game.carbon(4);
    expect(game.finding()).toContain('108°');
    expect(game.asked()).toBe(true);
    expect(game.has('Áfram')).toBe(false);
  });

  it('meets each wrong rule with the angles, and then asks where the new OH lands', () => {
    const game = openSearch();
    for (const number of [2, 5, 6]) game.carbon(number);
    for (const { text, reply } of SEARCH.rules.filter((rule) => rule.reply)) {
      game.choose(text);
      expect(game.container.textContent).toContain(reply);
      expect(game.has('Áfram')).toBe(false);
    }
    game.choose(SEARCH.rules.find(({ reply }) => reply === null)!.text);
    expect(game.container.textContent).toContain(onScreen(SEARCH.found));
    game.press('Áfram');

    const rings = () => game.container.querySelectorAll('[data-ring]').length;
    expect(rings()).toBe(1);
    expect(game.container.textContent).not.toMatch(/[αβ]/);
    game.choose(NEW_GROUP.options[0].label);
    game.press('Sjá hvað gerist');
    expect(rings()).toBe(2);
    expect(game.container.textContent).toContain(NEW_GROUP.explanation);
    game.press('Áfram');
    expect(game.container.textContent).toContain(SUMMARY);
    expect(saved()?.kanna).toBe(true);
  });

  it('does not say on the menu what the student is to find', () => {
    const card = open().container.querySelector('[data-level-card="kanna"]')!.textContent!;
    expect(card).not.toMatch(/fimm|sex|horn|α|β|hring/);
  });
});

describe('the menu', () => {
  it('shows a run and keeps the best one', () => {
    const game = open();
    const total = CHAIN_ITEMS.length;
    const play = (right: number) => {
      game.card('kedja');
      game.press('Byrja');
      CHAIN_ITEMS.forEach(({ id }, i) => {
        ENTER.kedja(game, id, i < right);
        game.press('Athuga');
        game.next();
      });
      game.press('Til baka í valmynd');
    };
    const card = () => game.container.querySelector('[data-level-card="kedja"]')!.textContent;
    play(total - 1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    play(1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    expect(saved()?.results.kedja).toEqual({ correct: total - 1, total });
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
      'kedja',
      'hringur',
      'tvisykrur',
      'fjolsykrur',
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
