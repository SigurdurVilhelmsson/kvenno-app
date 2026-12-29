import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { formatDecimal, parseStudentNumber } from '@shared/utils';

import { GameScreen } from '../components/GameScreen';
import { questions } from '../data';
import type { GasLawQuestion } from '../types';
import { checkAnswer } from '../utils/gas-calculations';

/**
 * A number the game prints as the answer must be one the game accepts as the answer.
 *
 * **Why this exists.** The practice "Sýna lausn" panel and the verdict's "Rétt svar"
 * printed the answer rounded to two decimals. Question 9's answer is 0,083 mol with a
 * tolerance of 0,002, so both showed `0,08 mol` — and a student who typed what the game
 * had just shown them was told "Næstum rétt". The same rounding printed a wrong answer of
 * 0,0805 as `0,08`, beside a "Rétt svar" of `0,08` and a "Mismunur" of `0,00`.
 *
 * The round is a deck of the one question under test, so every question is reached.
 */

const deck = vi.hoisted(() => ({ questions: [] as unknown[] }));
vi.mock('../data', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../data')>();
  return {
    ...actual,
    getPracticeDeck: () => deck.questions,
    getRandomQuestionForLevel: () => deck.questions[0],
  };
});

const noop = () => {};

function renderQuestion(question: GasLawQuestion, mode: 'practice' | 'challenge' = 'practice') {
  deck.questions = [question];
  return render(
    <GameScreen
      mode={mode}
      level={1}
      active={mode === 'challenge'}
      onBack={noop}
      onComplete={noop}
      onChallengeAnswer={noop}
    />
  );
}

function check(value: number) {
  fireEvent.change(screen.getByLabelText(/Svar fyrir/), {
    target: { value: formatDecimal(value) },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
}

/** Wrong twice: the second wrong try is the one that prints the answer. */
function answerWrongTwice(value: number) {
  check(value);
  fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
  fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
}

/** The first number in a piece of rendered text, read the way the answer field reads it. */
function numberIn(text: string): number {
  const match = text.match(/\d+(?:,\d+)?/);
  expect(match, `no number in "${text}"`).not.toBeNull();
  return parseStudentNumber(match![0]);
}

beforeEach(() => {
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
  // Reyna aftur drops a press within 400 ms of appearing (the double-tap guard); every
  // read of the clock here is half a second after the last.
  let t = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (t += 500));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the answer the game shows is an answer it accepts', () => {
  it.each(questions.map((q) => [q.id, q] as const))(
    'question %i: the solution panel',
    (_id, question) => {
      renderQuestion(question);
      fireEvent.click(screen.getByRole('button', { name: /^Sýna lausn/ }));
      // The last step that gives the quantity asked about ends on the answer.
      const asked = new RegExp(`${question.find}₂? = `);
      const step = question.solution.steps.filter((text) => asked.test(text)).at(-1)!;
      const last = screen.getByText(step).textContent ?? '';
      const shown = numberIn(last.slice(last.lastIndexOf('=')));
      expect(checkAnswer(shown, question.answer, question.tolerance)).toBe(true);
    }
  );

  it.each(questions.map((q) => [q.id, q] as const))(
    'question %i: the verdict after a second wrong try',
    (_id, question) => {
      renderQuestion(question);
      answerWrongTwice(question.answer * 2);
      const shown = numberIn(screen.getByText('Rétt svar:').nextElementSibling?.textContent ?? '');
      expect(checkAnswer(shown, question.answer, question.tolerance)).toBe(true);
      // The sentence under `Rangt` prints the same answer.
      const reason = screen.getByText(/Rétt svar er /).textContent ?? '';
      expect(
        checkAnswer(
          numberIn(reason.slice(reason.indexOf('Rétt svar er '))),
          question.answer,
          question.tolerance
        )
      ).toBe(true);
    }
  );

  it('prints the answer as the worked solution writes it', () => {
    const q14 = questions.find((q) => q.id === 14)!; // stored as 4.0, written 4,0 mL
    renderQuestion(q14);
    answerWrongTwice(5);
    expect(screen.getByText('Rétt svar:').nextElementSibling?.textContent).toBe('4,0 mL');
  });
});

describe('the first wrong verdict keeps the answer back', () => {
  it.each(questions.map((q) => [q.id, q] as const))('question %i', (_id, question) => {
    renderQuestion(question);
    check(question.answer * 2);
    const verdict = document.getElementById('gas-law-verdict')!;
    expect(verdict.textContent).toContain('Rangt');
    expect(screen.queryByText('Rétt svar:')).toBeNull();
    expect(screen.queryByText('Lausnin skref fyrir skref')).toBeNull();
    expect(verdict.textContent).not.toContain('Rétt svar er');
  });
});

describe('the verdict does not round the student’s answer into agreement', () => {
  it('shows a near miss and its difference exactly', () => {
    const q9 = questions.find((q) => q.id === 9)!; // 0,083 mol, tolerance 0,002
    renderQuestion(q9);
    answerWrongTwice(0.0805);

    expect(screen.getByText('Svarið þitt:').nextElementSibling?.textContent).toBe('0,0805 mól');
    expect(screen.getByText('Rétt svar:').nextElementSibling?.textContent).toBe('0,083 mól');
    expect(screen.getByText('Mismunur:').nextElementSibling?.textContent).toBe(
      '0,0025 mól frá réttu svari'
    );
  });

  it('shows no answer and no difference when the time ran out', () => {
    vi.useFakeTimers();
    try {
      const q1 = questions.find((q) => q.id === 1)!;
      renderQuestion(q1, 'challenge');
      for (let i = 0; i < 90; i++) {
        act(() => {
          vi.advanceTimersByTime(1000);
        });
      }
      expect(screen.getByText('Svarið þitt:').nextElementSibling?.textContent).toBe('—');
      expect(screen.queryByText('Mismunur:')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
