import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from '../App';
import { equilibria } from '../data/equilibria';
import { getStressDescriptionIs } from '../utils/le-chatelier';
import {
  advance,
  answer,
  challengeStress,
  chooseStress,
  HINT_GAVE_ANSWER,
  LAST_HINT,
  LEARNING_KEY,
  openChallenge,
  openLearning,
  pick,
  playSetup,
  press,
  savedProblems,
  seedProblems,
} from './play';

/**
 * Points and streaks belong to Keppnishamur only (mobile-pass decision 1 (b), ruled
 * platform-wide). Æfingahamur counts instead, and since 2026-12-22 on the shared design:
 * a run is ten questions, shows where it is in the bar and ends in `N af 10 rétt`, which the
 * menu keeps (the best run). A run left before its result screen records nothing.
 *
 * What counts: a right answer, on the first try or the second, unless the game had given it.
 * The first three hints never change the count (mobile-pass decision 2); the fourth states
 * the answer, so an answer checked with it open is not counted (Item 1 as applied, call 3,
 * Siggi 2026-10-23). A second wrong try prints the answer and counts nothing.
 *
 * Each counted right answer is a finished problem, and five open Keppnishamur, as its card
 * promises (mobile-pass decision 101 (a), ruled 2026-10-23).
 */

/** Anything that reads as a running score or streak. */
const SCORE_TEXT = /Stig:|\d stig|í röð|Besta röð|🔥|Heildarstig/;

const position = () => screen.getByLabelText(/^\d+ af 10$/).textContent;

playSetup();

describe('Æfingahamur', () => {
  it('is a run of ten questions, counted by the rule, ending in N af 10 rétt', () => {
    openLearning();
    const text = () => document.querySelector('main')!.textContent ?? '';

    // 1: right. Counts.
    expect(position()).toBe('1/10');
    answer(chooseStress(0), true);
    expect(savedProblems()).toBe(1);
    expect(text()).not.toMatch(SCORE_TEXT);

    // 2: another stress on the same equilibrium, wrong, and left with Næsta.
    const first = equilibria[0];
    press('Prófa annað álag');
    expect(position()).toBe('2/10');
    // The stress already asked is not offered again.
    expect(
      screen.queryByRole('button', { name: getStressDescriptionIs(first.possibleStresses[0]) })
    ).toBeNull();
    answer(chooseStress(1), false);
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    press('Næsta');
    expect(savedProblems()).toBe(1);

    // 3: wrong, then right on the second try. Counts.
    expect(position()).toBe('3/10');
    const third = chooseStress(0);
    answer(third, false);
    press('Reyna aftur');
    answer(third, true);
    expect(savedProblems()).toBe(2);
    press('Næsta');

    // 4: wrong twice. The answer is printed and nothing is counted.
    const fourth = chooseStress(0);
    answer(fourth, false);
    press('Reyna aftur');
    pick(fourth, false, true);
    press('Athuga');
    expect(text()).toMatch(/Rétt svar:/);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(savedProblems()).toBe(2);
    press('Næsta');

    // 5: right after the first three hints. Counts: those never change the count.
    const fifth = chooseStress(0);
    for (let n = 0; n < 3; n++) press('Vísbending');
    expect(text()).not.toMatch(/Rétt svar:/);
    answer(fifth, true);
    expect(screen.queryByText(new RegExp(HINT_GAVE_ANSWER))).toBeNull();
    expect(savedProblems()).toBe(3);
    press('Næsta');

    // 6: right with the fourth hint open, which states the answer. Not counted, and the
    // verdict says why.
    const sixth = chooseStress(0);
    for (let n = 0; n < 3; n++) press('Vísbending');
    // The button for the fourth says what it shows and what that costs, before it opens
    // (Siggi, 2026-12-24).
    expect(screen.queryByRole('button', { name: 'Vísbending' })).toBeNull();
    expect(text()).not.toMatch(/Rétt svar:/);
    press(LAST_HINT);
    expect(text()).toMatch(/Rétt svar:/);
    expect(screen.queryByRole('button', { name: LAST_HINT })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Vísbending' })).toBeNull();
    answer(sixth, true);
    expect(text()).toContain(HINT_GAVE_ANSWER);
    expect(savedProblems()).toBe(3);
    press('Næsta');

    // 7 to 10: right. The hints closed with the new question.
    for (let n = 7; n <= 10; n++) {
      expect(position()).toBe(`${n}/10`);
      answer(chooseStress(0), true);
      expect(text()).not.toContain(HINT_GAVE_ANSWER);
      if (n < 10) press('Næsta');
    }
    // The last question has no other stress to try, only the way to the result.
    expect(screen.queryByRole('button', { name: 'Prófa annað álag' })).toBeNull();
    press('Sjá niðurstöður');
    advance(300);

    expect(screen.getByRole('heading', { name: 'Æfingahamur' })).toBeTruthy();
    expect(screen.getByText('7 af 10 rétt')).toBeTruthy();
    expect(text()).not.toMatch(SCORE_TEXT);

    press('Til baka í valmynd');
    advance(300);
    expect(screen.getByText('✓ 7 af 10 rétt')).toBeTruthy();
    expect(screen.getByText(/Verkefni kláruð: 7/)).toBeTruthy();
    expect(savedProblems()).toBe(7);
  });

  it('five right answers open Keppnishamur, as its card promises', () => {
    openLearning();
    for (let i = 0; i < 5; i++) {
      answer(chooseStress(0), true);
      press('Næsta');
    }
    press(/Til baka/);
    advance(300);

    expect(screen.getByText(/Verkefni kláruð: 5/)).toBeTruthy();
    const challenge = screen.getByRole('button', { name: /Keppnishamur/ });
    expect(challenge.hasAttribute('disabled')).toBe(false);
    press(/Keppnishamur/);
    advance(300);
    expect(screen.getByText('Stig: 0')).toBeTruthy();
  });

  it('a run left before its result records no result, and keeps its finished problems', () => {
    openLearning();
    answer(chooseStress(0), true);
    press(/Til baka/);
    advance(300);

    expect(screen.queryByText(/af 10 rétt/)).toBeNull();
    expect(JSON.parse(localStorage.getItem(LEARNING_KEY) ?? '{}').total).toBeUndefined();
    expect(screen.getByText(/Verkefni kláruð: 1/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Keppnishamur/ }).hasAttribute('disabled')).toBe(
      true
    );
    expect(screen.getByText(/\(4 eftir\)/)).toBeTruthy();
  });

  it('shows no run on the menu before one is played', () => {
    render(<App />);
    expect(screen.queryByText(/af 10 rétt/)).toBeNull();
    expect(screen.queryByText('✓ Lokið')).toBeNull();
  });

  it('a sitting saved before the runs had ten questions shows as Lokið', () => {
    localStorage.setItem(LEARNING_KEY, JSON.stringify({ correct: 2, total: 3 }));
    render(<App />);
    expect(screen.getByText('✓ Lokið')).toBeTruthy();
    expect(screen.queryByText(/2 af 3/)).toBeNull();
  });

  it('keeps the best run', () => {
    localStorage.setItem(LEARNING_KEY, JSON.stringify({ correct: 9, total: 10 }));
    openLearning();
    for (let n = 1; n <= 10; n++) {
      answer(chooseStress(0), n <= 2);
      press(n < 10 ? 'Næsta' : 'Sjá niðurstöður');
    }
    advance(300);
    expect(screen.getByText('2 af 10 rétt')).toBeTruthy();
    press('Til baka í valmynd');
    advance(300);
    expect(screen.getByText('✓ 9 af 10 rétt')).toBeTruthy();
  });

  it('Æfa aftur starts a new run at 1/10 with nothing counted', () => {
    openLearning();
    for (let n = 1; n <= 10; n++) {
      answer(chooseStress(0), true);
      press(n < 10 ? 'Næsta' : 'Sjá niðurstöður');
    }
    advance(300);
    expect(screen.getByText('10 af 10 rétt')).toBeTruthy();
    press('Æfa aftur');
    advance(300);
    expect(position()).toBe('1/10');
    for (let n = 1; n <= 10; n++) {
      answer(chooseStress(0), false);
      press(n < 10 ? 'Næsta' : 'Sjá niðurstöður');
    }
    advance(300);
    expect(screen.getByText('0 af 10 rétt')).toBeTruthy();
  });
});

describe('Keppnishamur', () => {
  it('keeps its points', () => {
    openChallenge();
    expect(screen.getByText('Stig: 0')).toBeTruthy();
    answer(challengeStress(), true);
    expect(document.querySelector('.feedback-panel')?.textContent).toMatch(/\+\d+ stig/);
    expect(screen.getByText(/^Stig: [1-9]\d*$/)).toBeTruthy();
  });

  it('is locked until five problems are finished', () => {
    seedProblems(4);
    render(<App />);
    expect(screen.getByRole('button', { name: /Keppnishamur/ }).hasAttribute('disabled')).toBe(
      true
    );
    expect(screen.getByText(/\(1 eftir\)/)).toBeTruthy();
  });

  // Siggi, 2026-12-23: the practice mode has one name in every Year 3 game, and the lock
  // names it as the card above it does. `hamur` is `ham` in the dative (BÍN).
  it('names the practice mode as its card does', () => {
    render(<App />);
    expect(screen.getByRole('button', { name: /^Æfingahamur/ })).toBeTruthy();
    expect(
      screen.getByText('Opnast þegar þú hefur klárað 5 verkefni í æfingaham (5 eftir).')
    ).toBeTruthy();
  });
});
