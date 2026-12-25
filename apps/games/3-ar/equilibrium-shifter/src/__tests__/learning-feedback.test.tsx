import { cleanup, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { equilibria } from '../data/equilibria';
import { calculateShift } from '../utils/le-chatelier';
import { answer, chooseStress, LAST_HINT, onScreen, openLearning, playSetup, press } from './play';

/**
 * What Æfingahamur shows once a student has answered.
 *
 * - **No points and no streak.** The platform rule is no scoring during
 *   learning, and the menu card itself promises Æfingahamur none; points,
 *   streaks and a speed bonus are what Keppnishamur's card lists.
 * - **Icelandic reasoning.** The «Rökstuðningur» list and the
 *   «Sameindasjónarhorn» line were English strings inside the Icelandic
 *   screen.
 * - **ΔH as the rest of the game prints it**: decimal comma, `kJ/mól`, and no
 *   útvermið/innvermið label on a ΔH of exactly zero.
 * - **One verdict, in the shared panel**, which prints `Rétt!` or `Rangt`
 *   itself: the reason under it does not say so again.
 */

/** Words that only an English sentence would contain. */
const ENGLISH =
  /\b(the|system|shifts?|stress|reactants?|products?|molecules?|favou?red|pressure|increased?|decreased?|catalyst|equilibrium|reaction|moles|heat|energy|temperature|faster|same|side)\b/i;

/** Anything that reads as a running score or streak (`hitastig` is temperature). */
const SCORE_TEXT = /Stig:|\d stig|í röð|Besta röð|🔥|Heildarstig/;

playSetup();

/** The run's first equilibrium is the one at `index` in the data. */
function openLearningOn(index: number) {
  vi.spyOn(Math, 'random').mockReturnValue((index + 0.5) / equilibria.length);
  openLearning();
  expect(onScreen()).toBe(equilibria[index]);
}

describe('Æfingahamur feedback', () => {
  it('shows no points and no streak, before or after a correct answer', () => {
    openLearningOn(0);
    const text = () => document.querySelector('main')!.textContent ?? '';
    expect(text()).not.toMatch(SCORE_TEXT);

    answer(chooseStress(0), true);
    expect(text()).not.toMatch(SCORE_TEXT);
    expect(screen.queryByRole('timer')).toBeNull();
  });

  it('says Rétt! once, in the verdict panel', () => {
    openLearningOn(0);
    answer(chooseStress(0), true);
    const panel = document.querySelector('.feedback-panel')!.textContent ?? '';
    expect(panel.match(/Rétt!/g)).toHaveLength(1);
    expect(document.querySelectorAll('.feedback-panel')).toHaveLength(1);
  });

  it('keeps green and red for the verdict panel, whichever way the equilibrium shifts', () => {
    // The Q against K panel wrote a shift to the right in green and one to the left in red,
    // so a right answer could stand over a red conclusion.
    const coloured = () =>
      [...document.querySelectorAll('main *')].filter(
        (el) =>
          !el.closest('.feedback-panel') &&
          /(^|\s)(text|bg|border|from|to)-(green|red|emerald|rose)-/.test(
            typeof el.className === 'string' ? el.className : ''
          )
      );
    const directions = new Set<string>();
    for (const i of [0, 1]) {
      openLearningOn(0);
      const stress = chooseStress(i);
      directions.add(calculateShift(onScreen(), stress).direction);
      answer(stress, true);
      expect(screen.getByText('Niðurstaða')).toBeTruthy();
      expect(coloured()).toEqual([]);
      cleanup();
    }
    expect([...directions].sort()).toEqual(['left', 'right']);
  });

  it('is read before Næsta in one column', () => {
    openLearningOn(0);
    answer(chooseStress(0), true);
    const reading = screen.getByText('Rökstuðningur:');
    const next = screen.getByRole('button', { name: 'Næsta' });
    expect(reading.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('gives its reasoning and the molecular view in Icelandic', () => {
    openLearningOn(0);
    answer(chooseStress(0), true);

    const heading = screen.getByText('Rökstuðningur:');
    const items = [...heading.parentElement!.querySelectorAll('li')].map((li) => li.textContent);
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) expect(item).not.toMatch(ENGLISH);

    const view = screen.getByText('Sameindasjónarhorn:').nextElementSibling?.textContent ?? '';
    expect(view.length).toBeGreaterThan(0);
    expect(view).not.toMatch(ENGLISH);
  });

  it('the strategy hint for cooling does not speak of added heat', () => {
    openLearningOn(0);
    press('Lækka hitastig');
    // Tier 1 is the topic, tier 2 the strategy.
    press('Vísbending');
    press('Vísbending');
    const text = document.body.textContent ?? '';
    expect(text).toMatch(/„myndar" varma í stað þess sem var tekinn burt/);
    expect(text).not.toMatch(/viðbætt/);
  });

  it('opens the hints one at a time, and the button goes with the last', () => {
    openLearningOn(0);
    chooseStress(0);
    const shown = () => document.querySelectorAll('main p').length;
    const before = shown();
    for (let n = 1; n <= 3; n++) {
      press('Vísbending');
      expect(shown()).toBe(before + n);
    }
    // The fourth names the direction, so its button says so and what that costs.
    expect(screen.queryByRole('button', { name: 'Vísbending' })).toBeNull();
    press(LAST_HINT);
    expect(shown()).toBe(before + 4);
    expect(screen.queryByRole('button', { name: LAST_HINT })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Vísbending' })).toBeNull();
  });

  it('prints ΔH with a decimal comma and kJ/mól', () => {
    const haber = equilibria.findIndex((e) => e.thermodynamics.deltaH === -91.8);
    openLearningOn(haber);
    expect(screen.getByText(/ΔH = −91,8 kJ\/mól \(Útvermið\)$/)).toBeTruthy();
  });

  it('does not call a ΔH of zero útvermið', () => {
    const zero = equilibria.findIndex((e) => e.thermodynamics.deltaH === 0);
    expect(zero).toBeGreaterThanOrEqual(0);
    openLearningOn(zero);
    const pill = screen.getByText(/^ΔH = 0 kJ\/mól/);
    expect(pill.textContent).toBe('ΔH = 0 kJ/mól');
    expect(document.body.textContent).not.toMatch(/Útvermið|Innvermið|Varmalosandi|Varmabindandi/);
  });
});
