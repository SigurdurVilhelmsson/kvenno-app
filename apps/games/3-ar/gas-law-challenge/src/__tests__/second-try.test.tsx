// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { getQuestionsForLevel } from '../data';
import type { GasLawQuestion } from '../types';
import { answerText } from '../utils/gas-calculations';

/**
 * The second try, as docs/game-ux-standard.md sets it for every game.
 *
 * A wrong first try in Æfingahamur says what is wrong without giving the answer, and
 * offers `Reyna aftur` beside `Næsta`. A right second try counts. A second wrong try
 * prints the answer and its worked solution, and leaves `Næsta` alone.
 *
 * This replaces Gaslögmál's own rule (mobile-pass decision 93 (a), 2026-10-23): a retry
 * on a near miss only, offered after the answer had been printed and so never counted.
 * Decision 93 (b) stands: Keppnishamur has no retry, and its verdict does not say to try
 * again.
 *
 * Math.random is pinned to 0, so a round plays its level in the level's own order.
 */

const KEY = 'gas-law-challenge-progress';

function settle(ms = 500) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** Wrong by 4 %: outside the question's tolerance, inside the 5 % "Næstum rétt" band. */
function nearMiss(question: GasLawQuestion): string {
  expect(question.tolerance).toBeLessThan(question.answer * 0.04);
  return String(question.answer * 1.04).replace('.', ',');
}

function answer(value: string) {
  fireEvent.change(screen.getByLabelText(/Svar fyrir/), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
  settle();
}

function next() {
  fireEvent.click(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
  settle();
}

const verdict = () => document.getElementById('gas-law-verdict')?.textContent ?? '';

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

describe('Æfingahamur', () => {
  it('offers Reyna aftur after a wrong first try, and a right second try counts', () => {
    render(<App />);
    const level1 = getQuestionsForLevel(1);
    fireEvent.click(screen.getByRole('button', { name: /Stig 1: Kjörgaslögmálið/ }));
    settle();

    const typed = nearMiss(level1[0]);
    answer(typed);
    // The verdict says what is wrong and keeps the answer back.
    expect(verdict()).toContain('Rangt');
    expect(verdict()).toContain('Næstum rétt, en utan vikmarka.');
    expect(verdict()).not.toContain(answerText(level1[0]));
    expect(screen.queryByText('Skref fyrir skref lausn:')).toBeNull();
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
    settle();

    // The same question, with what was typed still in the field to mend.
    expect(screen.getByLabelText(`1 af ${level1.length}`)).toBeTruthy();
    expect((screen.getByLabelText(/Svar fyrir/) as HTMLInputElement).value).toBe(typed);
    expect(document.getElementById('gas-law-verdict')).toBeNull();

    answer(answerText(level1[0]));
    expect(verdict()).toContain('Rétt!');
    expect(verdict()).not.toContain('telst ekki með');
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(screen.getByText('Skref fyrir skref lausn:')).toBeTruthy();

    // Play out the round wrong: 1 right, and the second try did not add a question.
    for (let i = 1; i < level1.length; i++) {
      next();
      answer('999999');
    }
    next();
    expect(screen.getByText(`1 af ${level1.length} rétt`)).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(KEY)!).practice).toEqual({
      1: { correct: 1, total: level1.length },
    });
  });

  it('offers the second try on an answer that is far off too', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Stig 1: Kjörgaslögmálið/ }));
    settle();
    answer('999999');
    expect(verdict()).toContain('Athugaðu útreikninga þína.');
    expect(verdict()).not.toContain('Næstum rétt');
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('prints the answer after a second wrong try, and leaves Næsta alone', () => {
    render(<App />);
    const first = getQuestionsForLevel(1)[0];
    fireEvent.click(screen.getByRole('button', { name: /Stig 1: Kjörgaslögmálið/ }));
    settle();
    answer('999999');
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
    settle();
    answer('888888');

    expect(verdict()).toContain(`Rétt svar er ${answerText(first)}`);
    expect(screen.getByText('Skref fyrir skref lausn:')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });

  it('does not count a right second try once the last hint has given the answer', () => {
    render(<App />);
    const level1 = getQuestionsForLevel(1);
    fireEvent.click(screen.getByRole('button', { name: /Stig 1: Kjörgaslögmálið/ }));
    settle();
    answer('999999');
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
    settle();
    // The button changes its words for the two hints that cost the count, so it is found
    // by what the shared button marks them with and not by one name.
    for (let i = 0; i < level1[0].hints.length; i++) {
      fireEvent.click(
        screen.getByRole('button', { name: /^(Vísbending|Sýna útreikninginn|Sýna svarið)/ })
      );
    }
    answer(answerText(level1[0]));
    expect(verdict()).toContain('Síðasta vísbendingin gaf svarið, svo svarið telst ekki með.');

    for (let i = 1; i < level1.length; i++) {
      next();
      answer('999999');
    }
    next();
    expect(screen.getByText(`0 af ${level1.length} rétt`)).toBeTruthy();
  });
});

describe('Keppnishamur', () => {
  it('says the near miss is outside the tolerance, and offers no retry', () => {
    const { container } = render(<App />);
    const first = getQuestionsForLevel(1)[0];
    fireEvent.click(screen.getByRole('button', { name: 'Byrja keppni: Stig 1' }));
    settle();
    answer(nearMiss(first));

    expect(verdict()).toContain('Næstum rétt, en utan vikmarka.');
    // One try: the answer is printed with the verdict.
    expect(verdict()).toContain(`Rétt svar er ${answerText(first)}`);
    expect(container.textContent).not.toContain('Reyndu aftur');
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });
});
