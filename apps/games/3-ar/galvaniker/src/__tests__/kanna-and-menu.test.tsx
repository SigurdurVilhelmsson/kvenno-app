// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { volts } from '@shared/engine/potentials';
import { player, shown } from '@shared/testing/play';
import { checkMenu, setUpPlay } from '@shared/testing/sections';

import App, { PROGRESS_KEY, type Progress } from '../App';
import { BILUN_ITEMS } from '../data/bilun';
import { KANNA_SUMMARY, MASS, SUM, ZERO } from '../data/kanna';
import { DILUTE, EMPTY, HALFWAY, METALS, ruleSeen, STODVAST_SUMMARY } from '../data/stodvast';
import { ecell2 } from '../engine/ker';

setUpPlay();
checkMenu(App, 11);

const saved = () => JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? 'null') as Progress | null;
const open = () => {
  const { container } = render(<App />);
  const card = (id: string) =>
    fireEvent.click(container.querySelector(`[data-level-card="${id}"]`)!);
  return { container, card, ...player(container) };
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
    // A practice has its own result and is not one of the numbered parts.
    expect(game.container.textContent).toContain('0 af 7 hlutum lokið');
  });

  it('has the search right before the part it prepares for', () => {
    const cards = [...open().container.querySelectorAll('[data-level-card]')];
    const ids = cards.map((card) => card.getAttribute('data-level-card'));
    expect(ids.indexOf('stodvast')).toBe(ids.indexOf('nernst') - 1);
  });
});
