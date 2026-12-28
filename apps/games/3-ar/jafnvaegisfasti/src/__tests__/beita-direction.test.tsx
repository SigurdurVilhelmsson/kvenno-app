import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { BEITA_PROBLEMS, DIRECTION_PROBLEMS } from '../data/problems';
import { clockPastNextGuard } from './next-guard-clock';
import {
  BACKWARD,
  checkExtent,
  checkWay,
  choose,
  FORWARD,
  openBeitaProblem as openProblem,
  panelText,
  RULE_YES,
} from './play';

/**
 * Part 3's first step is graded, and its answer is not always forward.
 *
 * **Why this exists** (mobile-pass decision 96, ruled 2026-10-23: (a), and (b)
 * because ch. 13 has the example). Both direction buttons moved on with no
 * verdict, and all ten problems started with no products, so Q = 0 and the
 * answer was `Áfram` every time: a student could learn to press the first
 * button. Now the direction is chosen and checked with Athuga, its verdict
 * says `Rétt!` or `Rangt` with Q against K under it, and the book's Tilraun 2
 * — the water-gas mixture its worked example says runs backwards — is a part 3
 * problem, with x asked for as a size and the signs in the change column
 * turned round.
 */

// "Næsta" ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

afterEach(cleanup);

/** The change-column cell of the table row for `formula`. */
function changeOf(formula: string): string {
  const row = within(screen.getByRole('table'))
    .getAllByRole('row')
    .find((r) => r.querySelector('td')?.textContent === formula);
  expect(row, `no row for ${formula}`).toBeTruthy();
  return row!.querySelectorAll('td')[2].textContent ?? '';
}

describe('the direction step', () => {
  it('grades nothing until Athuga is pressed', () => {
    openProblem(0);
    const check = screen.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    expect(check.disabled).toBe(true);
    choose(FORWARD);
    expect(check.disabled).toBe(false);
    expect(panelText()).toBe('');
  });

  it('says Rétt! for the direction Q gives', () => {
    expect(BEITA_PROBLEMS[0].result.direction).toBe('afram');
    openProblem(0);
    checkWay(FORWARD);
    expect(panelText()).toContain('Rétt!');
    expect(panelText()).toContain('svo hvarfið gengur áfram');
  });

  it('says Rangt for the other one, says which way it goes, and still moves on', () => {
    openProblem(0);
    checkWay(BACKWARD);
    expect(panelText()).toContain('Rangt');
    expect(panelText()).toContain('svo hvarfið gengur áfram');
    expect(screen.getByLabelText('Tala')).toBeTruthy();
    // One of two: a second try would be no try.
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });
});

describe('the problem that runs backwards', () => {
  const index = BEITA_PROBLEMS.findIndex((p) => p.result.direction === 'afturabak');

  it('exists, and is the book’s Tilraun 2 that part 2 serves', () => {
    expect(index, 'every part 3 problem runs forwards').toBeGreaterThanOrEqual(0);
    const problem = BEITA_PROBLEMS[index];
    expect(problem.reaction.id).toBe('vatnsgas');
    expect(
      DIRECTION_PROBLEMS.some(
        (d) =>
          d.reaction.id === 'vatnsgas' &&
          d.direction === 'afturabak' &&
          JSON.stringify(d.amounts) === JSON.stringify(problem.initial)
      )
    ).toBe(true);
  });

  it('marks Afturábak right and turns the signs in the change column round', () => {
    openProblem(index);
    checkWay(BACKWARD);
    expect(panelText()).toContain('Rétt!');
    expect(panelText()).toContain('svo hvarfið gengur afturábak');
    expect(changeOf('CO')).toBe('+x');
    expect(changeOf('H₂O')).toBe('+x');
    expect(changeOf('CO₂')).toBe('−x');
    expect(changeOf('H₂')).toBe('−x');
  });

  it('asks for x as a size, and accepts it', () => {
    openProblem(index);
    checkWay(BACKWARD);
    checkExtent(BEITA_PROBLEMS[index]);
    // A correct x is the item's last verdict: no five per cent question, since every
    // species is present at the start, and no percentage of a starting amount that grows.
    expect(panelText()).toContain('Rétt!');
    expect(screen.queryByRole('radio', { name: RULE_YES })).toBeNull();
    expect(screen.getByText(/Þá á nálgunin ekki við/)).toBeTruthy();
    expect(screen.queryByText(/Stærsta breytingin/)).toBeNull();
    expect(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ })).toBeTruthy();
  });
});
