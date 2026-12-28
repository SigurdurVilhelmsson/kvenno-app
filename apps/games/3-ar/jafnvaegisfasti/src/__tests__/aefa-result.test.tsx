/**
 * Part 2 is one counted section (`docs/game-ux-standard.md`): its four tasks share
 * one bar, every item has the practice loop's second try, and the section ends
 * in one result, `N af M rétt`.
 *
 * Until December 2026 each task kept its own "Dæmi 1 af 5", an item was graded
 * once and then showed its answer, a task ended in "Ljúka", and the menu could
 * only say that the section had been opened to its end.
 */

import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { activeProducts, activeReactants } from '@shared/engine/equilibrium';

import { AEFA_TOTAL } from '../components/AefaScreen';
import { COUPLED_PROBLEMS } from '../data/coupled';
import { DIRECTION_PROBLEMS, EXPRESSION_PROBLEMS, KP_PROBLEMS } from '../data/problems';
import { clockPastNextGuard } from './next-guard-clock';
import {
  onward,
  openAefa,
  panelText,
  pickExpression,
  playAefaRight,
  playCoupled,
  playDirection,
  playExpression,
  playKp,
  position,
  press,
  typeScientific,
} from './play';

clockPastNextGuard();

afterEach(cleanup);

const openTask = () => document.querySelector('[aria-current="step"]')?.textContent ?? '';
const first = EXPRESSION_PROBLEMS[0];

/** One species of the first expression switched on: too few, so a wrong answer. */
function pickTooFew() {
  const inK = [...activeReactants(first.reaction), ...activeProducts(first.reaction)];
  const chip = screen.getAllByRole('button', { pressed: false })[0];
  // What this takes for granted: the first species belongs in K, and is not all of it.
  expect(inK.length).toBeGreaterThan(1);
  expect(chip.textContent).toBe(`${inK[0].formula}(${inK[0].phase})`);
  fireEvent.click(chip);
}

describe('Part 2 as one counted section', () => {
  it('counts every item of the four tasks', () => {
    expect(AEFA_TOTAL).toBe(
      EXPRESSION_PROBLEMS.length +
        DIRECTION_PROBLEMS.length +
        KP_PROBLEMS.length +
        COUPLED_PROBLEMS.length
    );
  });

  it('ends in one result over all four tasks, recorded as it opens', () => {
    const onComplete = vi.fn();
    openAefa(undefined, onComplete);
    expect(position()).toBe(`1/${AEFA_TOTAL}`);
    playAefaRight();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(AEFA_TOTAL, AEFA_TOTAL);
    expect(
      screen.getByRole('heading', { level: 1, name: '2. Kc, Kp og hvarfstuðullinn Q' })
    ).toBeTruthy();
    expect(document.body.textContent).toContain(`${AEFA_TOTAL} af ${AEFA_TOTAL} rétt`);
    expect(screen.getByRole('button', { name: 'Til baka í valmynd' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Æfa aftur' })).toBeTruthy();
  });

  it('places a task opened from its chip where it stands in the section', () => {
    openAefa('Kc yfir í Kp');
    expect(position()).toBe(
      `${EXPRESSION_PROBLEMS.length + DIRECTION_PROBLEMS.length + 1}/${AEFA_TOTAL}`
    );
  });

  it('goes from a task’s last item to the next task, with no result between', () => {
    const onComplete = vi.fn();
    openAefa(undefined, onComplete);
    for (const problem of EXPRESSION_PROBLEMS.slice(0, -1)) {
      pickExpression(problem.reaction);
      press('Athuga');
      press('Næsta');
    }
    pickExpression(EXPRESSION_PROBLEMS[EXPRESSION_PROBLEMS.length - 1].reaction);
    press('Athuga');
    // The way on from a task's last item is the way on from any item.
    expect(screen.queryByRole('button', { name: 'Sjá niðurstöður' })).toBeNull();
    press('Næsta');
    expect(openTask()).toContain('Spá fyrir um stefnu');
    expect(position()).toBe(`${EXPRESSION_PROBLEMS.length + 1}/${AEFA_TOTAL}`);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('opens the result from whichever task is finished last', () => {
    // The chips let a student take the tasks out of order.
    const onComplete = vi.fn();
    openAefa('Tengd jafnvægi', onComplete);
    playCoupled();
    expect(onComplete).not.toHaveBeenCalled();
    // The first task without a result opens.
    expect(openTask()).toContain('Skrifa stæðuna');
    playExpression();
    playDirection();
    for (const problem of KP_PROBLEMS.slice(0, -1)) {
      typeScientific(problem.kp);
      press('Athuga');
      expect(screen.queryByRole('button', { name: 'Sjá niðurstöður' })).toBeNull();
      press('Næsta');
    }
    typeScientific(KP_PROBLEMS[KP_PROBLEMS.length - 1].kp);
    press('Athuga');
    expect(screen.queryByRole('button', { name: 'Næsta' })).toBeNull();
    press('Sjá niðurstöður');
    expect(onComplete).toHaveBeenCalledWith(AEFA_TOTAL, AEFA_TOTAL);
  });

  it('gives a wrong first try a reason without the answer, and counts a right second try', () => {
    const onComplete = vi.fn();
    openAefa(undefined, onComplete);
    pickTooFew();
    press('Athuga');
    expect(panelText()).toContain('Rangt');
    expect(panelText()).toContain('Það vantar efni í stæðuna');
    expect(panelText()).not.toContain('Rétt svar');
    // The expression itself is the answer, so it waits too.
    expect(document.body.textContent).not.toContain('Kc =');
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();

    press('Reyna aftur');
    expect(panelText()).toBe('');
    // What was picked is kept, so the student adds what was missing.
    expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(1);
    pickExpression(first.reaction);
    press('Athuga');
    expect(panelText()).toContain('Rétt!');
    onward();

    playExpression(1);
    playDirection();
    playKp();
    playCoupled();
    expect(onComplete).toHaveBeenCalledWith(AEFA_TOTAL, AEFA_TOTAL);
  });

  it('prints the answer after a second wrong try, and does not count the item', () => {
    const onComplete = vi.fn();
    openAefa(undefined, onComplete);
    pickTooFew();
    press('Athuga');
    press('Reyna aftur');
    press('Athuga');
    expect(panelText()).toContain('Rangt');
    expect(panelText()).toContain('Rétt svar:');
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    onward();

    playExpression(1);
    playDirection();
    playKp();
    playCoupled();
    expect(onComplete).toHaveBeenCalledWith(AEFA_TOTAL - 1, AEFA_TOTAL);
    expect(document.body.textContent).toContain(`${AEFA_TOTAL - 1} af ${AEFA_TOTAL} rétt`);
  });

  it('does not count an item passed over after one wrong try', () => {
    const onComplete = vi.fn();
    openAefa(undefined, onComplete);
    pickTooFew();
    press('Athuga');
    press('Næsta');
    playExpression(1);
    playDirection();
    playKp();
    playCoupled();
    expect(onComplete).toHaveBeenCalledWith(AEFA_TOTAL - 1, AEFA_TOTAL);
  });

  it('starts again from the first item on "Æfa aftur"', () => {
    const onComplete = vi.fn();
    openAefa(undefined, onComplete);
    playAefaRight();
    press('Æfa aftur');
    expect(position()).toBe(`1/${AEFA_TOTAL}`);
    expect(openTask()).toContain('Skrifa stæðuna');
    // No task carries the tick of the round before.
    expect(document.body.textContent).not.toContain('✓');
    expect(screen.queryAllByRole('button', { pressed: true })).toHaveLength(0);
    playAefaRight();
    expect(onComplete).toHaveBeenCalledTimes(2);
  });
});
