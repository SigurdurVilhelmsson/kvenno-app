import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  answer,
  chooseStress,
  LABEL,
  onScreen,
  openLearning,
  pick,
  playSetup,
  press,
  savedProblems,
} from './play';
import { equilibria } from '../data/equilibria';
import { methodHint } from '../utils/hints';
import { calculateShift } from '../utils/le-chatelier';

/**
 * The second try (`docs/game-ux-standard.md`). Until 2026-12-22 a tap on an answer was
 * final and the explanation, with the answer, opened at once. Now a wrong first try says how
 * to decide, without the answer, and offers `Reyna aftur` beside `Næsta`. A right second
 * try counts; a second wrong one prints the answer.
 *
 * The answer is drawn in three more places than the verdict: the side of the reaction that
 * glows, the arrows between the sides, and the third frame of the mixture. All of them wait
 * for the answer to be out, or the first verdict would give it away.
 */

const verdict = () => document.querySelector('.feedback-panel')?.textContent ?? '';
const glowing = () => document.querySelectorAll('.glowing').length;
const arrows = () => document.querySelector('.equilibrium-arrows')!.className;

playSetup();

describe('a wrong first try', () => {
  it('says how to decide and keeps the answer back, everywhere it is drawn', () => {
    openLearning();
    const eq = onScreen();
    const stress = chooseStress(0);
    const shift = calculateShift(eq, stress);
    answer(stress, false);

    expect(verdict()).toMatch(/Rangt/);
    expect(verdict()).toContain(methodHint(eq, stress));
    expect(verdict()).not.toMatch(/Rétt svar/);
    expect(verdict()).not.toContain(shift.explanationIs);
    // No explanation, no reasoning, no panel of numbers.
    expect(screen.queryByText('Hvað gerist eftir álagið?')).toBeNull();
    expect(screen.queryByText('Q borið saman við K')).toBeNull();
    // Neither side glows and the arrows stay as they were.
    expect(glowing()).toBe(0);
    expect(arrows()).not.toMatch(/shift-|no-shift/);

    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();
    expect(savedProblems()).toBe(0);
  });

  it('the first verdict never names a direction, for any stress on any equilibrium', () => {
    for (const eq of equilibria) {
      for (const stress of eq.possibleStresses) {
        expect(methodHint(eq, stress), `${eq.id} ${stress.type}`).not.toMatch(
          /hliðrast til|til hægri|til vinstri|engin hliðrun/i
        );
        expect(methodHint(eq, stress).length).toBeGreaterThan(20);
      }
    }
  });

  it('Reyna aftur clears the pick and opens the answers again', () => {
    openLearning();
    const stress = chooseStress(0);
    const wrong = pick(stress, false);
    press('Athuga');
    expect(screen.getByRole('radio', { name: LABEL[wrong] }).hasAttribute('disabled')).toBe(true);

    press('Reyna aftur');
    expect(document.querySelector('.feedback-panel')).toBeNull();
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio.getAttribute('aria-checked')).toBe('false');
      expect(radio.hasAttribute('disabled')).toBe(false);
    }
    // Nothing to check until an answer is picked again.
    expect(screen.getByRole('button', { name: 'Athuga' }).hasAttribute('disabled')).toBe(true);
  });

  it('a right second try counts, and then the explanation is read', () => {
    openLearning();
    const eq = onScreen();
    const stress = chooseStress(0);
    const shift = calculateShift(eq, stress);
    answer(stress, false);
    press('Reyna aftur');
    answer(stress, true);

    expect(verdict()).toMatch(/Rétt!/);
    expect(verdict()).toContain(shift.explanationIs);
    expect(screen.getByText('Hvað gerist eftir álagið?')).toBeTruthy();
    expect(savedProblems()).toBe(1);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    if (shift.direction !== 'none') expect(glowing()).toBe(1);
  });

  it('a second wrong try prints the answer and leaves Næsta alone', () => {
    openLearning();
    const eq = onScreen();
    const stress = chooseStress(0);
    const shift = calculateShift(eq, stress);
    answer(stress, false);
    press('Reyna aftur');
    pick(stress, false, true);
    press('Athuga');

    expect(verdict()).toMatch(/Rangt/);
    expect(verdict()).toMatch(/Rétt svar: (til vinstri ←|til hægri →|engin hliðrun ⇌)\./);
    expect(verdict()).toContain(shift.explanationIs);
    expect(screen.getByText('Q borið saman við K')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();
    expect(savedProblems()).toBe(0);
  });
});

describe('a double tap', () => {
  it('on Reyna aftur does not spend the second try', async () => {
    const { vi } = await import('vitest');
    openLearning();
    const stress = chooseStress(0);
    answer(stress, false);
    // A frozen clock: the second tap of a double tap arrives at once.
    const frozen = performance.now();
    vi.spyOn(performance, 'now').mockImplementation(() => frozen + 450);
    press('Reyna aftur');
    pick(stress, false, true);
    press('Athuga');
    expect(document.querySelector('.feedback-panel')).toBeNull();
  });
});
