// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { E } from '@shared/engine/potentials';
import { player, shown } from '@shared/testing/play';
import { checkMenu, setUpPlay } from '@shared/testing/sections';

import App, { PROGRESS_KEY, type Progress } from '../App';
import {
  flow,
  KANNA_SUMMARY,
  MOLTEN,
  OWN_VOLTAGE,
  SALTWATER,
  SETTINGS,
  TURN,
  turnFound,
} from '../data/kanna';
import {
  CURRENTS,
  MASSI_SUMMARY,
  MINUTES,
  sameMassSeen,
  SERIES,
  SILFRUN,
  silver,
} from '../data/massi';
import { RAFHUDUN_ITEMS } from '../data/rafhudun';

setUpPlay();
checkMenu(App, 6);

const saved = () => JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? 'null') as Progress | null;
const open = () => {
  const { container } = render(<App />);
  const card = (id: string) =>
    fireEvent.click(container.querySelector(`[data-level-card="${id}"]`)!);
  return { container, card, ...player(container) };
};

describe('Kanna', () => {
  it('turns the electrons round, then asks what forms without water and with it', () => {
    const game = open();
    game.card('kanna');
    const text = () => game.container.textContent;
    expect(text()).toContain('Rafeindirnar fara til kopars');
    game.press('1,5');
    expect(text()).toContain('Rafeindirnar fara til sinks');
    // The turn is somewhere between, and has not been found yet.
    expect(text()).not.toContain(shown(TURN.found));
    game.press('1,1');
    expect(text()).toContain('Rafeindirnar eru kyrrar');
    expect(text()).toContain(shown(TURN.found));
    game.press('Áfram');
    game.predict(MOLTEN);
    game.predict(SALTWATER);
    expect(text()).toContain(shown(KANNA_SUMMARY));
    expect(saved()?.kanna).toBe(true);
  });

  it('turns at the voltage the cell has of its own', () => {
    expect(E('Cu2+/Cu') - E('Zn2+/Zn')).toBeCloseTo(OWN_VOLTAGE, 9);
    expect(SETTINGS.map(flow)).toEqual(['right', 'right', 'right', undefined, 'left', 'left']);
    expect(turnFound(new Set([0, 0.5, 1.5]))).toBe(false);
    expect(turnFound(new Set([1, 1.2]))).toBe(true);
  });

  it('quotes the table in the prediction on salt water', () => {
    expect(SALTWATER.setup).toContain('−2,71 V');
    expect(SALTWATER.setup).toContain('−0,83 V');
    expect([E('Na+/Na'), E('H2O/H2')]).toEqual([-2.71, -0.83]);
  });
});

describe('Hvað ræður massanum?', () => {
  it('names the charge once two currents have given the same mass', () => {
    const game = open();
    game.card('massi');
    const table = () => game.container.querySelector('[data-readings]')!.textContent;
    const found = shown(SILFRUN.found);
    expect(table()).toContain('0,67');
    game.press('2 A');
    game.press('4 A');
    expect(table()).toContain('2,68');
    expect(game.container.textContent).not.toContain(found);
    game.press('1 A');
    game.press('20 mín');
    expect(game.container.textContent).toContain(found);
    game.press('Áfram');
    game.predict(SERIES);
    expect(game.container.textContent).toContain(shown(MASSI_SUMMARY));
    expect(saved()?.massi).toBe(true);
  });

  it('gives the same mass for the same current times time', () => {
    for (const i of CURRENTS)
      for (const t of MINUTES) expect(silver(i, t) / (i * t)).toBeCloseTo(silver(1, 10) / 10, 9);
    expect(sameMassSeen(new Set(['1-10', '2-10', '4-10']))).toBe(false);
    expect(sameMassSeen(new Set(['1-40', '4-10']))).toBe(true);
  });
});

describe('the menu', () => {
  it('shows a run, keeps the best one and counts the numbered parts', () => {
    const game = open();
    const play = (right: number) => {
      game.card('rafhudun');
      game.press('Byrja');
      RAFHUDUN_ITEMS.forEach((item, i) => {
        game.enter(item, i < right);
        game.press('Athuga');
        game.next();
      });
      game.press('Til baka í valmynd');
    };
    const total = RAFHUDUN_ITEMS.length;
    const card = () => game.container.querySelector('[data-level-card="rafhudun"]')!.textContent;
    play(total - 1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    play(1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    expect(saved()?.results.rafhudun).toEqual({ correct: total - 1, total });
    expect(game.container.textContent).toContain('1 af 4 hlutum lokið');
  });

  it('has the search right before the part it prepares for', () => {
    const cards = [...open().container.querySelectorAll('[data-level-card]')];
    const ids = cards.map((card) => card.getAttribute('data-level-card'));
    expect(ids.indexOf('massi')).toBe(ids.indexOf('straumur') - 1);
  });
});
