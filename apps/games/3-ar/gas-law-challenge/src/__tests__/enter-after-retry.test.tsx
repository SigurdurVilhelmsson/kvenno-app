// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { BlondurScreen } from '../components/BlondurScreen';

/**
 * `Reyna aftur` hands focus back to the field with the wrong answer still in it. The
 * second Enter of a double press then lands in the field, and must not check the same
 * answer again and spend the second try, as a second tap on the button does not.
 *
 * Every read of the clock is half a second after the last, so no guard drops a press on
 * the way to the item. `stop()` then holds the clock still.
 */
let now = 0;
let step = 500;
/** Half a second on, and no further until the test says so. */
function stop() {
  now += 500;
  step = 0;
}

function settle(ms = 500) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

const press = (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }));
  settle();
};

beforeEach(() => {
  localStorage.clear();
  now = 0;
  step = 500;
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0);
  vi.spyOn(performance, 'now').mockImplementation(() => (now += step));
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
  // jsdom has no canvas; the particle simulation copes with a missing context.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('a level in Æfingahamur', () => {
  const verdict = () => document.getElementById('gas-law-verdict');
  const field = () => screen.getByLabelText(/Svar fyrir/);

  function wrongFirstTry() {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Stig 1: Kjörgaslögmálið/ }));
    settle();
    fireEvent.change(field(), { target: { value: '99999' } });
    press('Athuga');
    expect(verdict()?.textContent).toContain('Rangt');
  }

  it('Enter in the field within 400 ms of Reyna aftur checks nothing', () => {
    wrongFirstTry();
    stop();
    press('Reyna aftur');
    expect(verdict()).toBeNull();
    fireEvent.keyDown(field(), { key: 'Enter' });
    settle();
    expect(verdict()).toBeNull();

    // Later it checks, as Athuga does: the second wrong try prints the answer.
    now += 500;
    fireEvent.keyDown(field(), { key: 'Enter' });
    settle();
    expect(verdict()?.textContent).toContain('Rangt');
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('nor does Enter with focus outside the field', () => {
    wrongFirstTry();
    stop();
    press('Reyna aftur');
    fireEvent.keyDown(document.body, { key: 'Enter' });
    settle();
    expect(verdict()).toBeNull();

    now += 500;
    fireEvent.keyDown(document.body, { key: 'Enter' });
    settle();
    expect(verdict()?.textContent).toContain('Rangt');
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });
});

describe('Gasblöndur og efnahvörf', () => {
  const verdict = () => document.getElementById('gas-blondur-feedback');
  const field = () => screen.getByLabelText(/^Svar í/);

  it('Enter in the field within 400 ms of Reyna aftur checks nothing', () => {
    render(<BlondurScreen onBack={() => {}} onComplete={() => {}} />);
    press('Byrja');
    fireEvent.change(field(), { target: { value: '99999' } });
    press('Athuga');
    expect(verdict()?.textContent).toContain('Rangt');

    stop();
    press('Reyna aftur');
    expect(verdict()).toBeNull();
    fireEvent.keyDown(field(), { key: 'Enter' });
    settle();
    expect(verdict()).toBeNull();

    now += 500;
    fireEvent.keyDown(field(), { key: 'Enter' });
    settle();
    expect(verdict()?.textContent).toContain('Rangt');
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });
});
