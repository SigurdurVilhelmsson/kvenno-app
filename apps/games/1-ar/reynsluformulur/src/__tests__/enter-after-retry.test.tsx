// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BEITA_ITEMS } from '../components/beitaItems';
import { BeitaScreen } from '../components/BeitaScreen';
import { answerBeita, playBeita, press } from './play';

/**
 * `Reyna aftur` hands focus back to the first field with the wrong answer
 * still in it. The second Enter of a double press then lands in the field, and
 * must not check the same answer again and spend the second try, as a second
 * tap on the button does not.
 *
 * Every read of the clock is half a second after the last, so no guard drops a
 * press on the way to the problem. `stop()` then holds the clock still.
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

describe('Part 3, a formula from combustion analysis', () => {
  const FIRST = BEITA_ITEMS.findIndex((item) => item.kind === 'combustion');

  it.each(['Fjöldi C', 'Fjöldi H'])(
    'Enter in "%s" within 400 ms of Reyna aftur checks nothing',
    (label) => {
      const { container } = render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
      const ui = within(container);
      press(container, 'Byrja');
      playBeita(container, 0, FIRST);
      answerBeita(container, BEITA_ITEMS[FIRST], { c: 1, h: 1 });
      expect(ui.getByText('Rangt')).toBeTruthy();

      stop();
      press(container, 'Reyna aftur');
      expect(ui.queryByText('Rangt')).toBeNull();
      fireEvent.keyDown(ui.getByLabelText(label), { key: 'Enter' });
      expect(ui.queryByText('Rangt')).toBeNull();
      expect(ui.getByRole('button', { name: 'Athuga' })).toBeTruthy();

      // Later it checks, as Athuga does: the second wrong try prints the working.
      now += 500;
      fireEvent.keyDown(ui.getByLabelText(label), { key: 'Enter' });
      expect(ui.getByText('Rangt')).toBeTruthy();
      expect(container.textContent).toContain('Massi C =');
    }
  );
});
