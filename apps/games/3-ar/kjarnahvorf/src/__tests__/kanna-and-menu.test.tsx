// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DECAYS } from '@shared/data/nuclides';
import { after, isStable, nuclide, shortName, stepsBetween } from '@shared/engine/nuclei';
import { player, shown } from '@shared/testing/play';
import { checkMenu, setUpPlay } from '@shared/testing/sections';

import App, { PROGRESS_KEY, type Progress } from '../App';
import {
  BELTI,
  ELEMENTS,
  KANNA_SUMMARY,
  KOLEFNI,
  NEUTRON_STEPS,
  stableWith,
  URAN,
} from '../data/kanna';
import { RADIR_ITEMS } from '../data/radir';
import {
  arrived,
  canTake,
  ENDASTOD,
  GOAL,
  LEID,
  NATURE,
  pathOf,
  START,
  URANRODIN_SUMMARY,
  type Step,
} from '../data/uranrodin';

setUpPlay();
checkMenu(App, 8);

const saved = () => JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? 'null') as Progress | null;
const open = () => {
  const { container } = render(<App />);
  const card = (id: string) =>
    fireEvent.click(container.querySelector(`[data-level-card="${id}"]`)!);
  return { container, card, ...player(container) };
};

describe('Kanna', () => {
  it('draws the belt once all four elements have a stable nucleus', () => {
    const game = open();
    game.card('kanna');
    const text = () => game.container.textContent;
    const dots = () =>
      Number(game.container.querySelector('[data-stable]')!.getAttribute('data-stable'));
    expect(text()).toContain('Kolefni-12 er stöðugt');
    expect(game.ui.getByRole('img', { name: /Kolefni-12 með 6 róteindir/ })).toBeTruthy();
    expect(dots()).toBe(1);
    game.press('Kalsíum');
    game.press('Tin');
    expect(text()).toContain('Tin-100 er óstöðugt');
    game.press('+10');
    game.press('+10');
    expect(text()).toContain('Tin-120 er stöðugt');
    game.press('Blý');
    game.press('+10');
    game.press('+10');
    game.press('+10');
    expect(text()).not.toContain(shown(BELTI.found));
    game.press('+10');
    expect(text()).toContain('Blý-204 er stöðugt');
    expect(text()).toContain(shown(BELTI.found));
    expect(dots()).toBe(266);
    game.press('Áfram');
    game.predict(KOLEFNI);
    game.predict(URAN);
    expect(text()).toContain(shown(KANNA_SUMMARY));
    expect(saved()?.kanna).toBe(true);
  });

  it('can reach a stable nucleus of every element with the buttons there are', () => {
    for (const { z, range } of ELEMENTS) {
      const met = new Set([z as number]);
      for (const n of met) {
        for (const step of NEUTRON_STEPS) {
          if (n + step >= range[0] && n + step <= range[1]) met.add(n + step);
        }
      }
      expect(
        [...met].some((n) => stableWith(z, n)),
        String(z)
      ).toBe(true);
      // Only the light two are stable with as many neutrons as protons.
      expect(stableWith(z, z), String(z)).toBe(z <= 20);
    }
  });

  it('predicts what the two nuclei really do', () => {
    expect(DECAYS['C-14']).toBe('beta');
    expect(isStable(after('C-14', 'beta'))).toBe(true);
    expect(DECAYS['U-238']).toBe('alfa');
    expect(shortName(after('U-238', 'alfa'))).toBe('Th-234');
  });
});

describe('Úranröðin', () => {
  const press: Record<Step, string> = { alfa: 'Alfasundrun', beta: 'Betasundrun' };

  it('is there after eight alpha and six beta decays, in an order of the student’s own', () => {
    const game = open();
    game.card('uranrodin');
    const text = () => game.container.textContent;
    for (let i = 0; i < 8; i++) game.press(press.alfa);
    expect(text()).toContain('Massatalan stemmir, en róteindirnar eru 76');
    expect(text()).not.toContain(shown(LEID.found));
    for (let i = 0; i < 6; i++) game.press(press.beta);
    expect(text()).toContain('Blý-206');
    expect(text()).toContain(shown(LEID.found));
    game.press('Áfram');
    game.predict(ENDASTOD);
    expect(text()).toContain(shown(URANRODIN_SUMMARY));
    expect(saved()?.uranrodin).toBe(true);
  });

  it('tells a screen reader where the path is, with one decay in the singular', () => {
    const game = open();
    game.card('uranrodin');
    const label = () => game.ui.getByRole('img', { name: /Leiðin er komin/ });
    game.press(press.alfa);
    expect(label().getAttribute('aria-label')).toContain('eftir 1 alfasundrun og 0 betasundranir.');
    game.press(press.beta);
    game.press(press.beta);
    expect(label().getAttribute('aria-label')).toContain('eftir 1 alfasundrun og 2 betasundranir.');
  });

  it('lets a student who has gone too far step back', () => {
    const game = open();
    game.card('uranrodin');
    for (let i = 0; i < 6; i++) game.press(press.beta);
    expect(game.ui.getByRole('button', { name: press.beta })).toHaveProperty(
      'ariaDisabled',
      'true'
    );
    game.press('Taka skref til baka');
    expect(game.ui.getByRole('button', { name: press.beta })).toHaveProperty(
      'ariaDisabled',
      'false'
    );
  });

  it('follows the decays of the table in nature’s order', () => {
    const path = pathOf(NATURE);
    NATURE.forEach((step, i) => expect(DECAYS[shortName(path[i])], shortName(path[i])).toBe(step));
    expect(arrived(path.at(-1)!)).toBe(true);
    expect(isStable(GOAL)).toBe(true);
    expect(stepsBetween(START, GOAL)).toEqual({ alfa: 8, beta: 6 });
    expect(stepsBetween(START, nuclide('Pb-208'))).toBeNull();
  });

  it('can always be finished: no dead end but one that a step back leaves', () => {
    // Taking every alpha decay first is the furthest left a student can go.
    const left = pathOf(Array<Step>(8).fill('alfa')).at(-1)!;
    expect(left).toEqual({ z: 76, a: 206 });
    expect(canTake(left, 'alfa')).toBe(false);
    expect(canTake(left, 'beta')).toBe(true);
  });
});

describe('the menu', () => {
  it('shows a run, keeps the best one and counts the numbered parts', () => {
    const game = open();
    const play = (right: number) => {
      game.card('radir');
      game.press('Byrja');
      RADIR_ITEMS.forEach((item, i) => {
        game.enter(item, i < right);
        game.press('Athuga');
        game.next();
      });
      game.press('Til baka í valmynd');
    };
    const total = RADIR_ITEMS.length;
    const card = () => game.container.querySelector('[data-level-card="radir"]')!.textContent;
    play(total - 1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    play(1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    expect(saved()?.results.radir).toEqual({ correct: total - 1, total });
    expect(game.container.textContent).toContain('1 af 5 hlutum lokið');
  });

  it('has the series right before the part it prepares for', () => {
    const cards = [...open().container.querySelectorAll('[data-level-card]')];
    const ids = cards.map((card) => card.getAttribute('data-level-card'));
    expect(ids.indexOf('uranrodin')).toBe(ids.indexOf('radir') - 1);
  });
});
