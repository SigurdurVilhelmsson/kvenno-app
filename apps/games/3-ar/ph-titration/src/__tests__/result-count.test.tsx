// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { LEVEL1_CHALLENGES } from '../data/level1-challenges';
import { LEVEL2_PUZZLES } from '../data/level2-puzzles';
import { LEVEL3_TAUGHT } from '../data/level3-challenges';
import {
  answer,
  answer1,
  answer3,
  button,
  chooseIndicator,
  concentrationFrom,
  failPuzzle,
  onward,
  openHints,
  openLevel1,
  openLevel2,
  openLevel3,
  playLevel1,
  playLevel3,
  playPuzzle,
  position,
  pour,
  press,
  reading,
  recordEndpoint,
  settle,
  stubBrowser,
  titrationOf,
  verdict,
} from './play';

/**
 * No running score inside a level, and a count of right answers at its end
 * (mobile-pass decision 1 (b)). Every level showed `Stig: N` in its header and
 * `(+100 stig)` / `(+20 stig)` on the verdict; the menu showed `N stig` per
 * level and a `Heildarstig` total, and the end screen the same.
 *
 * The counting rule since 2026-12-22 (`docs/game-ux-standard.md`): an answer
 * counts when it is right on the first or the second try, and not once the
 * game has printed it. A level ends in the shared result, `N af M rétt`, and
 * the menu shows the best count per level. The game has no closing screen: a
 * level's result leads back to the menu.
 */

beforeAll(stubBrowser);

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

const STORAGE_KEY = 'ph-titration-progress';
const text = () => document.body.textContent ?? '';

function expectNoRunningScore(where: string) {
  expect(text(), where).not.toMatch(/Stig:\s*\d/);
  expect(text(), where).not.toMatch(/\d+\s*stig\b/);
  expect(text(), where).not.toMatch(/Heildarstig/);
}

const card = (title: RegExp) => screen.getByRole('button', { name: title });

/** Opens a level from the menu, past the fade and the menu card's guard. */
function openFromMenu(title: RegExp) {
  fireEvent.click(card(title));
  settle();
}

describe('Part 1 counts right answers', () => {
  it('reports every question right as N of N, with no score on the way', () => {
    const onComplete = vi.fn();
    openLevel1(onComplete);
    const n = LEVEL1_CHALLENGES.length;
    LEVEL1_CHALLENGES.forEach((challenge, i) => {
      expectNoRunningScore(`part 1, question ${i + 1}`);
      answer1(challenge);
      expectNoRunningScore(`part 1, verdict ${i + 1}`);
      // Nothing is reported before the result opens.
      expect(onComplete).not.toHaveBeenCalled();
      onward();
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(n, n);
    expect(text()).toContain(`${n} af ${n} rétt`);
    expectNoRunningScore('part 1, result');
  });

  it('leaves a question wrong twice out of the count, and counts a right second try', () => {
    const onComplete = vi.fn();
    openLevel1(onComplete);
    playLevel1((i) => (i === 0 || i === 3 ? 'twice' : i === 1 ? 'second' : 'right'));
    const n = LEVEL1_CHALLENGES.length;
    expect(onComplete).toHaveBeenCalledWith(n - 2, n);
  });

  it('leaves a question passed after one wrong try out of the count', () => {
    const onComplete = vi.fn();
    openLevel1(onComplete);
    LEVEL1_CHALLENGES.forEach((challenge, i) => {
      if (i === 2) {
        // Wrong once, and on with "Næsta" without the second try.
        const wrong = challenge.options!.find((o) => !o.isCorrect)!;
        fireEvent.click(screen.getByText(wrong.labelIs));
        press('Athuga');
      } else answer1(challenge);
      onward();
    });
    const n = LEVEL1_CHALLENGES.length;
    expect(onComplete).toHaveBeenCalledWith(n - 1, n);
  });
});

describe('Part 2 counts titrations right within two tries', () => {
  it('shows no score at the bench, and reports the count as the result opens', () => {
    const onComplete = vi.fn();
    openLevel2(onComplete);
    LEVEL2_PUZZLES.forEach((puzzle, i) => {
      const where = `part 2, puzzle ${puzzle.id}`;
      const t = titrationOf(puzzle);
      expectNoRunningScore(where);
      if (i < 2) {
        chooseIndicator(puzzle.acceptableIndicators[0]);
        expectNoRunningScore(`${where}, titrating`);
        pour(reading(t.equivalenceVolume));
        recordEndpoint();
        expectNoRunningScore(`${where}, calculating`);
        if (i === 1) {
          // A wrong number first, then the right one: it counts.
          answer('9,99');
          expect(verdict(), where).toBe(false);
          expectNoRunningScore(`${where}, first verdict`);
          press('Reyna aftur');
        }
        answer(concentrationFrom(t, reading(t.equivalenceVolume)));
        expect(verdict(), where).toBe(true);
      } else failPuzzle(puzzle);
      expectNoRunningScore(`${where}, verdict`);
      expect(onComplete).not.toHaveBeenCalled();
      onward();
    });
    const n = LEVEL2_PUZZLES.length;
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(2, n);
    expect(text()).toContain(`2 af ${n} rétt`);
  });

  it('has no second go at a titration once its answer is out', () => {
    openLevel2();
    playPuzzle(LEVEL2_PUZZLES[0]);
    expect(button('Reyna aftur')).toBeNull();
    onward();
    failPuzzle(LEVEL2_PUZZLES[1]);
    expect(button('Reyna aftur')).toBeNull();
    expect(position()).toBe(`2/${LEVEL2_PUZZLES.length}`);
  });
});

describe('Part 3 counts right answers', () => {
  it('reports the right answers out of the problems, hint or no hint', () => {
    const onComplete = vi.fn();
    openLevel3(onComplete);
    LEVEL3_TAUGHT.forEach((challenge, i) => {
      expect(openHints()).toBe(1);
      expectNoRunningScore(`part 3, problem ${i + 1}`);
      answer3(challenge, i % 2 === 0 ? 'right' : 'twice');
      expectNoRunningScore(`part 3, verdict ${i + 1}`);
      onward();
    });
    const n = LEVEL3_TAUGHT.length;
    expect(onComplete).toHaveBeenCalledWith(Math.ceil(n / 2), n);
  });
});

describe('the menu', () => {
  it('shows a level finished under the old points format as Lokið, not as a count', () => {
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
    render(<App />);
    expect(card(/1\. Títrunarferlar og litvísar/).textContent).toContain('✓ Lokið');
    expect(text()).toContain('Framvinda: 1 af 3 hlutum lokið');
    expectNoRunningScore('menu');
  });

  it('shows N af M rétt per level, and no total', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        level1Completed: true,
        level1Correct: 5,
        level1Total: 7,
        level2Completed: true,
        level2Correct: 4,
        level2Total: 6,
        level3Completed: false,
      })
    );
    render(<App />);
    expect(card(/1\. Títrunarferlar og litvísar/).textContent).toContain('✓ 5 af 7 rétt');
    expect(card(/2\. Títrun með litvísi/).textContent).toContain('✓ 4 af 6 rétt');
    expect(card(/3\. Styrkur og pH í títrun/).textContent).not.toContain('✓');
    expect(text()).toContain('Framvinda: 2 af 3 hlutum lokið');
    expectNoRunningScore('menu');
  });
});

describe('a level ends in its result, and the result leads to the menu', () => {
  function finishLevel3(how: (i: number) => 'right' | 'twice') {
    openFromMenu(/3\. Styrkur og pH í títrun/);
    playLevel3(how);
  }

  it('has no closing screen, even when the level completes the set', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        level1Completed: true,
        level1Correct: 5,
        level1Total: 7,
        level2Completed: true,
        level2Correct: 4,
        level2Total: 6,
        level3Completed: false,
      })
    );
    render(<App />);
    const n = LEVEL3_TAUGHT.length;
    finishLevel3((i) => (i === 1 ? 'twice' : 'right'));

    // The shared result, for this level alone.
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('3. Styrkur og pH í títrun');
    expect(document.querySelector('[data-result]')!.textContent).toBe(`${n - 1} af ${n} rétt`);
    expect(text()).not.toContain('Til hamingju');
    expect(text()).not.toContain('Þú hefur lokið öllum stigum');
    expect(text()).not.toContain('🏆');
    expectNoRunningScore('result');

    press('Til baka í valmynd');
    expect(card(/1\. Títrunarferlar og litvísar/).textContent).toContain('✓ 5 af 7 rétt');
    expect(card(/2\. Títrun með litvísi/).textContent).toContain('✓ 4 af 6 rétt');
    expect(card(/3\. Styrkur og pH í títrun/).textContent).toContain(`✓ ${n - 1} af ${n} rétt`);
    expect(text()).toContain('Framvinda: 3 af 3 hlutum lokið');
    expect(text()).not.toContain('Þú hefur lokið öllum stigum');
    expectNoRunningScore('menu after the result');
  });

  it('records the level when its result opens, not when the student leaves it', () => {
    render(<App />);
    finishLevel3(() => 'right');
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    const n = LEVEL3_TAUGHT.length;
    expect(saved.level3Completed).toBe(true);
    expect(saved.level3Correct).toBe(n);
    expect(saved.level3Total).toBe(n);
    // The other levels are untouched: no level is marked done by another.
    expect(saved.level1Completed).toBe(false);
    expect(saved.level2Completed).toBe(false);
  });

  it('keeps the best count of a level when it is played again and goes worse', () => {
    const n = LEVEL3_TAUGHT.length;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        level1Completed: false,
        level2Completed: false,
        level3Completed: true,
        level3Correct: n - 1,
        level3Total: n,
      })
    );
    render(<App />);
    finishLevel3((i) => (i < 2 ? 'right' : 'twice'));
    // The run just played is what its result says.
    expect(document.querySelector('[data-result]')!.textContent).toBe(`2 af ${n} rétt`);
    press('Til baka í valmynd');
    expect(card(/3\. Styrkur og pH í títrun/).textContent).toContain(`✓ ${n - 1} af ${n} rétt`);
  });

  it('raises the count of a level played again and better, from "Æfa aftur" too', () => {
    const n = LEVEL3_TAUGHT.length;
    render(<App />);
    finishLevel3((i) => (i < 2 ? 'right' : 'twice'));
    press('Æfa aftur');
    expect(position()).toBe(`1/${n}`);
    playLevel3(() => 'right');
    press('Til baka í valmynd');
    expect(card(/3\. Styrkur og pH í títrun/).textContent).toContain(`✓ ${n} af ${n} rétt`);
  });
});
