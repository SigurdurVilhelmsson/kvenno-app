// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { formatDecimal } from '@shared/utils';

import App from '../App';
import { CELSIUS_SLIP } from '../components/GameScreen';
import { getQuestionsForLevel } from '../data';
import { celsiusSlip } from '../utils/derive';
import { answerText } from '../utils/gas-calculations';

/**
 * Some questions state their temperature in °C, so the student converts (Siggi,
 * 2026-12-24). Until then nearly every question handed over the kelvin, and the one
 * conversion every gas calculation starts with was never practised: the audit's finding
 * (`3-ar-throun/throunaraaetlun-2026-11-14.md`).
 *
 * What that needs of the screen, and this holds:
 * - nothing prints the kelvin before the student answers: not the scenario, not the
 *   givens panel, not the simulator;
 * - an answer worked with the °C in place of kelvin gets a first verdict that names the
 *   slip and keeps the answer back, as Gasblöndur og efnahvörf does (a first verdict may
 *   say what is wrong with the student's own number, never the answer: Siggi, 2026-12-23);
 * - a right second try after it counts.
 *
 * Math.random is pinned to 0, so a round plays its level in the level's own order, and
 * Stig 1 opens on question 1: a breath at 37 °C.
 */

function settle(ms = 500) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function skipLaw() {
  const skip = screen.queryByRole('button', { name: 'Sleppa' });
  if (skip) {
    fireEvent.click(skip);
    settle();
  }
}

function answer(value: string) {
  skipLaw();
  fireEvent.change(screen.getByLabelText(/Svar fyrir/), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
  settle();
}

function next() {
  fireEvent.click(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
  settle();
}

const verdict = () => document.getElementById('gas-law-verdict')?.textContent ?? '';

/** The slip as a student types it: three figures, with the decimal comma. */
const typedSlip = (slip: number) => formatDecimal(Number(slip.toPrecision(3)));

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0);
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
  // jsdom has no canvas; the particle simulation copes with a missing context.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  // Næsta and Reyna aftur drop a press within 400 ms of appearing (the double-tap guard).
  let t = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (t += 500));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('a question that states its temperature in °C', () => {
  it('prints the °C in the givens and the simulator, and the kelvin nowhere', () => {
    const { container } = render(<App />);
    const first = getQuestionsForLevel(1)[0];
    expect(first.given.T).toMatchObject({ value: 310, celsius: 37 });
    fireEvent.click(screen.getByRole('button', { name: /Stig 1: Kjörgaslögmálið/ }));
    settle();

    const text = container.textContent ?? '';
    expect(text).toContain('t: 37 °C');
    expect(text).toContain('t = 37 °C');
    expect(text).not.toContain('310');
    expect(text).not.toMatch(/T[:=]? ?=? ?\d/);
  });

  it('names the slip in the first verdict without the answer, and a right second try counts', () => {
    render(<App />);
    const level1 = getQuestionsForLevel(1);
    const first = level1[0];
    fireEvent.click(screen.getByRole('button', { name: /Stig 1: Kjörgaslögmálið/ }));
    settle();

    answer(typedSlip(celsiusSlip(first)!));
    expect(verdict()).toContain('Rangt');
    expect(verdict()).toContain(CELSIUS_SLIP);
    expect(verdict()).not.toContain('Athugaðu útreikninga þína.');
    // What is wrong with the student's own number, and nothing of the answer or the way
    // to it: no kelvin, no answer, no worked solution.
    expect(verdict()).not.toContain(answerText(first));
    expect(verdict()).not.toContain('310');
    expect(screen.queryByText('Skref fyrir skref lausn:')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
    settle();
    answer(answerText(first));
    expect(verdict()).toContain('Rétt');
    expect(verdict()).not.toContain('telst ekki með');
    // Once answered, the worked solution opens with the conversion.
    expect(screen.getByText('Breyta hitastiginu í kelvin: T = 37 + 273 = 310 K')).toBeTruthy();

    for (let i = 1; i < level1.length; i++) {
      next();
      answer('999999');
    }
    next();
    expect(screen.getByText(`1 af ${level1.length} rétt`)).toBeTruthy();
  });

  it('says only that the arithmetic is off where the wrong answer is not the slip', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Stig 1: Kjörgaslögmálið/ }));
    settle();
    answer('999999');
    expect(verdict()).toContain('Athugaðu útreikninga þína.');
    expect(verdict()).not.toContain(CELSIUS_SLIP);
  });

  it('names the slip in a two-state question too', () => {
    render(<App />);
    const level2 = getQuestionsForLevel(2);
    // Stig 2's third question: a balloon heated from 27 °C to 177 °C.
    const charles = level2[2];
    expect(charles.id).toBe(16);
    fireEvent.click(screen.getByRole('button', { name: /Stig 2: Sérstök tilvik/ }));
    settle();
    answer('999999');
    next();
    answer('999999');
    next();

    skipLaw();
    const text = document.body.textContent ?? '';
    expect(text).toContain('t: 27 °C');
    expect(text).not.toContain('300');
    expect(text).not.toContain('450');
    answer(typedSlip(celsiusSlip(charles)!));
    expect(verdict()).toContain(CELSIUS_SLIP);
    expect(verdict()).not.toContain(answerText(charles));
  });

  it('gives the answer with the slip in Keppnishamur, which has one try', () => {
    render(<App />);
    const first = getQuestionsForLevel(1)[0];
    fireEvent.click(screen.getByRole('button', { name: 'Byrja keppni: Stig 1' }));
    settle();
    answer(typedSlip(celsiusSlip(first)!));
    expect(verdict()).toContain(CELSIUS_SLIP);
    expect(verdict()).toContain(`Rétt svar er ${answerText(first)}`);
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });
});

describe('a question that states its temperature in kelvin', () => {
  it('prints it as T, as before', () => {
    const { container } = render(<App />);
    const level1 = getQuestionsForLevel(1);
    expect(level1[1].given.T).toEqual({ value: 288, unit: 'K' });
    fireEvent.click(screen.getByRole('button', { name: /Stig 1: Kjörgaslögmálið/ }));
    settle();
    answer('999999');
    next();
    const text = container.textContent ?? '';
    expect(text).toContain('T: 288 K');
    expect(text).toContain('T = 288 K');
    expect(text).not.toContain('°C');
  });
});
