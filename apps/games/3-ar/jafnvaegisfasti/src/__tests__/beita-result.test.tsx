/**
 * Part 3 is a counted section (`docs/game-ux-standard.md`): three steps to a
 * problem, each checked with Athuga, one result at the end, `N af M rétt`.
 *
 * Until December 2026 the direction was graded as it was tapped, a wrong x
 * could be passed with a link that showed it, the five per cent question was
 * graded as it was tapped, and nothing was counted: the section ended in
 * "Ljúka" and the menu said only that it had been opened to its end.
 *
 * A problem counts when every step was right. The direction and the five per
 * cent question are one of two, so neither has a second try; x has one, and a
 * right second try counts as anywhere else.
 */

import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BEITA_PROBLEMS, BEITA_ROUNDS } from '../data/problems';
import { clockPastNextGuard } from './next-guard-clock';
import {
  BACKWARD,
  checkExtent,
  checkRule,
  checkWay,
  FORWARD,
  onward,
  openBeitaProblem,
  panelText,
  playBeitaProblem,
  position,
  press,
  RULE_YES,
  wayOf,
} from './play';

clockPastNextGuard();

afterEach(() => {
  cleanup();
  // Which amounts the next run has is remembered in the browser.
  localStorage.clear();
});

const TOTAL = BEITA_PROBLEMS.length;
const first = BEITA_PROBLEMS[0];
const wrongWay = wayOf(first) === FORWARD ? BACKWARD : FORWARD;
const panels = () => document.querySelectorAll('.feedback-panel').length;

/** Every problem after the first, right, through to the result. */
function playTheRest(problems = BEITA_PROBLEMS) {
  onward();
  for (const problem of problems.slice(1)) {
    playBeitaProblem(problem);
    onward();
  }
}

describe('Part 3 as one counted section', () => {
  it('opens on a problem with all three steps', () => {
    // What the tests below take for granted about the first problem.
    openBeitaProblem(0);
    checkWay(wayOf(first));
    checkExtent(first);
    expect(screen.getByRole('radio', { name: RULE_YES })).toBeTruthy();
  });

  it('ends in one result, recorded as it opens', () => {
    const onComplete = vi.fn();
    openBeitaProblem(0, onComplete);
    expect(position()).toBe(`1/${TOTAL}`);
    BEITA_PROBLEMS.forEach((problem, i) => {
      playBeitaProblem(problem);
      const last = i + 1 === TOTAL;
      expect(screen.queryByRole('button', { name: last ? 'Næsta' : 'Sjá niðurstöður' })).toBeNull();
      expect(onComplete).not.toHaveBeenCalled();
      press(last ? 'Sjá niðurstöður' : 'Næsta');
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(TOTAL, TOTAL);
    expect(screen.getByRole('heading', { level: 1, name: '3. Reikna með ICE-töflu' })).toBeTruthy();
    expect(document.body.textContent).toContain(`${TOTAL} af ${TOTAL} rétt`);
    expect(screen.getByRole('button', { name: 'Til baka í valmynd' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Æfa aftur' })).toBeTruthy();
  });

  it('shows one verdict at a time, the newest', () => {
    openBeitaProblem(0);
    expect(panels()).toBe(0);
    checkWay(wayOf(first));
    expect(panels()).toBe(1);
    expect(panelText()).toContain('Q = ');
    checkExtent(first, Math.abs(first.result.extent) * 7);
    expect(panels()).toBe(1);
    expect(panelText()).toContain('Rangt');
    // Why the reaction runs that way stays on screen, as a plain line.
    expect(document.body.textContent).toContain('Breytingarnar í töflunni fylgja stuðlunum.');
    press('Reyna aftur');
    expect(panels()).toBe(0);
    checkExtent(first);
    expect(panels()).toBe(1);
    expect(panelText()).toContain('Rétt!');
    checkRule(first);
    expect(panels()).toBe(1);
    expect(panelText()).toContain('Stærsta breytingin');
    expect(document.body.textContent).toContain('x = ');
  });

  it('does not count a problem whose direction was wrong, and gives it no second try', () => {
    const onComplete = vi.fn();
    openBeitaProblem(0, onComplete);
    checkWay(wrongWay);
    expect(panelText()).toContain('Rangt');
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    checkExtent(first);
    checkRule(first);
    playTheRest();
    expect(onComplete).toHaveBeenCalledWith(TOTAL - 1, TOTAL);
    expect(document.body.textContent).toContain(`${TOTAL - 1} af ${TOTAL} rétt`);
  });

  it('holds a wrong x until it is put right or printed, with no way round it', () => {
    openBeitaProblem(0);
    checkWay(wayOf(first));
    checkExtent(first, Math.abs(first.result.extent) * 7);
    expect(panelText()).toContain('Rangt');
    expect(panelText()).not.toContain('Rétt svar');
    // The five per cent question is about this x, so it waits for it.
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ })).toBeNull();
    expect(screen.queryByRole('radio', { name: RULE_YES })).toBeNull();
  });

  it('counts a right x on the second try', () => {
    const onComplete = vi.fn();
    openBeitaProblem(0, onComplete);
    checkWay(wayOf(first));
    checkExtent(first, Math.abs(first.result.extent) * 7);
    press('Reyna aftur');
    // What was typed is kept for the student to correct.
    expect((screen.getByLabelText('Tala') as HTMLInputElement).value).not.toBe('');
    checkExtent(first);
    expect(panelText()).toContain('Rétt!');
    checkRule(first);
    playTheRest();
    expect(onComplete).toHaveBeenCalledWith(TOTAL, TOTAL);
  });

  it('prints x after a second wrong try, goes on to the rule, and does not count the problem', () => {
    const onComplete = vi.fn();
    openBeitaProblem(0, onComplete);
    checkWay(wayOf(first));
    checkExtent(first, Math.abs(first.result.extent) * 7);
    press('Reyna aftur');
    press('Athuga');
    expect(panelText()).toContain('Rangt');
    expect(panelText()).toContain('Rétt svar: x =');
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    checkRule(first);
    expect(panelText()).toContain('Rétt!');
    playTheRest();
    expect(onComplete).toHaveBeenCalledWith(TOTAL - 1, TOTAL);
  });

  it('does not count a wrong answer to the five per cent question, and gives it no second try', () => {
    const onComplete = vi.fn();
    openBeitaProblem(0, onComplete);
    checkWay(wayOf(first));
    checkExtent(first);
    checkRule(first, false);
    expect(panelText()).toContain('Rangt');
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    playTheRest();
    expect(onComplete).toHaveBeenCalledWith(TOTAL - 1, TOTAL);
  });

  it('starts again from the first problem on "Æfa aftur", with other amounts', () => {
    const [, second] = BEITA_ROUNDS;
    const onComplete = vi.fn();
    openBeitaProblem(TOTAL - 1, onComplete);
    playBeitaProblem(BEITA_PROBLEMS[TOTAL - 1]);
    press('Sjá niðurstöður');
    press('Æfa aftur');
    expect(position()).toBe(`1/${TOTAL}`);
    expect(panels()).toBe(0);
    expect(
      screen.getAllByRole('radio').every((r) => r.getAttribute('aria-checked') === 'false')
    ).toBe(true);
    // The count starts again too.
    checkWay(wayOf(second[0]) === FORWARD ? BACKWARD : FORWARD);
    checkExtent(second[0]);
    checkRule(second[0]);
    playTheRest(second);
    expect(onComplete).toHaveBeenLastCalledWith(TOTAL - 1, TOTAL);
  });
});
