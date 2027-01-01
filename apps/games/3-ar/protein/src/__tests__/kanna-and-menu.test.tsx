// @vitest-environment jsdom
import { cleanup, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SectionsProgress } from '@shared/components/Sections';

import App, { PROGRESS_KEY } from '../App';
import { AMINO_ITEMS } from '../data/amino';
import { FOLD, GOAL, MEMBRANE, ONE_WAY, PATCH, STUCK_AFTER, SUMMARY } from '../data/kanna';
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

function openFold() {
  const game = open();
  game.card('kanna');
  return {
    ...game,
    bend: (bead: number) => game.pick(`[data-bead="${bead}"]`),
    facing: () =>
      Number(game.container.querySelector('[data-facing]')!.getAttribute('data-facing')),
    asked: () => game.container.querySelector('[data-question]') !== null,
  };
}

describe('Kanna', () => {
  it('asks once the chain has folded its yellow beads away, and then predicts twice', () => {
    const game = openFold();
    const start = game.facing();
    expect(start).toBeGreaterThan(GOAL);
    for (const bead of ONE_WAY) {
      expect(game.asked()).toBe(false);
      game.bend(bead);
    }
    expect(game.facing()).toBeLessThanOrEqual(GOAL);
    expect(game.asked()).toBe(true);

    for (const { text, reply } of FOLD.rules.filter((rule) => rule.reply)) {
      game.choose(text);
      expect(game.container.textContent).toContain(reply);
      expect(game.has('Áfram')).toBe(false);
    }
    game.choose(FOLD.rules.find(({ reply }) => reply === null)!.text);
    expect(game.container.textContent).toContain(onScreen(FOLD.found));
    game.press('Rétta úr keðjunni');
    expect(game.facing()).toBe(start);
    expect(game.asked()).toBe(true);
    game.press('Áfram');

    for (const { options, explanation } of [MEMBRANE, PATCH]) {
      expect(game.container.textContent).not.toContain(explanation);
      game.choose(options[0].label);
      game.press('Sjá hvað gerist');
      expect(game.container.textContent).toContain(explanation);
      game.press('Áfram');
    }
    expect(game.container.textContent).toContain(SUMMARY);
    expect(saved()?.kanna).toBe(true);
  });

  it('offers one way there after a while, and it gets there', () => {
    const game = openFold();
    for (let turn = 0; turn < STUCK_AFTER; turn += 1) {
      expect(game.has('Sýna eina leið')).toBe(false);
      game.bend(6);
    }
    expect(game.asked()).toBe(false);
    game.press('Sýna eina leið');
    expect(game.facing()).toBeLessThanOrEqual(GOAL);
    expect(game.asked()).toBe(true);
    expect(game.has('Sýna eina leið')).toBe(false);
  });

  it('does not say on the menu what the student is to find', () => {
    const card = open().container.querySelector('[data-level-card="kanna"]')!.textContent!;
    expect(card).not.toMatch(/óskaut|saman|vatnsfæl/i);
  });
});

describe('the menu', () => {
  it('shows a run and keeps the best one', () => {
    const game = open();
    const total = AMINO_ITEMS.length;
    const play = (right: number) => {
      game.card('aminosyrur');
      game.press('Byrja');
      AMINO_ITEMS.forEach((item, i) => {
        answer(game, item, i < right);
        game.press('Athuga');
        game.next();
      });
      game.press('Til baka í valmynd');
    };
    const card = () => game.container.querySelector('[data-level-card="aminosyrur"]')!.textContent;
    play(total - 1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    play(1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    expect(saved()?.results.aminosyrur).toEqual({ correct: total - 1, total });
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
      'aminosyrur',
      'hledsla',
      'peptid',
      'umbrot',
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
