import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { calculateDeltaG } from '../utils/thermo-calculations';
import {
  answer,
  clockPastGuards,
  failTwice,
  isRight,
  next,
  openProblem,
  panel,
  position,
  press,
  setTemperature,
  stubBrowser,
} from './play';

/**
 * Checking an answer, and what the screen says about it afterwards.
 *
 * **Why this exists.** Each of these was wrong at 2026-09-23 and each was found by playing:
 * - a half-right answer was boxed in green, because the box looked for "Rétt" and the
 *   half-right messages said "Rétt svar: …";
 * - the question's number was the stored count of *correct* answers plus one, so it stood
 *   still on a wrong answer and did not start at 1 on a return visit;
 * - after one timed-out Keppnishamur run the clock stayed at 0 and the time-out, which did
 *   not check the mode, marked every problem of a level timed out before it could be
 *   answered; a second run also inherited the first run's remaining seconds;
 * - the ΔG° grader's flat ±3 kJ/mol accepted `0` for a ΔG° of −2,9;
 * - the worked solution called |ΔG°| = 1 equilibrium while the grader did not;
 * - Kanna called ΔG = 0 "Ekki sjálfgengt — ΔG > 0".
 */

clockPastGuards();

beforeEach(() => {
  localStorage.clear();
  stubBrowser();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('the panel says Rétt! only when both answers are right', () => {
  // Id 3, 2H₂O₂ → 2H₂O + O₂, is spontaneous at every temperature.
  it('right verdict, wrong ΔG°: Rangt, and which of the two is off', () => {
    const { container } = openProblem(3);
    answer(container, '12345', 'spontaneous');
    expect(isRight(container)).toBe(false);
    expect(panel(container)).toContain('Sjálfgengið er rétt en ΔG° ekki.');
  });

  it('right ΔG°, wrong verdict: Rangt, and which of the two is off', () => {
    const { container } = openProblem(3);
    answer(container, '-233,5', 'non-spontaneous');
    expect(isRight(container)).toBe(false);
    expect(panel(container)).toContain('ΔG° er rétt en sjálfgengið ekki.');
  });

  it('both wrong: Rangt', () => {
    const { container } = openProblem(3);
    answer(container, '12345', 'equilibrium');
    expect(isRight(container)).toBe(false);
    expect(panel(container)).toContain('Hvorki ΔG° né sjálfgengið er rétt.');
  });

  it('both right: Rétt!', () => {
    const { container } = openProblem(3);
    answer(container, '-233,5', 'spontaneous');
    expect(isRight(container)).toBe(true);
  });
});

describe('the bar counts the problems of this round', () => {
  it('moves on after a wrong answer too', () => {
    const { container } = openProblem(3);
    expect(position(container)).toBe('1 af 10');
    answer(container, '12345', 'equilibrium');
    next(container);
    expect(position(container)).toBe('2 af 10');
  });

  it('starts at 1 whatever was stored from earlier visits', () => {
    localStorage.setItem(
      'thermodynamics-predictor-progress',
      JSON.stringify({ score: 700, highScore: 700, bestStreak: 4, problemsCompleted: 7 })
    );
    const { container } = openProblem(3);
    expect(position(container)).toBe('1 af 10');
  });

  it('Keppnishamur has no end, so its bar counts nothing', () => {
    const { container } = openProblem(3, 'challenge');
    expect(within(container).getByRole('heading', { level: 1 }).textContent).toBe(
      'Keppnishamur: Reikna ΔG°'
    );
    expect(position(container)).toBeNull();
  });
});

describe('the Keppnishamur clock', () => {
  function tick(seconds: number) {
    for (let i = 0; i < seconds; i++) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }
  }
  const clock = (container: HTMLElement) => within(container).getByRole('timer').textContent;

  it('running out is a wrong answer that says so, with the answer', () => {
    vi.useFakeTimers();
    const { container } = render(<App />);
    press(container, 'Byrja keppni: Reikna ΔG°');
    tick(91);
    expect(isRight(container)).toBe(false);
    expect(panel(container)).toMatch(/Tíminn rann út\. Rétt svar: ΔG° = /);
  });

  it('a timed-out run does not time out a level', () => {
    vi.useFakeTimers();
    const { container } = render(<App />);
    press(container, 'Byrja keppni: Reikna ΔG°');
    tick(91);
    expect(panel(container)).toContain('Tíminn rann út.');

    press(container, '← Til baka');
    tick(1);
    press(container, /1\. Reikna ΔG°/);
    tick(3);
    expect(panel(container)).toBeNull();
    expect(within(container).queryByRole('timer')).toBeNull();
    expect(within(container).getByRole('button', { name: 'Athuga' })).toBeTruthy();
  });

  it('a new run starts with the full 90 seconds', () => {
    vi.useFakeTimers();
    const { container } = render(<App />);
    press(container, 'Byrja keppni: Reikna ΔG°');
    tick(30);
    expect(clock(container)).toBe('⏱️ 60 s');

    press(container, '← Til baka');
    tick(1);
    press(container, 'Byrja keppni: Reikna ΔG°');
    expect(clock(container)).toBe('⏱️ 90 s');
  });
});

describe('the ΔG° grader', () => {
  // Id 15, diamond → graphite: ΔG° = −1,9 − 298 × 0,0033 = −2,88 kJ/mol at 298 K.
  it('does not accept 0, half or double for a small ΔG°', () => {
    for (const guess of ['0', '-1,44', '-5,77']) {
      const { container } = openProblem(15);
      answer(container, guess, 'spontaneous');
      expect(panel(container), guess).toContain('Sjálfgengið er rétt en ΔG° ekki.');
      cleanup();
    }
  });

  it('accepts the answer itself, to one decimal or a whole number', () => {
    for (const guess of ['-2,9', '-3', '-2,88']) {
      const { container } = openProblem(15);
      answer(container, guess, 'spontaneous');
      expect(isRight(container), guess).toBe(true);
      cleanup();
    }
  });
});

describe('the worked solution states the grader’s verdict', () => {
  // Id 26, protein unfolding: ΔG° = 250 − 332 × 0,75 = 1 kJ/mol exactly at 332 K.
  it('at |ΔG°| = 1 both say "ekki sjálfgengt"', () => {
    const { container } = openProblem(26);
    setTemperature(container, 332);
    expect(calculateDeltaG(250, 750, 332)).toBe(1);
    failTwice(container);
    expect(panel(container)).toContain('Rétt svar: ΔG° = 1,0 kJ/mól, ekki sjálfgengt.');
    expect(container.textContent).toContain('ΔG° > 0: hvarfið er ekki sjálfgengt');
    expect(container.textContent).not.toContain('ΔG° ≈ 0: jafnvægiTilvik');
  });
});

describe('Kanna', () => {
  function open() {
    const { container } = render(<App />);
    press(container, /ΔG° breytist með hitastigi/);
    const move = (kelvin: number) =>
      fireEvent.change(within(container).getByLabelText(/Hitastig:/), {
        target: { value: String(kelvin) },
      });
    const outcome = () => container.querySelector('[data-konnun-outcome]')!.textContent;
    return { container, move, outcome };
  }

  it('calls ΔG° = 0 equilibrium, not "ΔG° > 0"', () => {
    const { move, outcome } = open();
    move(500);
    expect(outcome()).toBe('Jafnvægi: ΔG° ≈ 0');
  });

  it('still calls either side of it spontaneous and not', () => {
    const { move, outcome } = open();
    move(300);
    expect(outcome()).toBe('Sjálfgengt: ΔG° < 0');
    move(900);
    expect(outcome()).toBe('Ekki sjálfgengt: ΔG° > 0');
  });

  it('says what is left to try, then offers Byrja, which opens part 1', () => {
    const { container, move } = open();
    expect(within(container).getByRole('status').textContent).toBe(
      'Dragðu sleðann þar til hvarfið hættir að vera sjálfgengt.'
    );
    expect(within(container).queryByRole('button', { name: 'Byrja' })).toBeNull();
    // Still spontaneous at 400 K: nothing has been seen to change yet.
    move(400);
    expect(within(container).queryByRole('button', { name: 'Byrja' })).toBeNull();
    move(700);
    expect(within(container).queryByRole('status')).toBeNull();
    press(container, 'Byrja');
    expect(within(container).getByRole('heading', { level: 1 }).textContent).toBe('1. Reikna ΔG°');
  });
});
