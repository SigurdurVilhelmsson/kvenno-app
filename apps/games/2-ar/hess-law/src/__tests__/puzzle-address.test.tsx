// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import App from '../App';
import {
  advance,
  answerLevel1,
  begin,
  clockPastNextGuard,
  EXTRAS,
  level1Options,
  retry,
  solvePuzzle,
  TAUGHT,
} from './level-play';
import { LEVEL1_TITLE } from '../components/Level1';
import { LEVEL2_TITLE, LIVE_SUM_PUZZLES, PUZZLE_ORDER, SUM_NOW_WAITS } from '../components/Level2';
import { CHALLENGES } from '../data/challenges';
import { PUZZLES } from '../data/puzzles';
import { puzzleFromAddress } from '../utils/puzzle-address';

/**
 * An address opens one puzzle of Stig 1 or Stig 2 (Siggi, 2026-12-24, decision card "Make all
 * eleven": "for a teacher who wants it on the board. Today puzzle 7 is reached by a wrong
 * check and `Sleppa` six times").
 *
 * `?stig=1&nr=3` is the third item of Stig 1, `?stig=2&nr=7` the seventh puzzle of Stig 2,
 * the Ítarefni puzzles numbered last. The puzzle opens alone: no teaching page before it, its
 * place in the level on the bar, the same tries and verdicts as in the level. It is not the
 * level's run, so it ends `Lokið` and the menu card keeps what it had. The way back is the
 * game's menu, and a level opened from there is the whole level.
 *
 * Queries are scoped to each rendered container (the repo runs vitest with `retry: 2`).
 */

const STORAGE_KEY = 'hess-law-progress';
const PAGE = '/efnafraedi/2-ar/games/hess-law.html';

clockPastNextGuard();
beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState({}, '', '/');
});

function open(search: string) {
  window.history.replaceState({}, '', `${PAGE}${search}`);
  const { container } = render(<App />);
  const ui = within(container);
  const menuCard = (level: string) =>
    container.querySelector<HTMLElement>(`[data-level-card="${level}"]`);
  const bar = () => container.querySelector('h1')?.textContent;
  const heading = () => container.querySelector('[data-item-start]')?.textContent ?? '';
  const place = () => container.querySelector('[aria-label*=" af "]')?.textContent;
  const result = () => container.querySelector('[data-result]')?.textContent;
  const liveSum = () => container.querySelector('[data-summed-equation]');
  const pickCard = () =>
    fireEvent.click(container.querySelector('[data-equation-select]') as HTMLElement);
  return { container, ui, menuCard, bar, heading, place, result, liveSum, pickCard };
}

describe('the address that names a puzzle', () => {
  it('is read for every item of Stig 1 and every puzzle of Stig 2', () => {
    CHALLENGES.forEach((_, i) =>
      expect(puzzleFromAddress(`?stig=1&nr=${i + 1}`)).toEqual({ level: 1, nr: i + 1 })
    );
    PUZZLES.forEach((_, i) =>
      expect(puzzleFromAddress(`?stig=2&nr=${i + 1}`)).toEqual({ level: 2, nr: i + 1 })
    );
    // The order of the two keys does not matter, and other keys are left alone.
    expect(puzzleFromAddress('?nr=2&stig=2&x=1')).toEqual({ level: 2, nr: 2 });
  });

  it('is no visit when it names no puzzle the level has', () => {
    for (const search of [
      '',
      '?stig=1',
      '?nr=3',
      '?stig=3&nr=1',
      '?stig=1&nr=0',
      `?stig=1&nr=${CHALLENGES.length + 1}`,
      `?stig=2&nr=${PUZZLES.length + 1}`,
      '?stig=2&nr=2.5',
      '?stig=2&nr=-1',
      '?stig=2&nr=tvo',
      '?stig=&nr=',
    ]) {
      expect(puzzleFromAddress(search), search).toBeNull();
    }
  });

  it('numbers the puzzles of Stig 2 in the level’s own order, the Ítarefni ones last', () => {
    expect(PUZZLE_ORDER).toEqual([...TAUGHT, ...EXTRAS]);
    expect(PUZZLE_ORDER).toHaveLength(PUZZLES.length);
  });
});

describe('Lögmál Hess opened at one item of Stig 1', () => {
  it('opens every item alone: no menu, no teaching page, its own place on the bar', () => {
    CHALLENGES.forEach((challenge, i) => {
      const { ui, menuCard, bar, heading, place } = open(`?stig=1&nr=${i + 1}`);
      expect(menuCard('level1')).toBeNull();
      expect(ui.queryByRole('button', { name: 'Byrja' })).toBeNull();
      expect(bar()).toBe(LEVEL1_TITLE);
      expect(heading()).toContain(challenge.title);
      expect(place()).toBe(`${i + 1}/${CHALLENGES.length}`);
      cleanup();
    });
  });

  it('ends on Lokið after a right answer, and records nothing', () => {
    const { ui, result, menuCard } = open('?stig=1&nr=3');
    answerLevel1(ui, level1Options(2).right);
    advance(ui);
    expect(result()).toBe('Lokið');
    expect(localStorage.getItem(STORAGE_KEY) ?? '').not.toContain('level1Completed":true');

    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(menuCard('level1')).not.toBeNull();
    expect(menuCard('level1')?.textContent).not.toMatch(/rétt|Lokið/);
  });

  it('ends on Lokið after the answer was printed too, with the same two tries', () => {
    const { ui, result, container } = open('?stig=1&nr=2');
    answerLevel1(ui, level1Options(1).wrongs[0]);
    retry(ui);
    answerLevel1(ui, level1Options(1).wrongs[1]);
    expect(container.textContent).toContain(level1Options(1).right);
    advance(ui);
    expect(result()).toBe('Lokið');
  });

  it('runs the same item again from Æfa aftur', () => {
    const { ui, heading, place } = open('?stig=1&nr=4');
    answerLevel1(ui, level1Options(3).right);
    advance(ui);
    fireEvent.click(ui.getByRole('button', { name: 'Æfa aftur' }));
    expect(heading()).toContain(CHALLENGES[3].title);
    expect(place()).toBe(`4/${CHALLENGES.length}`);
  });

  it('leads back to the menu, and the level opened there is the whole level', () => {
    const { ui, menuCard, heading, place } = open('?stig=1&nr=5');
    fireEvent.click(ui.getByRole('button', { name: '← Til baka' }));
    fireEvent.click(menuCard('level1')!);
    begin(ui);
    expect(heading()).toContain(CHALLENGES[0].title);
    expect(place()).toBe(`1/${CHALLENGES.length}`);
  });
});

describe('Lögmál Hess opened at one puzzle of Stig 2', () => {
  it('opens every puzzle alone, placed as the level places it, and it can be solved', () => {
    PUZZLE_ORDER.forEach((puzzle, i) => {
      const { ui, container, menuCard, bar, heading, place, result } = open(`?stig=2&nr=${i + 1}`);
      expect(menuCard('level2')).toBeNull();
      expect(bar()).toBe(LEVEL2_TITLE);
      expect(heading()).toContain(puzzle.title);
      const list = puzzle.extra ? EXTRAS : TAUGHT;
      expect(place()).toBe(`${list.indexOf(puzzle) + 1}/${list.length}`);
      // An Ítarefni puzzle carries its mark here as in the level.
      expect(!!container.querySelector('[data-item-start] [data-extra-mark]')).toBe(!!puzzle.extra);

      solvePuzzle(ui, container, puzzle);
      advance(ui);
      expect(result()).toBe('Lokið');
      // A visit offers no Ítarefni of its own and records nothing.
      expect(container.querySelector('[data-result-extras]')).toBeNull();
      expect(localStorage.getItem(STORAGE_KEY) ?? '').not.toContain('level2Completed":true');
      cleanup();
    });
  });

  it('shows the sum as it forms only in the puzzles that show it in the level', () => {
    PUZZLE_ORDER.forEach((puzzle, i) => {
      const { liveSum, pickCard } = open(`?stig=2&nr=${i + 1}`);
      pickCard();
      expect(!!liveSum(), `puzzle ${i + 1}`).toBe(!puzzle.extra && i < LIVE_SUM_PUZZLES);
      cleanup();
    });
  });

  it('says that the sum now waits on the first puzzle where it does, and only there', () => {
    PUZZLE_ORDER.forEach((_, i) => {
      const { container } = open(`?stig=2&nr=${i + 1}`);
      const note = container.querySelector('[data-sum-now-waits]');
      expect(note?.textContent ?? null, `puzzle ${i + 1}`).toBe(
        i === LIVE_SUM_PUZZLES ? SUM_NOW_WAITS : null
      );
      cleanup();
    });
  });

  it('leads back to the menu, and the level opened there starts at its first puzzle', () => {
    const { ui, menuCard, heading, place } = open(`?stig=2&nr=${PUZZLES.length}`);
    fireEvent.click(ui.getByRole('button', { name: '← Til baka' }));
    expect(menuCard('level2')?.textContent).not.toMatch(/rétt|Lokið/);
    fireEvent.click(menuCard('level2')!);
    expect(heading()).toContain(TAUGHT[0].title);
    expect(place()).toBe(`1/${TAUGHT.length}`);
  });
});

describe('Lögmál Hess opened by any other address', () => {
  it('opens on its menu', () => {
    for (const search of ['', '?stig=2', '?stig=2&nr=99', '?stig=4&nr=1']) {
      const { menuCard } = open(search);
      expect(menuCard('level1'), search).not.toBeNull();
      expect(menuCard('level2'), search).not.toBeNull();
      cleanup();
    }
  });
});
