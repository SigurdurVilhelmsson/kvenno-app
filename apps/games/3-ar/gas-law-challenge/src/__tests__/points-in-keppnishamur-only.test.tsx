// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { getQuestionsForLevel } from '../data';
import { answerText } from '../utils/gas-calculations';

/**
 * Points and streaks belong to Keppnishamur only (mobile-pass decision 1 (b), ruled
 * platform-wide). Æfingahamur used to show a running score, a streak and "+150 stig" on
 * every right answer, and both modes added to one saved score, so the menu's "Stig" and
 * "Besta röð" mixed practice with Keppnishamur.
 *
 * Now a practice round plays every question of its level once and ends in the shared
 * result screen, `N af M rétt` (docs/game-ux-standard.md). A right answer counts unless
 * the worked solution, which prints the answer, was opened before it was checked; hints are
 * free, except the last two, which show the arithmetic and state the answer
 * (`last-hint-reveals-answer.test.tsx`).
 * Keppnishamur keeps its points and streak, starting each run from 0.
 *
 * Math.random is pinned to 0, so a round plays its level in the level's own order.
 */

const KEY = 'gas-law-challenge-progress';

/** Anything that reads as a running score or streak. */
const SCORE_TEXT = /🏆|🔥|\d+ stig\b|Stig: \d|röð/;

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

/** Answer the question on screen, skipping the law step where there is one. */
function answer(value: string) {
  skipLaw();
  fireEvent.change(screen.getByLabelText(/Svar fyrir/), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
  settle();
}

/** Næsta, or Sjá niðurstöður after the last question. */
function next() {
  fireEvent.click(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
  settle();
}

function back() {
  fireEvent.click(screen.getByRole('button', { name: '← Til baka' }));
  settle(1000);
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0);
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
  // jsdom has no canvas; the particle simulation copes with a missing context.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  // Næsta drops a press within 400 ms of appearing (the double-tap guard); every read of
  // the clock here is half a second after the last.
  let t = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (t += 500));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Æfingahamur', () => {
  it('shows no score or streak, and ends a level with N af M rétt by the counting rule', () => {
    const { container } = render(<App />);
    const level3 = getQuestionsForLevel(3);
    expect(level3).toHaveLength(4);

    fireEvent.click(screen.getByRole('button', { name: /Stig 3: Samanburður/ }));
    settle();
    expect(screen.getByLabelText('1 af 4')).toBeTruthy();

    // 1: right, unaided. Counts.
    expect(container.textContent).not.toMatch(SCORE_TEXT);
    answer(answerText(level3[0]));
    expect(container.textContent).not.toMatch(SCORE_TEXT);
    next();

    // 2: right, but typed after opening the worked solution. Does not count.
    skipLaw();
    fireEvent.click(screen.getByRole('button', { name: /^Sýna lausn/ }));
    answer(answerText(level3[1]));
    expect(screen.getByText(/svarið telst ekki með/)).toBeTruthy();
    expect(container.textContent).not.toMatch(SCORE_TEXT);
    next();

    // 3: wrong, and left without a second try.
    answer('999999');
    next();

    // 4: right after the hints that reveal nothing. Counts: those tiers are free. This
    // opened every hint until Siggi ruled on 2026-10-23 that the last, which states the
    // answer, counts as a revealed answer, and every hint but the last until he ruled on
    // 2026-12-23 that one which leaves only arithmetic does too.
    skipLaw();
    for (let i = 0; i < level3[3].hints.length - 2; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Vísbending' }));
    }
    expect(container.textContent).not.toMatch(SCORE_TEXT);
    answer(answerText(level3[3]));

    // The round ends in the shared result screen, and is recorded as that opens.
    expect(JSON.parse(localStorage.getItem(KEY) ?? '{}').practice).toBeUndefined();
    next();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Stig 3: Samanburður');
    expect(screen.getByText('2 af 4 rétt')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Næsta' })).toBeNull();
    expect(container.textContent).not.toMatch(SCORE_TEXT);

    // The menu shows the round, not points.
    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    settle(1000);
    expect(screen.getByRole('button', { name: /Stig 3: Samanburður/ }).textContent).toContain(
      '✓ 2 af 4 rétt'
    );
    expect(screen.getByText(/1 af 3 stigum/)).toBeTruthy();
    expect(container.textContent).not.toMatch(/🏆 Stig|Met:/);
    expect(JSON.parse(localStorage.getItem(KEY)!).practice).toEqual({
      3: { correct: 2, total: 4 },
    });
  });

  it('plays the level again from the end of a round, from a fresh count', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Stig 3: Samanburður/ }));
    settle();
    for (let i = 0; i < 4; i++) {
      answer('999999');
      next();
    }
    expect(screen.getByText('0 af 4 rétt')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Æfa aftur' }));
    settle();
    expect(screen.getByLabelText('1 af 4')).toBeTruthy();

    // The new round counts from 0: one right answer of four.
    answer(answerText(getQuestionsForLevel(3)[0]));
    next();
    for (let i = 1; i < 4; i++) {
      answer('999999');
      next();
    }
    expect(screen.getByText('1 af 4 rétt')).toBeTruthy();
  });

  it('keeps the best round, not the last', () => {
    render(<App />);
    const level3 = getQuestionsForLevel(3);
    fireEvent.click(screen.getByRole('button', { name: /Stig 3: Samanburður/ }));
    settle();
    answer(answerText(level3[0]));
    next();
    for (let i = 1; i < 4; i++) {
      answer('999999');
      next();
    }
    expect(screen.getByText('1 af 4 rétt')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Æfa aftur' }));
    settle();
    for (let i = 0; i < 4; i++) {
      answer('999999');
      next();
    }
    expect(screen.getByText('0 af 4 rétt')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(KEY)!).practice).toEqual({
      3: { correct: 1, total: 4 },
    });
  });
});

describe('Keppnishamur', () => {
  it('keeps its points and streak, starting each run from 0', () => {
    const { container } = render(<App />);
    const first = getQuestionsForLevel(1)[0];

    // A practice answer first: it must not reach the Keppnishamur score.
    fireEvent.click(screen.getByRole('button', { name: /Stig 1: Kjörgaslögmálið/ }));
    settle();
    answer(answerText(first));
    back();

    fireEvent.click(screen.getByRole('button', { name: 'Byrja keppni: Stig 1' }));
    settle();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Keppnishamur: Stig 1');
    expect(container.textContent).toContain('🏆 0');
    expect(container.textContent).toContain('🔥 0');

    answer(answerText(first));
    // Exact (150) with more than 60 s left (+50).
    expect(screen.getByText('+200 stig')).toBeTruthy();
    expect(screen.getByText('Árangur:')).toBeTruthy();
    expect(screen.getByText('Núverandi röð')).toBeTruthy();
    // One try a question, and no end: the row is Næsta alone.
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();

    back();
    expect(screen.getByText(/Met: 200 stig/)).toBeTruthy();

    // A new run starts from 0.
    fireEvent.click(screen.getByRole('button', { name: 'Byrja keppni: Stig 1' }));
    settle();
    expect(container.textContent).toContain('🏆 0');
  });
});

describe('progress saved before the change', () => {
  it('is not read: one score both modes added to is neither a count nor a best', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        score: 4350,
        questionsAnswered: 31,
        correctAnswers: 24,
        streak: 2,
        bestStreak: 9,
        hintsUsed: 5,
      })
    );
    const { container } = render(<App />);

    expect(container.textContent).not.toMatch(/4350|Met:|Besta röð|af 3 stigum|rétt\b/);
  });
});
