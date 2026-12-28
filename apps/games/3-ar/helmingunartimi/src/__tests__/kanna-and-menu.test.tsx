// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { player, shown } from '@shared/testing/play';
import { checkMenu, setUpPlay } from '@shared/testing/sections';

import App, { PROGRESS_KEY, type Progress } from '../App';
import { BERG_ITEMS } from '../data/berg';
import {
  ALDUR,
  FERILL,
  FOLLOWED,
  KANNA_SUMMARY,
  nucleiAt,
  RADON,
  SAMPLE,
  STARTS,
  STEP,
  TILVILJUN,
  VETERANS,
  VETERANS_LEFT,
} from '../data/kanna';
import {
  ATOMS,
  CRYSTALS,
  EARLY_LEAD,
  HALF,
  KLUKKAN_SUMMARY,
  LEIT,
  matches,
  NOW_URANIUM,
  TIME_END,
  TIME_STEP,
  uraniumAt,
  UPPHAFSBLY,
} from '../data/klukkan';
import { ageOfRock, shareLeft } from '../engine/sundrun';

setUpPlay();
checkMenu(App, 7);
afterEach(() => vi.restoreAllMocks());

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
const WAIT = `Bíða í ${STEP} s`;

/** One draw in four decays, and in the first round never one of the three marked nuclei. */
const lot = () => {
  let drawn = -1;
  vi.spyOn(Math, 'random').mockImplementation(() => ((drawn += 1) % 4 === 1 ? 0 : 0.99));
};

describe('Kanna', () => {
  it('goes from one nucleus to a rule for four hundred', () => {
    const game = open();
    game.card('kanna');
    // Nothing happens before the student has chosen a nucleus to follow.
    game.press(WAIT);
    expect(game.text()).toContain('0 s: 400 eftir.');
    game.press('B');
    lot();
    game.press(WAIT);
    expect(game.text()).toContain('28 s: 300 eftir.');
    expect(game.text()).toContain('B er enn heill.');
    for (let i = 0; i < 3; i++) game.press(WAIT);
    expect(game.text()).not.toContain(shown(TILVILJUN.found));
    // The sample is spent: the student takes a new one.
    game.press(WAIT);
    expect(game.text()).toContain('112 s:');
    game.press('Nýtt sýni');
    expect(game.text()).toContain('0 s: 400 eftir.');
    for (let i = 0; i < 4; i++) game.press(WAIT);
    expect(game.text()).toContain('Sýni 2');
    expect(game.text()).toContain(shown(TILVILJUN.found));
    game.press('Áfram');

    STARTS.forEach((start) => {
      expect(game.text()).not.toContain(shown(FERILL.found));
      game.press(String(nucleiAt(start)));
      game.slide(10);
      expect(game.text()).not.toContain('Það er um helmingur.');
      game.slide(14);
      expect(game.text()).toContain('56 s');
      expect(game.text()).toContain('Það er um helmingur.');
    });
    expect(game.text()).toContain(shown(FERILL.found));
    game.press('Áfram');
    game.predict(ALDUR);
    expect(game.text()).toContain(shown(KANNA_SUMMARY));
    expect(saved()?.kanna).toBe(true);
  });

  it('says which of the three went first', () => {
    const game = open();
    game.card('kanna');
    game.press('C');
    const first = FOLLOWED.find(({ id }) => id === 'A')!.at;
    let drawn = -1;
    vi.spyOn(Math, 'random').mockImplementation(() => ((drawn += 1) === first ? 0 : 0.99));
    for (let i = 0; i < 4; i++) game.press(WAIT);
    expect(game.text()).toContain('C er enn heill. A sundraðist fyrst.');
  });

  it('halves what is there in the same time, wherever it starts', () => {
    for (const start of STARTS) {
      expect(Math.abs(nucleiAt(start + 2 * STEP) - nucleiAt(start) / 2)).toBeLessThanOrEqual(1);
    }
    // Two steps are the half-life to the nearest second.
    expect(Math.round(RADON)).toBe(2 * STEP);
    expect(VETERANS_LEFT).toHaveLength(VETERANS / 2);
    expect(Math.round(VETERANS * shareLeft(2 * STEP, RADON))).toBe(VETERANS / 2);
    // Ten minutes, as the last page has it, are more than ten half-lives.
    expect(600 / RADON).toBeGreaterThan(10);
    expect(FOLLOWED.every(({ at }) => at < SAMPLE)).toBe(true);
  });
});

describe('Klukkan í berginu', () => {
  it('gives an age to each of the three crystals', () => {
    const game = open();
    game.card('klukkan');
    expect(game.text()).toContain('64 úran og 0 blý.');
    game.slide(7);
    expect(game.text()).toContain('32 úran og 32 blý.');
    expect(game.text()).toContain('Eins og kristall A.');
    game.slide(21);
    expect(game.text()).toContain('Eins og kristall C.');
    expect(game.text()).not.toContain(shown(LEIT.found));
    game.slide(15);
    expect(game.text()).not.toContain('Eins og kristall');
    game.press('Fara til baka í tíma');
    expect(game.text()).toContain('Eins og kristall B.');
    expect(game.text()).toContain(shown(LEIT.found));
    game.press('Áfram');
    game.predict(UPPHAFSBLY);
    expect(game.text()).toContain(shown(KLUKKAN_SUMMARY));
    expect(saved()?.klukkan).toBe(true);
  });

  it('has one place on the slider for each crystal', () => {
    const times = Array.from(
      { length: Math.round(TIME_END / TIME_STEP) + 1 },
      (_, i) => i * TIME_STEP
    );
    CRYSTALS.forEach(({ ratio }, i) => {
      const hits = times.filter((time) => matches(time, ratio));
      expect(hits, String(ratio)).toHaveLength(1);
      expect(Math.abs(hits[0] - (i + 1) * HALF)).toBeLessThan(TIME_STEP / 2);
    });
    expect(uraniumAt(0)).toBe(ATOMS);
  });

  it('reads too high an age where there was lead from the start', () => {
    expect((ATOMS - EARLY_LEAD) / 2).toBe(NOW_URANIUM);
    // 0,9 thousand million years where 0,7 have passed.
    expect(ageOfRock(NOW_URANIUM, ATOMS - NOW_URANIUM, HALF)).toBeCloseTo(0.91, 2);
    expect(HALF).toBeCloseTo(0.7, 2);
    expect(UPPHAFSBLY.outcome).toBe('har');
  });
});

describe('the menu', () => {
  it('shows a run, keeps the best one and counts the numbered parts', () => {
    const game = open();
    const play = (right: number) => {
      game.card('berg');
      game.press('Byrja');
      BERG_ITEMS.forEach((item, i) => {
        game.enter(item, i < right);
        game.press('Athuga');
        game.next();
      });
      game.press('Til baka í valmynd');
    };
    const total = BERG_ITEMS.length;
    const card = () => game.container.querySelector('[data-level-card="berg"]')!.textContent;
    play(total - 1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    play(1);
    expect(card()).toContain(`${total - 1} af ${total} rétt`);
    expect(saved()?.results.berg).toEqual({ correct: total - 1, total });
    expect(game.text()).toContain('1 af 5 hlutum lokið');
  });

  it('has the crystal right before the part it prepares for', () => {
    const cards = [...open().container.querySelectorAll('[data-level-card]')];
    const ids = cards.map((card) => card.getAttribute('data-level-card'));
    expect(ids.indexOf('klukkan')).toBe(ids.indexOf('berg') - 1);
  });
});
