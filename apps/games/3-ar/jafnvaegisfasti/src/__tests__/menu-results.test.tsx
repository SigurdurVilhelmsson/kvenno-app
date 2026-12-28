/**
 * What the menu says about each section, and which screens carry the game's
 * header (`docs/game-ux-standard.md`).
 *
 * Parts 2 and 3 are counted, so their cards say `N af M rétt` and keep the
 * best count. Kanna and part 1 cannot end wrong, so theirs say `Lokið`.
 * Progress saved before the counts were kept names the sections finished and
 * no count; those cards say `Lokið` too, since no count is known.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import App from '../App';
import { AEFA_TOTAL } from '../components/AefaScreen';
import { BEITA_PROBLEMS } from '../data/problems';
import { clockPastNextGuard } from './next-guard-clock';
import {
  BACKWARD,
  checkExtent,
  checkRule,
  checkWay,
  FORWARD,
  onward,
  OTHER_MIXTURES,
  playAefaRight,
  playBeitaProblem,
  playKannaToMixtures,
  press,
  wayOf,
} from './play';

clockPastNextGuard();

const KEY = 'jafnvaegisfasti-progress';
const TOTAL = BEITA_PROBLEMS.length;

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const card = (phase: string) =>
  document.querySelector<HTMLElement>(`[data-phase-card="${phase}"]`)!;
const open = (phase: string) => fireEvent.click(card(phase));
const saved = () => JSON.parse(localStorage.getItem(KEY) ?? '{}');

/** Part 3 played through, the first problem's direction wrong when `slip` is set. */
function playBeita(slip = false) {
  const first = BEITA_PROBLEMS[0];
  if (slip) {
    checkWay(wayOf(first) === FORWARD ? BACKWARD : FORWARD);
    checkExtent(first);
    checkRule(first);
  } else playBeitaProblem(first);
  onward();
  for (const problem of BEITA_PROBLEMS.slice(1)) {
    playBeitaProblem(problem);
    onward();
  }
}

describe('the menu', () => {
  it('says nothing about a section not yet finished', () => {
    render(<App />);
    for (const phase of ['kanna', 'skilja', 'aefa', 'beita']) {
      expect(card(phase).textContent).not.toMatch(/Lokið|rétt/);
    }
  });

  it('shows part 3’s count once its result has opened', () => {
    render(<App />);
    open('beita');
    playBeita(true);
    // Recorded as the result opens, not when the student leaves it.
    expect(saved().results.beita).toEqual({ correct: TOTAL - 1, total: TOTAL });
    press('Til baka í valmynd');
    expect(card('beita').textContent).toContain(`${TOTAL - 1} af ${TOTAL} rétt`);
    expect(card('aefa').textContent).not.toMatch(/Lokið|rétt/);
  });

  it('shows part 2’s count over all four tasks', () => {
    render(<App />);
    open('aefa');
    playAefaRight();
    press('Til baka í valmynd');
    expect(card('aefa').textContent).toContain(`${AEFA_TOTAL} af ${AEFA_TOTAL} rétt`);
  });

  it('keeps the best count when a later round goes worse', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        completed: ['beita'],
        results: { beita: { correct: TOTAL, total: TOTAL } },
      })
    );
    render(<App />);
    expect(card('beita').textContent).toContain(`${TOTAL} af ${TOTAL} rétt`);
    open('beita');
    playBeita(true);
    // The round's own count is on its result screen.
    expect(document.body.textContent).toContain(`${TOTAL - 1} af ${TOTAL} rétt`);
    press('Til baka í valmynd');
    expect(card('beita').textContent).toContain(`${TOTAL} af ${TOTAL} rétt`);
  });

  it('takes a better count over a worse one', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        completed: ['beita'],
        results: { beita: { correct: 1, total: TOTAL } },
      })
    );
    render(<App />);
    open('beita');
    playBeita();
    press('Til baka í valmynd');
    expect(card('beita').textContent).toContain(`${TOTAL} af ${TOTAL} rétt`);
  });

  it('says Lokið for a section finished before the counts were kept', () => {
    localStorage.setItem(KEY, JSON.stringify({ completed: ['kanna', 'skilja', 'aefa'] }));
    render(<App />);
    expect(card('aefa').textContent).toContain('Lokið');
    expect(card('aefa').textContent).not.toContain('rétt');
    expect(card('kanna').textContent).toContain('Lokið');
    expect(card('beita').textContent).not.toMatch(/Lokið|rétt/);
  });

  it('marks Kanna and part 1 done as the student goes on from each', () => {
    render(<App />);
    open('kanna');
    playKannaToMixtures();
    for (const name of OTHER_MIXTURES) press(name);
    press('Áfram');
    // Straight on to part 1, as the button says.
    expect(screen.getByRole('heading', { level: 1, name: '1. Stæðan fyrir K' })).toBeTruthy();
    for (let step = 0; step < 5; step += 1) press('Áfram');
    press('Byrja');
    expect(
      screen.getByRole('heading', { level: 1, name: '2. Kc, Kp og hvarfstuðullinn Q' })
    ).toBeTruthy();
    press('← Til baka');
    expect(card('kanna').textContent).toContain('Lokið');
    expect(card('skilja').textContent).toContain('Lokið');
    expect(card('aefa').textContent).not.toMatch(/Lokið|rétt/);
  });
});

describe('the game’s header', () => {
  it('stands on the menu only: a section opens with its own bar', () => {
    render(<App />);
    expect(document.querySelector('header')).not.toBeNull();
    for (const [phase, title] of [
      ['kanna', 'Kanna'],
      ['skilja', '1. Stæðan fyrir K'],
      ['aefa', '2. Kc, Kp og hvarfstuðullinn Q'],
      ['beita', '3. Reikna með ICE-töflu'],
    ]) {
      open(phase);
      expect(document.querySelector('header'), `${title} carries the game header`).toBeNull();
      expect(screen.getByRole('heading', { level: 1, name: title })).toBeTruthy();
      press('← Til baka');
      expect(document.querySelector('header')).not.toBeNull();
    }
    fireEvent.click(screen.getByRole('button', { name: /Nærmynd/ }));
    expect(document.querySelector('header')).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: 'Nærmynd' })).toBeTruthy();
  });
});
