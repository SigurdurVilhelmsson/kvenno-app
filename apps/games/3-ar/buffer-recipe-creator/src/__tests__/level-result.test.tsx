// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { startMixture } from '../components/Level1';
import { LEVEL1_CHALLENGES, LEVEL3_PUZZLES } from '../data';
import { LEVEL2_ROUNDS } from '../data/level2-puzzles';
import { clockPastNextGuard } from './next-guard-clock';
import { onward, playLevel2, playLevel3, press } from './play';

/**
 * What the menu says about a level that has been played.
 *
 * Points went on 2026-10-03 (mobile-pass decision 1 (b)), and every level then
 * reported "Lokið", since none could end with a wrong answer: "Næsta" waited
 * for a right one. Parts 2 and 3 now have the standard's practice loop, so
 * a puzzle can end wrong and each level ends "N af M rétt"; the menu keeps the
 * best run. Part 1 has nothing to check and still reports "Lokið", as does a
 * level saved before counts existed.
 */

clockPastNextGuard();

const KEY = 'buffer-recipe-creator-progress';

beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

const card = (level: 1 | 2 | 3) => screen.getByRole('button', { name: new RegExp(`${level}\\. `) });
const saved = () => JSON.parse(localStorage.getItem(KEY)!);

function expectNoPoints(where: string) {
  const text = document.body.textContent ?? '';
  expect(text, where).not.toMatch(/Stig:\s*\d/);
  expect(text, where).not.toMatch(/\d+\s*stig\b/);
  expect(text, where).not.toContain('Heildarstig');
  expect(text, where).not.toContain('Leikir spilaðir');
}

/**
 * Back to the menu, and past the 200 ms a leaving screen stays mounted to fade:
 * a level opened again inside that time is the same one, still on its result.
 */
async function toMenu() {
  press('Til baka í valmynd');
  await act(() => new Promise((resolve) => setTimeout(resolve, 250)));
}

/** Plays part 2 from its card to its result, the first `wrong` puzzles printed. */
function playPart2(wrong: number, round = 0) {
  fireEvent.click(card(2));
  press('Byrja');
  LEVEL2_ROUNDS[round].forEach((puzzle, i) => {
    playLevel2(puzzle, i < wrong ? { masses: 'twice' } : {});
    onward();
  });
}

describe('the menu', () => {
  it('shows a level saved under the old points format as Lokið', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        level1Completed: true,
        level1Score: 540,
        level2Completed: true,
        level2Score: 300,
        level3Completed: false,
        level3Score: 0,
        totalGamesPlayed: 2,
      })
    );
    render(<App />);
    expect(card(1).textContent).toContain('Lokið');
    expect(card(2).textContent).toContain('Lokið');
    expect(card(2).textContent).not.toMatch(/af \d rétt/);
    expect(card(3).textContent).not.toContain('Lokið');
    expect(document.body.textContent).toContain('Framvinda: 2 af 3 hlutum lokið');
    expectNoPoints('menu');
  });

  it('marks part 1 "Lokið" once its six tasks are done, with no count', () => {
    render(<App />);
    expect(document.body.textContent).not.toContain('Framvinda:');
    fireEvent.click(card(1));
    LEVEL1_CHALLENGES.forEach((challenge, i) => {
      // One base molecule at a time, towards the band, from the task's own start.
      const { acid, base } = startMixture(i);
      const add = base / acid < challenge.targetRatioMin;
      const forward = () => screen.getByRole('button', { name: 'Áfram' }) as HTMLButtonElement;
      for (let taps = 0; forward().disabled && taps < 30; taps += 1) {
        press(add ? 'Bæta við basasameind' : 'Fjarlægja basasameind');
      }
      expectNoPoints(`task ${i + 1}`);
      fireEvent.click(forward());
    });
    expect(document.querySelector('[data-result]')?.textContent).toBe('Lokið');
    // Saved as the result opens, not when the student leaves it.
    expect(saved().level1Completed).toBe(true);
    press('Til baka í valmynd');
    expect(card(1).textContent).toContain('Lokið');
    expect(card(1).textContent).not.toMatch(/af \d rétt/);
    expect(document.body.textContent).toContain('Framvinda: 1 af 3 hlutum lokið');
    expectNoPoints('menu after part 1');
  });

  it('shows part 2 as its count, saved as the result opens', () => {
    render(<App />);
    playPart2(2);
    expect(document.querySelector('[data-result]')?.textContent).toBe('3 af 5 rétt');
    expect(saved().results.level2).toEqual({ correct: 3, total: 5 });
    expect(saved().level2Completed).toBe(true);
    press('Til baka í valmynd');
    expect(card(2).textContent).toContain('3 af 5 rétt');
    expect(card(1).textContent).not.toContain('Lokið');
    expectNoPoints('menu after part 2');
  });

  it('keeps the best run of a level', async () => {
    render(<App />);
    playPart2(1);
    await toMenu();
    expect(card(2).textContent).toContain('4 af 5 rétt');
    // A worse run leaves it standing.
    playPart2(3, 1);
    expect(document.querySelector('[data-result]')?.textContent).toBe('2 af 5 rétt');
    await toMenu();
    expect(card(2).textContent).toContain('4 af 5 rétt');
    // A better one replaces it, played again from the result screen.
    playPart2(4);
    press('Æfa aftur');
    LEVEL2_ROUNDS[1].forEach((puzzle) => {
      playLevel2(puzzle);
      onward();
    });
    await toMenu();
    expect(card(2).textContent).toContain('5 af 5 rétt');
    expect(saved().results.level2).toEqual({ correct: 5, total: 5 });
  });

  it('replaces "Lokið" from an old save with the count of a run', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ level1Completed: false, level2Completed: false, level3Completed: true })
    );
    render(<App />);
    expect(card(3).textContent).toContain('Lokið');
    fireEvent.click(card(3));
    press('Byrja');
    LEVEL3_PUZZLES.forEach((puzzle, i) => {
      playLevel3(puzzle, i === 0 ? { ratio: 'twice' } : {});
      onward();
    });
    press('Til baka í valmynd');
    expect(card(3).textContent).toContain('4 af 5 rétt');
    expect(document.body.textContent).toContain('Framvinda: 1 af 3 hlutum lokið');
  });

  it('leaves a level unmarked when the student goes back before its end', () => {
    render(<App />);
    fireEvent.click(card(2));
    press('Byrja');
    playLevel2(LEVEL2_ROUNDS[0][0]);
    onward();
    press('← Til baka');
    expect(card(2).textContent).not.toMatch(/Lokið|rétt/);
    expect(localStorage.getItem(KEY) === null || !saved().level2Completed).toBe(true);
  });
});
