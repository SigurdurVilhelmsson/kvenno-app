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
 * - **Icelandic reasoning.** The steps under «Hvað gerist eftir álagið?» were
 *   once English strings inside the Icelandic screen.
 * - **ΔH as the rest of the game prints it**: decimal comma, `kJ/mól`, and no
 *   útvermið/innvermið label on a ΔH of exactly zero.
 * - **One verdict, in the shared panel**, which prints `Rétt!` or `Rangt`
 *   itself: the reason under it does not say so again.
 */

/** Words that only an English sentence would contain. */
const ENGLISH =
  /\b(the|system|shifts?|stress|reactants?|products?|molecules?|favou?red|pressure|increased?|decreased?|catalyst|equilibrium|reaction|moles|heat|energy|temperature|faster|same|side)\b/i;

/** Anything that reads as a running score or streak (`hitastig` is temperature). */
const SCORE_TEXT = /Stig:|\d stig|í röð|Flest rétt í röð|🔥|Heildarstig/;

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
      expect(screen.getByText('Q borið saman við K')).toBeTruthy();
      expect(coloured()).toEqual([]);
      cleanup();
    }
    expect([...directions].sort()).toEqual(['left', 'right']);
  });

  it('is read before Næsta in one column', () => {
    openLearningOn(0);
    answer(chooseStress(0), true);
    const reading = screen.getByText('Hvað gerist eftir álagið?');
    const next = screen.getByRole('button', { name: 'Næsta' });
    expect(reading.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('gives the steps of the shift in Icelandic, in order', () => {
    openLearningOn(0);
    answer(chooseStress(0), true);

    const heading = screen.getByText('Hvað gerist eftir álagið?');
    const items = [...heading.parentElement!.querySelectorAll('ol > li')].map(
      (li) => li.textContent
    );
    expect(items).toHaveLength(3);
    for (const item of items) expect(item).not.toMatch(ENGLISH);
  });

  it('the strategy hint for cooling does not speak of added heat', () => {
    openLearningOn(0);
    press('Lækka hitastig');
    // The first hint is what to look at, the second the rule.
    press('Vísbending');
    press('Vísbending');
    const text = document.body.textContent ?? '';
    expect(text).toContain('Við kælingu hliðrast kerfið í þá átt sem gefur frá sér varma.');
    expect(text).not.toContain('Við hitun');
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
    expect(screen.getByText(/ΔH = −91,8 kJ\/mól \(útvermið\)$/)).toBeTruthy();
  });

  // Acetic acid's dissociation is stored twice, as +5 and as 0, and neither has a source.
  it.each([8, 9, 24, 27])('shows no ΔH on system %i, where no change of heat is offered', (id) => {
    const index = equilibria.findIndex((e) => e.id === id);
    expect(equilibria[index].possibleStresses.some((s) => /temp/.test(s.type))).toBe(false);
    openLearningOn(index);
    expect(document.body.textContent).not.toMatch(/ΔH|útvermið|innvermið|[▲▼]/);
  });
});
