import { cleanup, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { PROBLEMS } from '../data';
import {
  answerRight,
  answerWrong,
  clockPastGuards,
  has,
  next,
  panel,
  position,
  press,
  problemOnScreen,
  resultCount,
  stubBrowser,
} from './play';

/**
 * Points and streaks belong to Keppnishamur only (mobile-pass decision 1 (b), ruled
 * platform-wide).
 *
 * **Why this exists.** A level said "+100 stig" on every right answer and added it to a
 * stored `score` that was never reset, so Keppnishamur's points started from a lifetime total
 * that included practice, and the menu's best score and best streak mixed the two modes. Now a
 * level plays every problem of its difficulty once and ends in the shared result, `N af M
 * rétt`; Keppnishamur keeps its points and streak, from 0 every run. Progress saved before
 * the change is not read.
 */

clockPastGuards();

const KEY = 'thermodynamics-predictor-progress';
const TOTAL = PROBLEMS.beginner.length;

/** Anything that reads as a running score or streak. (🔥 alone is not: it marks útvermið.) */
const SCORE_TEXT = /\d+ stig\b|\bStig\b|Runa|🏆|röð|Hæsta|Met:/;

/** What a level's screen says under its bar, whose title is the level's own name, `part 1`. */
function levelText(container: HTMLElement) {
  const bar = within(container).getByRole('heading', { level: 1 }).textContent ?? '';
  return (container.textContent ?? '').replace(bar, '');
}

beforeEach(() => {
  localStorage.clear();
  stubBrowser();
  // A fixed draw, so a round's order repeats run to run.
  vi.spyOn(Math, 'random').mockReturnValue(0.37);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const points = (container: HTMLElement) =>
  within(container).getByLabelText(/^\d+ stig$/).textContent;
const streak = (container: HTMLElement) =>
  within(container).getByLabelText(/^\d+ rétt í röð$/).textContent;

describe('a level', () => {
  it('scores nothing, plays each problem once and ends with N af M rétt', () => {
    const { container } = render(<App />);
    press(container, /1\. Reikna ΔG°/);

    const seen = new Set<number>();
    for (let i = 0; i < TOTAL; i++) {
      expect(position(container)).toBe(`${i + 1} af ${TOTAL}`);
      expect(levelText(container), `problem ${i + 1}`).not.toMatch(SCORE_TEXT);
      seen.add(problemOnScreen(container).id);
      // Wrong on the second, fifth and eighth, and moved on from without a second try.
      if (i % 3 === 1) answerWrong(container);
      else answerRight(container);
      expect(levelText(container), `problem ${i + 1}, answered`).not.toMatch(SCORE_TEXT);
      expect(resultCount(container)).toBeNull();
      next(container);
    }
    expect(seen.size).toBe(TOTAL);
    expect(within(container).getByRole('heading', { level: 1 }).textContent).toBe('1. Reikna ΔG°');
    expect(resultCount(container)).toBe(`${TOTAL - 3} af ${TOTAL} rétt`);

    // The menu shows the round, not points.
    press(container, 'Til baka í valmynd');
    expect(within(container).getByText(`✓ ${TOTAL - 3} af ${TOTAL} rétt`)).toBeTruthy();
    expect(within(container).getByText('1 af 4 hlutum lokið')).toBeTruthy();
    expect(within(container).queryByText(/Met:/)).toBeNull();
    expect(JSON.parse(localStorage.getItem(KEY)!).practice).toEqual({
      beginner: { correct: TOTAL - 3, total: TOTAL },
    });
  });

  it('starts the round again from its end, from a fresh count', () => {
    const { container } = render(<App />);
    press(container, /1\. Reikna ΔG°/);
    for (let i = 0; i < TOTAL; i++) {
      answerWrong(container);
      next(container);
    }
    expect(resultCount(container)).toBe(`0 af ${TOTAL} rétt`);
    press(container, 'Æfa aftur');
    expect(has(container, 'Athuga')).toBe(true);
    expect(position(container)).toBe(`1 af ${TOTAL}`);
  });

  it('keeps the best count on the menu, not the last', () => {
    const { container } = render(<App />);
    press(container, /1\. Reikna ΔG°/);
    for (let i = 0; i < TOTAL; i++) {
      answerRight(container);
      next(container);
    }
    press(container, 'Æfa aftur');
    for (let i = 0; i < TOTAL; i++) {
      answerWrong(container);
      next(container);
    }
    press(container, 'Til baka í valmynd');
    expect(within(container).getByText(`✓ ${TOTAL} af ${TOTAL} rétt`)).toBeTruthy();
  });
});

describe('Keppnishamur', () => {
  it('keeps its points and streak, from 0 every run, whatever practice or old storage held', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ score: 700, highScore: 700, bestStreak: 4, problemsCompleted: 7 })
    );
    const { container } = render(<App />);
    // Old progress mixed the modes: none of it is shown.
    expect(container.textContent).not.toMatch(/700|Hæsta stig|Flest rétt í röð/);

    // A right answer in a level must not reach the Keppnishamur score.
    press(container, /1\. Reikna ΔG°/);
    answerRight(container);
    press(container, '← Til baka');

    press(container, 'Byrja keppni: Reikna ΔG°');
    expect(points(container)).toBe('🏆 0 stig');
    answerRight(container);
    expect(panel(container)).toContain('Rétt!');
    expect(within(container).getByText('+100 stig')).toBeTruthy();
    expect(points(container)).toBe('🏆 100 stig');
    expect(streak(container)).toBe('🔥 1 í röð');
    next(container);
    answerRight(container);
    expect(within(container).getByText('+110 stig')).toBeTruthy();
    expect(points(container)).toBe('🏆 210 stig');

    press(container, '← Til baka');
    expect(within(container).getByText('Met: 210 stig')).toBeTruthy();
    expect(within(container).getByText(/Flest rétt í röð: 2/)).toBeTruthy();

    // A new run starts from 0 again.
    press(container, 'Byrja keppni: Reikna ΔG°');
    expect(points(container)).toBe('🏆 0 stig');
    expect(streak(container)).toBe('🔥 0 í röð');
  });

  it('has one try, no second, and no end', () => {
    const { container } = render(<App />);
    press(container, 'Byrja keppni: Reikna ΔG°');
    answerWrong(container);
    expect(panel(container)).toMatch(/Rangt.*Rétt svar: ΔG° = /);
    expect(has(container, 'Reyna aftur')).toBe(false);
    expect(streak(container)).toBe('🔥 0 í röð');
    for (let i = 0; i < TOTAL + 2; i++) {
      expect(has(container, 'Næsta')).toBe(true);
      next(container);
      answerWrong(container);
    }
    expect(resultCount(container)).toBeNull();
  });
});
