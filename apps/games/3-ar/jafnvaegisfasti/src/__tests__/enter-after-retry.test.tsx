// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { COUPLED_PROBLEMS } from '../data/coupled';
import { BEITA_PROBLEMS, KP_PROBLEMS } from '../data/problems';
import {
  checkWay,
  openAefa,
  openBeitaProblem,
  panelText,
  press,
  setRoute,
  typeScientific,
  wayOf,
} from './play';

/**
 * `Reyna aftur` hands focus back to the answer with the wrong entry still in
 * it. Enter in the number moves on to the power of ten and Enter there sends
 * the answer, so three quick presses reach the check. They must not check the
 * same entry again and spend the second try, as a second tap on the button
 * does not.
 *
 * Every read of the clock is half a second after the last, so no guard drops a
 * press on the way to the item. `stop()` then holds the clock still.
 */
let now = 0;
let step = 500;
/** Half a second on, and no further until the test says so. */
function stop() {
  now += 500;
  step = 0;
}

beforeEach(() => {
  now = 0;
  step = 500;
  vi.spyOn(performance, 'now').mockImplementation(() => (now += step));
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Enter in the power of ten, the field that sends the answer. */
const enter = () => fireEvent.keyDown(screen.getByLabelText('Veldisvísir'), { key: 'Enter' });

/** A first wrong try is on screen with its `Reyna aftur`; the double Enter follows. */
function doubleEnterSpendsNothing() {
  expect(panelText()).toContain('Rangt');
  stop();
  press('Reyna aftur');
  expect(panelText()).toBe('');
  enter();
  expect(panelText()).toBe('');

  // Later it checks, as Athuga does: the second wrong try leaves no `Reyna aftur`.
  now += 500;
  enter();
  expect(panelText()).toContain('Rangt');
  expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
}

describe('Enter in the answer within 400 ms of Reyna aftur checks nothing', () => {
  it('part 2, Kc yfir í Kp', () => {
    openAefa('Kc yfir í Kp');
    typeScientific(KP_PROBLEMS[0].kp * 1000);
    press('Athuga');
    doubleEnterSpendsNothing();
  });

  it('part 2, Tengd jafnvægi: the constant', () => {
    openAefa('Tengd jafnvægi');
    const problem = COUPLED_PROBLEMS[0];
    setRoute(problem);
    press('Athuga');
    typeScientific(problem.result.constant!.value * 1000);
    press('Athuga');
    doubleEnterSpendsNothing();
  });

  it('part 3: x', () => {
    openBeitaProblem(0);
    const problem = BEITA_PROBLEMS[0];
    checkWay(wayOf(problem));
    typeScientific(Math.abs(problem.result.extent) * 1000);
    press('Athuga');
    doubleEnterSpendsNothing();
  });
});
