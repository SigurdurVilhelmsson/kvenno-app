// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { neutrons, nuclide } from '@shared/engine/nuclei';
import { player, shown } from '@shared/testing/play';
import { checkMenu, setUpPlay } from '@shared/testing/sections';

import App, { PROGRESS_KEY, type Progress } from '../App';
import {
  ENDARNIR,
  FERILLINN_SUMMARY,
  LEITIN,
  MEASURED,
  ON_EACH_SIDE,
  START_AT,
  TOP,
} from '../data/ferillinn';
import {
  BRUNI,
  HVERT,
  KANNA_SUMMARY,
  matches,
  METHANE_LOSS,
  METHANE_TONNES,
  missing,
  MOST,
  VOGIN,
  WEIGHED,
} from '../data/kanna';
import {
  AMOUNTS,
  fateOf,
  GOAL,
  hitsAt,
  isSteady,
  KEDJA_SUMMARY,
  LIMIT,
  MAGN,
  nextPower,
  RODS,
  roundsAt,
  START_POWER,
  STYRING,
} from '../data/kedja';
import { OFN_ITEMS } from '../data/ofn';

setUpPlay();
checkMenu(App, 8);

const saved = () => JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? 'null') as Progress | null;
const open = () => {
  const { container } = render(<App />);
  const card = (id: string) =>
    fireEvent.click(container.querySelector(`[data-level-card="${id}"]`)!);
  const slide = (value: number) =>
    fireEvent.change(container.querySelector('input[type="range"]')!, {
      target: { value: String(value) },
    });
  return { container, card, slide, text: () => container.textContent!, ...player(container) };
};

describe('Kanna', () => {
  it('names the mass defect once all three nuclei have been matched', () => {
    const game = open();
    game.card('kanna');
    for (const id of WEIGHED) {
      expect(game.text()).not.toContain(shown(VOGIN.found));
      game.press(id);
      expect(game.text()).toContain('Eindirnar eru ekki þær sömu og í kjarnanum.');
      for (let i = 0; i < nuclide(id).z; i++) game.press('Róteindir, einni fleiri');
      for (let i = 0; i < neutrons(id); i++) game.press('Nifteindir, einni fleiri');
      expect(game.text()).toContain('Jafnmargar eindir og í kjarnanum.');
    }
    expect(game.text()).toContain(shown(VOGIN.found));
    game.press('Áfram');
    game.predict(HVERT);
    game.predict(BRUNI);
    expect(game.text()).toContain(shown(KANNA_SUMMARY));
    expect(saved()?.kanna).toBe(true);
  });

  it('takes particles off again, and none below zero or above the pan', () => {
    const game = open();
    game.card('kanna');
    const pan = () =>
      game.container.querySelector('[role="group"][aria-label="Róteindir"]')!.textContent;
    game.press('Róteindir, einni færri');
    expect(pan()).toContain('0');
    for (let i = 0; i < MOST + 3; i++) game.press('Róteindir, einni fleiri');
    expect(pan()).toContain(String(MOST));
    game.press('Róteindir, einni færri');
    expect(pan()).toContain(String(MOST - 1));
    // The number of particles in all is not enough: four of one kind are no helium nucleus.
    expect(matches('He-4', 4, 0)).toBe(false);
    expect(WEIGHED.every((id) => nuclide(id).z <= MOST && neutrons(id) <= MOST)).toBe(true);
  });

  it('says what the numbers say', () => {
    const gaps = WEIGHED.map(missing);
    expect(gaps[0]).toBeGreaterThan(0);
    expect([...gaps].sort((a, b) => a - b)).toEqual(gaps);
    // 2,73 × 10⁹ kJ from four grams, and 891 kJ from a mole of methane.
    expect(METHANE_TONNES).toBeGreaterThan(48);
    expect(METHANE_TONNES).toBeLessThan(50);
    expect(METHANE_LOSS).toBeCloseTo(9.9e-9, 10);
  });
});

describe('Bindiorkuferillinn', () => {
  it('calls the top found when its neighbours have been measured too', () => {
    const game = open();
    game.card('ferillinn');
    const top = MEASURED.indexOf(TOP);
    expect(game.text()).toContain('Kolefni-12');
    game.press('Mæla');
    expect(game.text()).toContain('Gæti kjarni þar við hliðina verið hærri?');
    // The highest one first: it is not enough to have hit on it.
    game.slide(top);
    game.press('Mæla');
    for (let step = 1; step <= ON_EACH_SIDE; step++) {
      for (const side of [-1, 1]) {
        expect(game.text()).not.toContain(shown(LEITIN.found));
        game.slide(top + side * step);
        game.press('Mæla');
      }
    }
    expect(game.text()).toContain('Nikkel-62');
    expect(game.text()).toContain(shown(LEITIN.found));
    game.press('Áfram');
    game.predict(ENDARNIR);
    expect(game.text()).toContain(shown(FERILLINN_SUMMARY));
    expect(saved()?.ferillinn).toBe(true);
  });

  it('starts away from the top, which has room on both sides', () => {
    const top = MEASURED.indexOf(TOP);
    expect(Math.abs(START_AT - top)).toBeGreaterThan(ON_EACH_SIDE);
    expect(top + ON_EACH_SIDE).toBeLessThan(MEASURED.length);
  });
});

describe('Keðjuhvarfið', () => {
  it('finds the critical mass, then doubles the power and holds it', () => {
    const game = open();
    game.card('kedja');
    game.press('5');
    expect(game.text()).toContain('Vex');
    game.press('2');
    expect(game.text()).not.toContain(shown(MAGN.found));
    game.press('3');
    expect(game.text()).toContain(shown(MAGN.found));
    game.press('Áfram');

    // Steady below the mark is not enough.
    for (let i = 0; i < 4; i++) game.press('Bíða eitt skref');
    expect(game.text()).toContain(`Aflið er ${START_POWER} MW.`);
    expect(game.text()).not.toContain(shown(STYRING.found));
    game.press('1');
    for (let i = 0; i < 4; i++) game.press('Bíða eitt skref');
    game.press('2');
    game.press('Bíða eitt skref');
    expect(game.text()).toContain('Jafnt í 1 af 3 skrefum.');
    expect(game.text()).not.toContain(shown(STYRING.found));
    game.press('Bíða eitt skref');
    game.press('Bíða eitt skref');
    expect(game.text()).toContain(shown(STYRING.found));
    game.press('Áfram');
    expect(game.text()).toContain(shown(KEDJA_SUMMARY));
    expect(saved()?.kedja).toBe(true);
  });

  it('pushes the rods in when the power runs away, and can be started again', () => {
    const game = open();
    game.card('kedja');
    for (const size of ['5', '3']) game.press(size);
    game.press('Áfram');
    game.press('0');
    for (let i = 0; i < 4; i++) game.press('Bíða eitt skref');
    expect(game.text()).toContain('öryggiskerfið ýtti öllum stöngunum inn');
    expect(
      game.ui.getByRole('button', { name: String(RODS), pressed: true }).textContent
    ).toContain(String(RODS));
    game.press('Bíða eitt skref');
    expect(game.text()).not.toContain('öryggiskerfið');
    expect(nextPower(LIMIT + 1, RODS)).toBeLessThan(LIMIT);
  });

  it('never dies out for good, whatever the student does with the rods', () => {
    // From any power it can come down to, rods out bring it over the mark again.
    let power = START_POWER;
    for (let i = 0; i < 40; i++) power = nextPower(power, RODS);
    let back = power;
    for (let i = 0; i < 40 && back < GOAL; i++) back = nextPower(back, 0);
    expect(back, `from ${power} MW`).toBeGreaterThanOrEqual(GOAL);
  });

  it('has every fate among the five sizes, in order', () => {
    const fates = Array.from({ length: AMOUNTS }, (_, i) => fateOf(hitsAt(i + 1)));
    expect(fates).toEqual(['deyr', 'deyr', 'jafnt', 'vex', 'vex']);
    expect(roundsAt(hitsAt(3))).toEqual([100, 100, 100, 100, 100]);
    expect(isSteady([200, 250, 250, 250])).toBe(false);
    expect(isSteady([200, 250, 250, 250, 250])).toBe(true);
    expect(isSteady([150, 150, 150, 150])).toBe(false);
  });
});

describe('the menu', () => {
  it('shows a run, keeps the best one and counts the numbered parts', () => {
    const game = open();
    const play = (right: number) => {
      game.card('ofn');
      game.press('Byrja');
      OFN_ITEMS.forEach((item, i) => {
        game.enter(item, i < right);
        game.press('Athuga');
        game.next();
      });
      game.press('Til baka í valmynd');
    };
    const total = OFN_ITEMS.length;
    const card = () => game.container.querySelector('[data-level-card="ofn"]')!.textContent;
    play(total - 1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    play(1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    expect(saved()?.results.ofn).toEqual({ correct: total - 1, total });
    expect(game.text()).toContain('1 af 5 hlutum lokið');
  });

  it('has each search right before the part it prepares for', () => {
    const cards = [...open().container.querySelectorAll('[data-level-card]')];
    const ids = cards.map((card) => card.getAttribute('data-level-card'));
    expect(ids.indexOf('kanna')).toBe(ids.indexOf('bindiorka') - 1);
    expect(ids.indexOf('ferillinn')).toBe(ids.indexOf('kjarnaeind') - 1);
    expect(ids.indexOf('kedja')).toBe(ids.indexOf('ofn') - 1);
  });
});
