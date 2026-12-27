import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { formatScientific } from '@shared/utils';

import { writtenEntry } from '../engine/written';

import { clockPastNextGuard } from './next-guard-clock';
import { givenCards, openAefa, panelText, press } from './play';
import { COUPLED_PROBLEMS } from '../data/coupled';

/**
 * Every coupled problem must be answerable with the controls on the screen.
 *
 * **This is the `1-ar/nafnakerfid` defect, which is the reason the test
 * exists.** That game shipped 33 compounds its own answer tray could not
 * spell, so they could never be marked correct — roughly six unanswerable
 * questions per run. The shape here is identical: `findCoupledRoute` searches
 * factors up to six while the screen offers 1, 2 and 3, so a problem needing a
 * factor of four would be found solvable by the data and be unanswerable by a
 * student. Nothing but playing it catches that.
 *
 * So this plays each problem to a correct answer through the real buttons and
 * the real inputs, and asserts it reaches the end.
 */

// "Næsta" ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

afterEach(cleanup);

const openCoupledTask = () => openAefa('Tengd jafnvægi');

function playCurrentProblem(problem: (typeof COUPLED_PROBLEMS)[number]) {
  const cards = givenCards();
  expect(cards, `${problem.id}: wrong number of given equations on screen`).toHaveLength(
    problem.givens.length
  );

  problem.route.forEach((step, i) => {
    const card = cards[i];
    // Read the offered factors off the card rather than assuming them: the
    // whole point is to catch a route the screen cannot express.
    const offered = within(card)
      .getAllByRole('button')
      .map((b) => Number(b.textContent))
      .filter((n) => Number.isFinite(n) && n > 0);
    expect(
      offered,
      `${problem.id}: step ${i} needs factor ${step.factor}, which the screen does not offer`
    ).toContain(step.factor);
    if (step.reversed) fireEvent.click(within(card).getByText('Snúa við'));
    if (step.factor !== 1) fireEvent.click(within(card).getByText(String(step.factor)));
  });

  press('Athuga');
  // Stage two only opens if the composed equation really is the target.
  expect(screen.queryByText(/Jafnan stemmir/), `${problem.id}: operations rejected`).not.toBeNull();

  enterConstant(problem.result.constant!.value);
  press('Athuga');
}

/** Type K as the screen prints it, into the two fields. */
function enterConstant(value: number) {
  const printed = formatScientific(value, 2);
  const [digits, power] = printed.split(' × 10');
  fireEvent.change(screen.getByLabelText('Tala'), { target: { value: digits } });
  fireEvent.change(screen.getByLabelText('Veldisvísir'), {
    target: {
      value: power
        .replace('⁻', '-')
        .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c).toString()),
    },
  });
}

describe('the coupled-equilibria task', () => {
  it('can be played to the end with the controls it shows', () => {
    openCoupledTask();
    for (let i = 0; i < COUPLED_PROBLEMS.length; i += 1) {
      const problem = COUPLED_PROBLEMS[i];
      playCurrentProblem(problem);
      // A correct constant is marked right and brings in the way on. The other
      // three tasks have no result yet, so even the last problem says Næsta.
      expect(panelText(), `${problem.id}: answer not accepted`).toContain('Rétt!');
      press('Næsta');
    }
    // The last Næsta opened the first task still without a result.
    expect(screen.getByText('Veldu öll efnin sem eiga heima í jafnvægisstæðunni.')).toBeTruthy();
  });

  it('refuses a wrong set of operations instead of letting it through', () => {
    // The guard on the guard: if stage one accepted anything, the test above
    // would pass without proving a thing.
    openCoupledTask();
    const problem = COUPLED_PROBLEMS[0];
    expect(problem.route[0].reversed).toBe(true);
    // Leave it unreversed — the default — and check.
    press('Athuga');
    expect(screen.queryByText(/Jafnan stemmir/)).toBeNull();
    expect(screen.getByText(/er ekki markjafnan enn/)).toBeTruthy();
    // The equation must stand before the constant opens: a second try, and no way on.
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Næsta' })).toBeNull();
    expect(screen.queryByLabelText('Tala')).toBeNull();
  });

  it('sets the operations after a second wrong equation, and still leaves K to compute', () => {
    // Mobile-pass decision 95, ruled 2026-10-23: a student who cannot find the
    // operations must not be left trying combinations. It was a link, "show the
    // answer and go on". On the shared design it is the second try: a second
    // wrong equation sets the route the data found, and the constant, which the
    // student still has to compute, opens under it.
    openCoupledTask();
    press('Athuga');
    press('Reyna aftur');
    press('Athuga');

    expect(panelText()).toContain('Rangt');
    expect(screen.getByText(/Réttu aðgerðirnar eru nú valdar/)).toBeTruthy();
    expect(screen.queryByText(/Jafnan stemmir/)).toBeNull();
    expect(screen.getByLabelText('Tala')).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: 'Næsta' }),
      'the constant was given away too'
    ).toBeNull();
    // The route is on the cards, where the student can read it.
    const first = COUPLED_PROBLEMS[0].route[0];
    const reverse = within(givenCards()[0]).getByText('Snúa við');
    expect(reverse.getAttribute('aria-pressed')).toBe(String(first.reversed));

    // The constant the route gives is accepted.
    enterConstant(COUPLED_PROBLEMS[0].result.constant!.value);
    press('Athuga');
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });

  it('gives the constant one second try, then prints it', () => {
    openCoupledTask();
    fireEvent.click(within(givenCards()[0]).getByText('Snúa við'));
    press('Athuga');
    enterConstant(COUPLED_PROBLEMS[0].result.constant!.value * 7);
    press('Athuga');
    expect(panelText()).toContain('Rangt');
    expect(panelText(), 'a first wrong try printed the answer').not.toContain('Rétt svar');

    press('Reyna aftur');
    press('Athuga');
    expect(panelText()).toContain(
      `Rétt svar: K = ${writtenEntry(COUPLED_PROBLEMS[0].result.constant!.value, 2)}`
    );
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('shows the composed equation changing as the student works', () => {
    // The point of the panel: a student sees what their operations produce
    // before committing, which is what makes stage one a construction rather
    // than a guess.
    openCoupledTask();
    const before = screen.getByText(/Jafnan eins og hún er núna/).parentElement!.textContent;
    fireEvent.click(within(givenCards()[0]).getByText('Snúa við'));
    const after = screen.getByText(/Jafnan eins og hún er núna/).parentElement!.textContent;
    expect(after).not.toBe(before);
  });
});
