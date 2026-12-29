import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { calculateShift } from '../utils/le-chatelier';
import {
  advance,
  answer,
  challengeStress,
  LABEL,
  onScreen,
  openChallenge,
  pick,
  playSetup,
  press,
  savedProblems,
} from './play';

/**
 * Keppnishamur on the shared design (2026-12-22): ten questions, the game's own stress on
 * each, twenty seconds, one try, the answer printed with the verdict, and points and a
 * streak that belong to the round.
 *
 * It used to grade on the tap of an answer and move on by itself six seconds later (three
 * after the clock ran out), with a button to move on at once. A screen that changes by
 * itself is an interface of its own, and it went wrong three ways before it was fixed. Now
 * an answer is picked and checked with `Athuga`, the clock stops while the verdict shows,
 * and only `Næsta` moves on.
 *
 * Also held here: the points a right answer shows are the points added to the score, and a
 * round saves every right answer as a finished problem when its result opens.
 */

const position = () => screen.getByLabelText(/^\d+ af 10$/).textContent;
const clock = () => screen.getByRole('timer').textContent;
const verdict = () => document.querySelector('.feedback-panel')?.textContent ?? '';
/** The clock ticks once a second, each tick scheduled by the render after the last. */
const seconds = (n: number) => {
  for (let s = 0; s < n; s++) advance(1000);
};

playSetup();

describe('Keppnishamur', () => {
  it('grades on Athuga, not on the pick', () => {
    openChallenge();
    const stress = challengeStress();
    expect(screen.getByRole('button', { name: 'Athuga' }).hasAttribute('disabled')).toBe(true);

    pick(stress, false);
    expect(document.querySelector('.feedback-panel')).toBeNull();
    // The pick can be changed until it is checked.
    pick(stress, true);
    expect(document.querySelector('.feedback-panel')).toBeNull();

    press('Athuga');
    expect(verdict()).toMatch(/Rétt!/);
  });

  it('has one try: a wrong answer prints the right one and offers no second', () => {
    openChallenge();
    const stress = challengeStress();
    const direction = calculateShift(onScreen(), stress).direction;
    answer(stress, false);
    expect(verdict()).toMatch(/Rangt/);
    expect(verdict()).toMatch(/Rétt svar:/);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Vísbending' })).toBeNull();
    // The answers are closed.
    expect(screen.getByRole('radio', { name: LABEL[direction] }).hasAttribute('disabled')).toBe(
      true
    );
  });

  it('nothing moves on by itself, and the clock stops while a verdict shows', () => {
    openChallenge();
    seconds(3);
    expect(clock()).toContain('17 s');

    answer(challengeStress(), true);
    advance(30000);
    expect(position()).toBe('1/10');
    expect(clock()).toContain('17 s');
    expect(verdict()).toMatch(/Rétt!/);

    // The next question gets a full clock.
    press('Næsta');
    expect(position()).toBe('2/10');
    expect(clock()).toContain('20 s');
    seconds(1);
    expect(clock()).toContain('19 s');
  });

  it('running out of time is a wrong answer that says so, and waits for Næsta', () => {
    openChallenge();
    seconds(21);

    expect(verdict()).toMatch(/Rangt/);
    expect(verdict()).toMatch(/Tíminn rann út\. Rétt svar:/);
    advance(30000);
    expect(position()).toBe('1/10');

    press('Næsta');
    expect(position()).toBe('2/10');
    // The next question is not timed out with it.
    expect(document.querySelector('.feedback-panel')).toBeNull();
  });

  it('leaving for the menu stops the clock, and nothing fires into Æfingahamur', () => {
    openChallenge();
    press(/Til baka/);
    advance(300);

    press(/Æfingahamur/);
    advance(300);
    expect(screen.getByText('Hvaða álag viltu setja á kerfið?')).toBeTruthy();
    advance(30000);
    expect(screen.getByText('Hvaða álag viltu setja á kerfið?')).toBeTruthy();
    expect(document.querySelector('.feedback-panel')).toBeNull();
    expect(screen.queryByRole('timer')).toBeNull();
  });

  it('a round asks ten questions, and saves and shows the points it added', () => {
    openChallenge();
    expect(savedProblems()).toBe(5);

    let total = 0;
    for (let n = 1; n <= 10; n++) {
      expect(position()).toBe(`${n}/10`);
      answer(challengeStress(), true);
      const earned = Number(verdict().match(/\+(\d+) stig/)?.[1]);
      expect(earned).toBeGreaterThan(0);
      total += earned;
      // What the verdict says was added is what the score shows.
      expect(screen.getByText(`Stig: ${total}`)).toBeTruthy();
      press(n < 10 ? 'Næsta' : 'Sjá niðurstöður');
    }
    advance(300);

    expect(screen.getByRole('heading', { name: 'Keppnishamur' })).toBeTruthy();
    expect(screen.getByText('10 af 10 rétt')).toBeTruthy();
    expect(screen.getByText(`Stig: ${total} · Flest rétt í röð: 10`)).toBeTruthy();
    // Every right answer is saved as a finished problem, the last one included.
    expect(savedProblems()).toBe(15);

    // Nothing left over fires on the result screen.
    advance(30000);
    expect(screen.getByText('10 af 10 rétt')).toBeTruthy();
    expect(savedProblems()).toBe(15);
  });

  it('a wrong answer earns nothing and ends the streak', () => {
    openChallenge();
    answer(challengeStress(), true);
    expect(screen.getByText('🔥 1 rétt í röð')).toBeTruthy();
    press('Næsta');
    const before = screen.getByText(/^Stig: \d+$/).textContent;
    answer(challengeStress(), false);
    expect(verdict()).not.toMatch(/stig/);
    expect(screen.getByText(/^Stig: \d+$/).textContent).toBe(before);
    expect(screen.queryByText(/rétt í röð/)).toBeNull();
  });

  it('shows Q against K after a wrong answer only, and the steps of the shift after both', () => {
    openChallenge();
    answer(challengeStress(), true);
    expect(screen.queryByText('Q borið saman við K')).toBeNull();
    expect(screen.getByText('Hvað gerist eftir álagið?')).toBeTruthy();
    press('Næsta');
    answer(challengeStress(), false);
    expect(screen.getByText('Q borið saman við K')).toBeTruthy();
    expect(screen.getByText('Hvað gerist eftir álagið?')).toBeTruthy();
  });

  it('Næsta stands under the verdict, with the reading below it', () => {
    // A round is played at its own pace: after a wrong answer the Q against K panel and
    // the steps are there to read, below the button and not between the verdict and it.
    openChallenge();
    answer(challengeStress(), false);
    const next = screen.getByRole('button', { name: 'Næsta' });
    const reading = screen.getByText('Q borið saman við K');
    expect(next.compareDocumentPosition(reading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('the pick is made with the answers, which are radios', () => {
    openChallenge();
    const group = screen.getByRole('radiogroup', { name: 'Hvert mun jafnvægið hliðrast?' });
    expect(group.querySelectorAll('[role="radio"]')).toHaveLength(3);
    fireEvent.click(screen.getByRole('radio', { name: LABEL.none }));
    expect(screen.getByRole('radio', { name: LABEL.none }).getAttribute('aria-checked')).toBe(
      'true'
    );
  });
});
