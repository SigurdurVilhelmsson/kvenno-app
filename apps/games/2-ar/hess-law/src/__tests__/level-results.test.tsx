// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { CHALLENGES } from '../data/challenges';
import { PUZZLES } from '../data/puzzles';
import {
  advance,
  answerLevel1,
  answerLevel3,
  begin,
  clockPastNextGuard,
  level1Options,
  missPuzzle,
  retry,
  skipPuzzle,
  solvePuzzle,
  TAUGHT,
} from './level-play';

/**
 * No running score (mobile-pass decision 1, ruled (b)). Parts 1 and 2 showed a
 * `Stig` tile beside a `Lokið` tally of right answers, part 3 showed `N stig`,
 * and the menu and the end screen added the levels up into `Heildarstig`. Now
 * each level counts its right answers, ends on the shared result screen as
 * `N af M rétt`, and the menu shows that count on the level's card.
 *
 * The counting rule (`docs/game-ux-standard.md`): a right answer counts, on the
 * first try or the second, and never once the answer has been printed. Part 2's
 * cards may be checked any number of times; a puzzle passed with `Sleppa` is not
 * counted.
 *
 * Queries are scoped to each rendered container (the repo runs vitest with
 * `retry: 2` and no RTL auto-cleanup).
 */

const RUNNING_SCORE = [/\bStig:\s*\d/, /\d+\s*stig\b/, /\d+\s*progress\.points/];
const STORAGE_KEY = 'hess-law-progress';

clockPastNextGuard();
beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  localStorage.clear();
});

/** The count on the shared result screen. */
const resultOf = (container: HTMLElement) => container.querySelector('[data-result]')?.textContent;

function expectNoScore(container: HTMLElement) {
  for (const pattern of RUNNING_SCORE) expect(container.textContent).not.toMatch(pattern);
  // Parts 1 and 2's header tile was a bare number over the word "Stig".
  const tiles = Array.from(container.querySelectorAll('.text-xs')).map((e) => e.textContent);
  expect(tiles).not.toContain('Stig');
  expect(tiles).not.toContain('Lokið');
}

describe('1. Formerki ΔH og reglurnar tvær', () => {
  function start() {
    const onComplete = vi.fn();
    const { container } = render(<Level1 onComplete={onComplete} onBack={vi.fn()} />);
    const ui = within(container);
    begin(ui);
    return { ui, container, onComplete };
  }

  it('shows no score on the way and ends on right answers of 6', () => {
    const { ui, container, onComplete } = start();
    CHALLENGES.forEach((_, i) => {
      const { right, wrong } = level1Options(i);
      expectNoScore(container);
      answerLevel1(ui, i % 2 === 0 ? right : wrong);
      expectNoScore(container);
      advance(ui);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(3, 6);
    expect(resultOf(container)).toBe('3 af 6 rétt');
    expect(ui.getByRole('button', { name: 'Til baka í valmynd' })).toBeTruthy();
    expect(ui.getByRole('button', { name: 'Æfa aftur' })).toBeTruthy();
  });

  it('has no way back to a challenge whose answer was shown', () => {
    const { ui } = start();
    answerLevel1(ui, level1Options(0).wrong);
    advance(ui);
    // The numbered buttons under the level let a student return to challenge 1 and answer
    // it from its marked option. The level is one run now, forward only.
    expect(ui.queryByRole('button', { name: '1' })).toBeNull();
    expect(ui.queryByRole('button', { name: /Fyrri/ })).toBeNull();
  });

  it('starts again from the first challenge on `Æfa aftur`, at nothing counted', () => {
    const { ui, container, onComplete } = start();
    CHALLENGES.forEach((_, i) => {
      answerLevel1(ui, level1Options(i).right);
      advance(ui);
    });
    fireEvent.click(ui.getByRole('button', { name: 'Æfa aftur' }));
    expect(container.textContent).toContain(CHALLENGES[0].title);
    CHALLENGES.forEach((_, i) => {
      answerLevel1(ui, level1Options(i).wrong);
      advance(ui);
    });
    expect(onComplete).toHaveBeenLastCalledWith(0, 6);
  });
});

describe('2. Jöfnur lagðar saman', () => {
  it('counts a puzzle solved after a wrong check, and shows no score', () => {
    const onComplete = vi.fn();
    const { container } = render(<Level2 onComplete={onComplete} onBack={vi.fn()} />);
    const ui = within(container);
    TAUGHT.forEach((puzzle, i) => {
      expectNoScore(container);
      if (i === 0) {
        // One card alone is plainly wrong; the answer is never shown, so the solve counts.
        missPuzzle(ui, container);
        expect(ui.getByText('Rangt')).toBeTruthy();
        fireEvent.click(ui.getByRole('button', { name: 'Hreinsa' }));
        expect(ui.queryByText('Rangt')).toBeNull();
      }
      solvePuzzle(ui, container, puzzle);
      expect(ui.getByText('Rétt!')).toBeTruthy();
      expectNoScore(container);
      advance(ui);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(TAUGHT.length, TAUGHT.length);
    expect(resultOf(container)).toBe('6 af 6 rétt');
  });

  it('reports a puzzle passed with `Sleppa` as not solved', () => {
    const onComplete = vi.fn();
    const { container } = render(<Level2 onComplete={onComplete} onBack={vi.fn()} />);
    const ui = within(container);
    TAUGHT.forEach((puzzle, i) => {
      if (i === 0) skipPuzzle(ui, container);
      else {
        solvePuzzle(ui, container, puzzle);
        advance(ui);
      }
    });
    expect(onComplete).toHaveBeenCalledWith(TAUGHT.length - 1, TAUGHT.length);
  });

  it('offers `Sleppa` only after a wrong check of that puzzle', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    expect(ui.queryByRole('button', { name: 'Sleppa' })).toBeNull();
    missPuzzle(ui, container);
    // It stays while the cards change, and goes with the puzzle.
    fireEvent.click(ui.getByRole('button', { name: 'Hreinsa' }));
    fireEvent.click(ui.getByRole('button', { name: 'Sleppa' }));
    expect(container.textContent).toContain(PUZZLES[1].title);
    expect(ui.queryByRole('button', { name: 'Sleppa' })).toBeNull();
  });
});

describe('3. ΔH úr myndunarvermi', () => {
  it('shows no score on the way and counts only the right answers', () => {
    const onComplete = vi.fn();
    const { container } = render(<Level3 onComplete={onComplete} onBack={vi.fn()} />);
    const ui = within(container);
    begin(ui);
    // Every answer 0, which is wrong on all six: on the even ones twice over.
    for (let i = 0; i < 6; i++) {
      expectNoScore(container);
      answerLevel3(ui, '0');
      if (i % 2 === 0) {
        retry(ui);
        fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      }
      expectNoScore(container);
      advance(ui);
    }
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(0, 6);
    expect(resultOf(container)).toBe('0 af 6 rétt');
  });
});

describe('the menu', () => {
  it('shows "N af M rétt" per level and no total', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ level1Completed: true, level1Correct: 4, level1Total: 6 })
    );
    const { container } = render(<App />);
    expect(container.textContent).toContain('4 af 6 rétt');
    expect(container.textContent).not.toMatch(/Heildar ?stig|Leikir spilaðir/);
    expect(container.textContent).not.toMatch(/\d+\s*stig\b/);
  });

  it('shows a level saved in points as done, with no count', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        level1Completed: true,
        level1Score: 500,
        level2Completed: false,
        level2Score: 0,
        level3Completed: false,
        level3Score: 0,
        totalGamesPlayed: 1,
      })
    );
    const { container } = render(<App />);
    const card = container.querySelector('[data-level-card="level1"]')!;
    expect(card.textContent).toContain('Lokið');
    expect(container.textContent).not.toContain('500');
  });

  it("carries a level's count on its card once its result has opened", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        level1Completed: true,
        level1Correct: 5,
        level1Total: 6,
        level2Completed: true,
        level2Score: 600,
      })
    );
    const { container } = render(<App />);
    const ui = within(container);
    fireEvent.click(ui.getByRole('button', { name: /3\. ΔH úr myndunarvermi/ }));
    begin(ui);
    for (let i = 0; i < 6; i++) {
      answerLevel3(ui, '0');
      advance(ui);
    }
    // The result is the level's last screen: no closing screen follows it.
    expect(resultOf(container)).toBe('0 af 6 rétt');
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    const text = (card: string) =>
      container.querySelector(`[data-level-card="${card}"]`)?.textContent ?? '';
    expect(text('level1')).toContain('5 af 6 rétt');
    expect(text('level2')).toContain('Lokið');
    expect(text('level3')).toContain('0 af 6 rétt');
    expect(container.textContent).not.toMatch(/Heildar ?stig|lokið öllum stigum/);
    expect(container.textContent).not.toContain('600');
  });
});
