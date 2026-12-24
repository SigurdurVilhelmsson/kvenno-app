// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { getQuestionsForLevel } from '../data';
import { questions } from '../data/questions';
import { answerText, hintReveal, hintsOffered } from '../utils/gas-calculations';
import { givenLabel } from '../utils/given';

/**
 * The last hint states the answer, so a right answer given with it open does not count
 * (Item 1 as applied, call 3, Siggi 2026-10-23). Every question's fourth hint ends on the
 * number the grader accepts (`Reiknaðu: V = 3,82 L`): typing it back is copying the answer,
 * as it is after "Sýna lausn". The earlier tiers stay free (decision 2).
 *
 * Until this ruling a right answer counted after every hint, so a student could open four
 * hints on each question and finish a round "13 af 13 rétt" without working one.
 *
 * **The hint before it leaves only arithmetic, and does not count either (Siggi,
 * 2026-12-23: one rule in every game).** Every question's third hint is the substitution,
 * each number in its place (`Settu inn: V = (0,15)(0,08206)(310)/(1,0)`), so what is left
 * is a calculator's work. The verdict says which hint it was. The two hints before it,
 * the law and the rearranged formula, stay free. Keppnishamur, which scores, offers only
 * those two.
 *
 * Math.random is pinned to 0, so a round plays its level in the level's own order.
 */

const KEY = 'gas-law-challenge-progress';
const NOT_COUNTED = 'Síðasta vísbendingin gaf svarið, svo svarið telst ekki með.';
const ARITHMETIC_SHOWN = 'Vísbendingin sýndi útreikninginn, svo svarið telst ekki með.';

/** The numbers written in a string, Icelandic decimal comma included. */
const numbersIn = (text: string): string[] => text.match(/\d+(?:,\d+)?/g) ?? [];

function settle(ms = 500) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** Skip the law step where there is one. */
function skipLaw() {
  const skip = screen.queryByRole('button', { name: 'Sleppa' });
  if (skip) {
    fireEvent.click(skip);
    settle();
  }
}

function openHints(count: number) {
  for (let i = 0; i < count; i++) {
    fireEvent.click(screen.getByRole('button', { name: 'Vísbending' }));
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

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0);
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
  // jsdom has no canvas; the particle simulation copes with a missing context.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  // Næsta drops a press within 400 ms of appearing (the double-tap guard).
  let t = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (t += 500));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('the hints', () => {
  it.each(questions.map((q) => [q.id, q] as const))(
    'question %i: only the last hint states the answer',
    (_id, q) => {
      const ans = answerText(q);
      expect(numbersIn(q.hints[q.hints.length - 1])).toContain(ans);
      for (const hint of q.hints.slice(0, -1)) {
        expect(numbersIn(hint), hint).not.toContain(ans);
      }
    }
  );

  it.each(questions.map((q) => [q.id, q] as const))(
    'question %i: the hint before the last is the substitution, and no earlier one is',
    (_id, q) => {
      expect(q.hints).toHaveLength(4);
      // Every number the law needs, in either state, as the worked solution writes it.
      // A temperature stated in °C goes in as its kelvin.
      const values = [q.given, q.second ?? {}].flatMap((state) =>
        (['P', 'V', 'T', 'n'] as const).flatMap((v) => {
          const given = state[v];
          if (!given) return [];
          return [given.celsius === undefined ? givenLabel(given) : String(given.value)];
        })
      );
      const holdsAll = (hint: string) => values.every((value) => numbersIn(hint).includes(value));
      expect(holdsAll(q.hints[2]), q.hints[2]).toBe(true);
      expect(holdsAll(q.hints[0]), q.hints[0]).toBe(false);
      expect(holdsAll(q.hints[1]), q.hints[1]).toBe(false);
    }
  );

  it('reveal by tier: two are free, then the arithmetic, then the answer', () => {
    for (const q of questions) {
      expect([0, 1, 2, 3, 4].map((shown) => hintReveal(q, shown))).toEqual([
        null,
        null,
        null,
        'arithmetic',
        'answer',
      ]);
      expect(hintsOffered(q, 'practice')).toBe(4);
      expect(hintsOffered(q, 'challenge')).toBe(2);
    }
  });
});

describe('Æfingahamur', () => {
  it('does not count a right answer given with either of the last two hints open; the earlier tiers still count', () => {
    const { container } = render(<App />);
    const level3 = getQuestionsForLevel(3);
    expect(level3).toHaveLength(4);

    fireEvent.click(screen.getByRole('button', { name: /Stig 3: Samanburður/ }));
    settle();

    // 1: right with every hint open, the last among them. Does not count.
    skipLaw();
    openHints(level3[0].hints.length);
    answer(answerText(level3[0]));
    expect(document.getElementById('gas-law-verdict')?.textContent).toContain(NOT_COUNTED);
    next();

    // 2: right with every hint but the last open: the substitution is on screen. Does not
    // count, and the verdict says it was the arithmetic that was shown, not the answer.
    skipLaw();
    openHints(level3[1].hints.length - 1);
    answer(answerText(level3[1]));
    expect(document.getElementById('gas-law-verdict')?.textContent).toContain(ARITHMETIC_SHOWN);
    expect(container.textContent).not.toContain(NOT_COUNTED);
    next();

    // 3: wrong, with the last hint open: a wrong answer is not told it would not count.
    skipLaw();
    openHints(level3[2].hints.length);
    answer('999999');
    expect(container.textContent).not.toContain('telst ekki með');
    next();

    // 4: right with the two free hints open. Counts, and says nothing.
    skipLaw();
    openHints(level3[3].hints.length - 2);
    answer(answerText(level3[3]));
    expect(container.textContent).not.toContain('telst ekki með');
    next();

    expect(screen.getByText('1 af 4 rétt')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(KEY)!).practice).toEqual({
      3: { correct: 1, total: 4 },
    });
  });
});

describe('Keppnishamur', () => {
  // It scores, and offers no worked solution, so its hints stop before the first one that
  // reveals: the substitution, which leaves only arithmetic.
  it('offers the two hints that reveal nothing, and a right answer still scores in full', () => {
    const { container } = render(<App />);
    const first = getQuestionsForLevel(1)[0];
    fireEvent.click(screen.getByRole('button', { name: 'Byrja keppni: Stig 1' }));
    settle();

    openHints(first.hints.length - 2);
    // With the last offered hint open the button is gone: nothing is left to ask for.
    expect(screen.queryByRole('button', { name: 'Vísbending' })).toBeNull();
    expect(container.textContent).toContain(first.hints[first.hints.length - 3]);
    expect(container.textContent).not.toContain(first.hints[first.hints.length - 2]);
    expect(container.textContent).not.toContain(first.hints[first.hints.length - 1]);

    answer(answerText(first));
    expect(document.getElementById('gas-law-verdict')?.textContent).not.toContain('telst ekki með');
    // Exact (150) with more than 60 s left (+50).
    expect(screen.getByText('+200 stig')).toBeTruthy();
  });

  it('does not open the last two hints from the keyboard either', () => {
    const { container } = render(<App />);
    const first = getQuestionsForLevel(1)[0];
    fireEvent.click(screen.getByRole('button', { name: 'Byrja keppni: Stig 1' }));
    settle();

    for (let i = 0; i < first.hints.length + 1; i++) fireEvent.keyDown(window, { key: 'h' });
    expect(container.textContent).toContain(first.hints[first.hints.length - 3]);
    expect(container.textContent).not.toContain(first.hints[first.hints.length - 2]);
    expect(container.textContent).not.toContain(first.hints[first.hints.length - 1]);
  });
});
