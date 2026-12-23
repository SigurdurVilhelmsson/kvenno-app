// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Level0SigFigs } from '../components/Level0SigFigs';
import { Temperature } from '../components/Temperature';
import { COUNT_ITEMS } from '../data/sigfig-items';

/**
 * `Reyna aftur` hands focus back to the field with the wrong answer still in
 * it. The second Enter of a double press then lands in the field, and must not
 * check the same answer again and spend the second try, as a second tap on
 * the button does not. Stig 2's field is held in `phone-scroll.test.tsx`.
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

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const verdict = () => document.querySelector('.feedback-panel');

describe('Stig 0, a number written to a count of figures', () => {
  it('Enter in the field within 400 ms of Reyna aftur checks nothing', () => {
    render(<Level0SigFigs onComplete={vi.fn()} onBack={vi.fn()} />);
    press('Byrja');
    for (let i = 0; i < COUNT_ITEMS.length; i++) {
      fireEvent.click(screen.getByRole('radio', { name: '1' }));
      press('Athuga');
      press('Næsta');
    }
    const digits = () => screen.getByLabelText('Svarið þitt');
    fireEvent.change(digits(), { target: { value: '99999' } });
    press('Athuga');
    expect(verdict()?.textContent).toContain('Rangt');

    stop();
    press('Reyna aftur');
    expect(verdict()).toBeNull();
    fireEvent.keyDown(digits(), { key: 'Enter' });
    expect(verdict()).toBeNull();

    // Later it checks, as Athuga does: the second wrong try prints the answer.
    now += 500;
    fireEvent.keyDown(digits(), { key: 'Enter' });
    expect(verdict()?.textContent).toContain('Rangt');
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });
});

describe('Hitastig', () => {
  it('Enter in the field within 400 ms of Reyna aftur checks nothing', () => {
    render(<Temperature onComplete={vi.fn()} onBack={vi.fn()} />);
    const field = () => screen.getByLabelText(/Hvað er þetta í/);
    fireEvent.change(field(), { target: { value: '9999' } });
    press('Athuga');
    expect(verdict()?.textContent).toContain('Rangt');

    stop();
    press('Reyna aftur');
    expect(verdict()).toBeNull();
    // Enter in the one field of a form sends the form.
    fireEvent.submit(field().closest('form')!);
    expect(verdict()).toBeNull();

    now += 500;
    fireEvent.submit(field().closest('form')!);
    expect(verdict()?.textContent).toContain('Rangt');
    expect(document.body.textContent).toContain('Rétt svar:');
  });
});
