import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { deltaNGas } from '@shared/engine/equilibrium';

import { BEITA_PROBLEMS } from '../data/problems';
import { clockPastNextGuard } from './next-guard-clock';
import { checkExtent, checkWay, openBeitaProblem as openProblem, wayOf } from './play';

/**
 * Part 3 serves both unit systems through one screen.
 *
 * **The point of these tests is that a student actually meets ICE in
 * pressures.** The pressure problems existed in the data and in
 * `pressures.test.ts` before the screen read them, and a problem nothing
 * renders is not content — it is a fixture. So these drive the real component
 * and walk it to the problems that are served in atm.
 *
 * They also hold the two labels apart. A screen that says `(M)` over a column
 * of partial pressures is worse than one that says nothing: it asserts a unit
 * the numbers do not carry.
 */

// "Næsta" ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

afterEach(cleanup);

/** Check the direction, then x: the step where the extent is known. */
function revealExtent(index: number) {
  checkWay(wayOf(BEITA_PROBLEMS[index]));
  checkExtent(BEITA_PROBLEMS[index]);
}

/** The stage where the table's headers and the constant are on screen. */
function headerText() {
  return screen.getByRole('table').querySelectorAll('th')[1].textContent;
}

describe('the part 3 problem set', () => {
  it('serves the concentration problems first and the pressure ones after', () => {
    const units = BEITA_PROBLEMS.map((p) => p.unit);
    expect(units.indexOf('atm')).toBeGreaterThan(units.lastIndexOf('M'));
    expect(units).toContain('M');
    expect(units).toContain('atm');
  });

  it('labels every problem with the symbol its constant is stated in', () => {
    for (const p of BEITA_PROBLEMS) {
      expect(p.constantSymbol, p.id).toBe(p.reaction.constant!.basis === 'Kp' ? 'Kp' : 'K');
      expect(p.expression.startsWith(`${p.constantSymbol} = `), p.id).toBe(true);
    }
  });

  it('gives a manometer to the pressure problems and none to the others', () => {
    for (const p of BEITA_PROBLEMS) {
      if (p.unit === 'M') {
        expect(p.totals, p.id).toBeNull();
        continue;
      }
      expect(p.totals, p.id).not.toBeNull();
      // A reading exists exactly where Δn ≠ 0 — see `pressures.test.ts` for
      // the arithmetic behind it.
      expect(p.totals!.equilibrium === null, p.id).toBe(deltaNGas(p.reaction) === 0);
    }
  });
});

describe('the screen reads its unit off the problem', () => {
  it('says M over the first problem', () => {
    openProblem(0);
    expect(BEITA_PROBLEMS[0].unit).toBe('M');
    expect(headerText()).toBe('Upphaf (M)');
    expect(screen.queryByText(/Heildarþrýstingur í upphafi/)).toBeNull();
  });

  it('says atm over the first pressure problem, with its opening reading', () => {
    const index = BEITA_PROBLEMS.findIndex((p) => p.unit === 'atm');
    openProblem(index);
    expect(headerText()).toBe('Upphaf (atm)');
    expect(screen.getByText(/Heildarþrýstingur í upphafi/)).toBeTruthy();
  });

  it('shows the manometer moving once the extent is known', () => {
    const index = BEITA_PROBLEMS.findIndex(
      (p) => p.unit === 'atm' && p.totals!.equilibrium !== null
    );
    openProblem(index);
    revealExtent(index);
    expect(screen.getByText(/Heildarþrýstingurinn fer úr/)).toBeTruthy();
  });

  it('says the reading cannot move where Δn is zero', () => {
    // The teaching point of the BrCl problem: an instrument that reads the
    // same number all the way through is reporting a fact about the equation.
    const index = BEITA_PROBLEMS.findIndex(
      (p) => p.unit === 'atm' && p.totals!.equilibrium === null
    );
    expect(index).toBeGreaterThanOrEqual(0);
    openProblem(index);
    revealExtent(index);
    expect(screen.getByText(/sýnir þrýstimælir því ekki/)).toBeTruthy();
    expect(screen.queryByText(/Heildarþrýstingurinn fer úr/)).toBeNull();
  });

  it('asks about the starting pressure, not the starting concentration', () => {
    // The 5 % rule is stated against whichever quantity the problem is in.
    const index = BEITA_PROBLEMS.findIndex((p) => p.unit === 'atm');
    openProblem(index);
    revealExtent(index);
    expect(screen.getByText(/upphafsþrýstingnum/)).toBeTruthy();
    expect(screen.queryByText(/% af upphafsstyrknum/)).toBeNull();
  });
});
