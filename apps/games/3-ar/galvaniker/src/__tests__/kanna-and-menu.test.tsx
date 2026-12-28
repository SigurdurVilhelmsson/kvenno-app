// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App, { PROGRESS_KEY, type Progress } from '../App';
import type { PredictionCard } from '../components/Pages';
import { BILUN_ITEMS } from '../data/bilun';
import { KANNA_SUMMARY, MASS, SUM, ZERO } from '../data/kanna';
import { DILUTE, EMPTY, HALFWAY, METALS, ruleSeen, STODVAST_SUMMARY } from '../data/stodvast';
import { ecell2, volts } from '../engine/ker';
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

/** A text as it stands on screen, without the braces that keep a part of it on one line. */
const shown = (text: string) => text.replace(/[{}]/g, '');

const saved = () => JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? 'null') as Progress | null;
const open = () => {
  const { container } = render(<App />);
  const card = (id: string) =>
    fireEvent.click(container.querySelector(`[data-level-card="${id}"]`)!);
  const game = player(container);
  /** Predicts something that does not happen, and goes on. */
  const predict = (page: PredictionCard) => {
    const wrong = page.options.find((o) => o.id !== page.outcome)!;
    fireEvent.click(game.ui.getByRole('radio', { name: wrong.label as string }));
    expect(container.textContent).not.toContain(shown(page.explanation));
    game.press('Sjá hvað gerist');
    expect(container.textContent).toContain('Spáin stóðst ekki');
    expect(container.textContent).toContain(shown(page.explanation));
    game.press('Áfram');
  };
  return { container, card, predict, ...game };
};

describe('Kanna', () => {
  it('adds two voltages, lets the zero move, and ends on what wears away', () => {
    const game = open();
    game.card('kanna');
    game.predict(SUM);

    const rung = (id: string) => game.container.querySelector(`[data-rung="${id}"]`)?.textContent;
    expect(rung('Zn')).toBeUndefined();
    game.press('Sink');
    expect([rung('Zn'), rung('H2'), rung('Cu'), rung('Ag')]).toEqual([
      '0,00 V',
      '+0,76 V',
      '+1,10 V',
      '+1,56 V',
    ]);
    game.press('Kopar');
    expect([rung('Zn'), rung('Cu'), rung('Ag')]).toEqual(['−1,10 V', '0,00 V', '+0,46 V']);
    game.press('Silfur');
    // Three have been tried, but not the one the table is built on.
    expect(game.has('Áfram')).toBe(false);
    game.press('Vetni');
    expect(rung('Zn')).toBe(volts(-0.76));
    expect(game.container.textContent).toContain(shown(ZERO.found));
    game.press('Áfram');

    game.predict(MASS);
    expect(game.container.textContent).toContain(shown(KANNA_SUMMARY));
    expect(saved()?.kanna).toBe(true);
  });

  it('asks for a sum that is the sum', () => {
    const [a, b, sum] = [
      ecell2({ anode: 'Zn', cathode: 'Cu' }),
      ecell2({ anode: 'Cu', cathode: 'Ag' }),
      ecell2({ anode: 'Zn', cathode: 'Ag' }),
    ];
    expect(a + b).toBeCloseTo(sum, 9);
    expect(SUM.setup).toContain('1,10 V');
    expect(SUM.setup).toContain('0,46 V');
    expect(SUM.options.find((o) => o.id === SUM.outcome)!.label).toContain('1,56 V');
  });
});

describe('Hvenær stöðvast kerið?', () => {
  it('names the equation once the step is seen with both metals', () => {
    const game = open();
    game.card('stodvast');
    game.predict(HALFWAY);
    const reading = () => game.container.querySelector('[data-readings]')!.textContent;
    const found = shown(DILUTE.found);
    game.press('0,10');
    game.press('0,010');
    expect(reading()).toContain('0,030');
    expect(reading()).toContain('0,059');
    expect(game.container.textContent).not.toContain(found);
    game.press('Silfur');
    expect(reading()).toContain('0,118');
    expect(game.container.textContent).toContain(found);
    game.press('Áfram');
    game.predict(EMPTY);
    expect(game.container.textContent).toContain(shown(STODVAST_SUMMARY));
    expect(saved()?.stodvast).toBe(true);
  });

  it('needs three diluted readings and both metals', () => {
    expect(ruleSeen(new Set(['Cu-0', 'Ag-0', 'Cu-1', 'Ag-1']))).toBe(false);
    expect(ruleSeen(new Set(['Cu-1', 'Cu-2', 'Cu-3']))).toBe(false);
    expect(ruleSeen(new Set(['Cu-1', 'Cu-2', 'Ag-1']))).toBe(true);
    expect(METALS.map((m) => m.n)).toEqual([2, 1]);
  });
});

describe('the menu', () => {
  it('shows a run and keeps the best one', () => {
    const game = open();
    const play = (right: number) => {
      game.card('bilun');
      BILUN_ITEMS.forEach((item, i) => {
        game.enter(item, i < right);
        game.press('Athuga');
        game.next();
      });
      game.press('Til baka í valmynd');
    };
    const total = BILUN_ITEMS.length;
    const card = () => game.container.querySelector('[data-level-card="bilun"]')!.textContent;
    play(total - 1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    play(1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    expect(saved()?.results.bilun).toEqual({ correct: total - 1, total });
    expect(game.container.textContent).toContain('1 af 7 hlutum lokið');
  });

  it('opens each part under the name on its card, the search before Nernst', () => {
    const game = open();
    const cards = [...game.container.querySelectorAll('[data-level-card]')].map((c) => ({
      id: c.getAttribute('data-level-card')!,
      text: c.textContent!,
    }));
    const ids = cards.map(({ id }) => id);
    expect(ids).toHaveLength(9);
    expect(ids.indexOf('stodvast')).toBe(ids.indexOf('nernst') - 1);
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
