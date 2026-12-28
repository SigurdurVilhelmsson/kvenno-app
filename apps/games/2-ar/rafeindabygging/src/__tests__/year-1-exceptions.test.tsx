// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EXTRAS_NOTE, EXTRAS_OPEN, EXTRA_LABEL } from '@shared/components';

import App, { YEAR_1_LEVEL3 } from '../App';
import { periodicPuzzles } from '../data/periodic-configs';
import { advance, radios } from './playthrough';

/**
 * Cr and Cu in part 3, opened from the Year 1 list of games (`?ar=1`).
 *
 * The first-year course leaves out the two elements whose configuration breaks the rule. Siggi's
 * ruling, 2026-12-25: opened from Year 1 they "come last, marked Ítarefni and not counted". So
 * six elements are asked and counted, nothing before the result names an exception, and the
 * result offers a page on the two and a question on each. Opened from Year 2 the level is as it
 * was: the exceptions stand on the opening page and all eight elements count.
 */

const PROGRESS_KEY = 'rafeindabygging-progress';
/** A word that names the exceptions or the two elements. */
const EXCEPTION = /undantekn|\bCr\b|\bCu\b|Króm|Kopar|hálffyll/i;

// The guard on Byrja drops a press within 400 ms of a page opening, so time must pass.
let now = 0;
beforeEach(() => {
  now = 1_000;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState({}, '', '/');
  vi.restoreAllMocks();
});

function open(search: string) {
  window.history.replaceState({}, '', `/efnafraedi/2-ar/games/rafeindabygging.html${search}`);
  const { container } = render(<App />);
  const ui = within(container);
  const press = (name: string | RegExp) => {
    now += 1_000;
    fireEvent.click(ui.getByRole('button', { name }));
  };
  return {
    container,
    ui,
    press,
    card: () => container.querySelector('[data-level-card="3"]')?.textContent ?? '',
    openLevel: () => {
      now += 1_000;
      fireEvent.click(container.querySelector('[data-level-card="3"]') as HTMLElement);
    },
    mark: () => container.querySelector('[data-extra-mark]')?.textContent ?? null,
    result: () => container.querySelector('[data-result]')?.textContent ?? null,
    /** The element on screen, found by its atomic number. */
    puzzle: () => {
      const z = Number(/Sætistala (\d+)/.exec(container.textContent ?? '')?.[1]);
      return periodicPuzzles.find((p) => p.atomicNumber === z)!;
    },
  };
}
type Game = ReturnType<typeof open>;

/** Answers `count` items on the first try, right or wrong, and returns what each one showed. */
function answer(game: Game, count: number, right = true) {
  const seen: { element: string; before: string; after: string; mark: string | null }[] = [];
  for (let i = 0; i < count; i++) {
    const puzzle = game.puzzle();
    const before = game.container.textContent ?? '';
    const mark = game.mark();
    const option = radios(game.container).find(
      (o) => (o.textContent === puzzle.fullShorthand) === right
    )!;
    fireEvent.click(option);
    game.press('Athuga');
    seen.push({ element: puzzle.element, before, after: game.container.textContent ?? '', mark });
    now += 1_000;
    advance(game.ui);
  }
  return seen;
}

const saved = () => JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '{}');

describe('Part 3 opened from the Year 1 list', () => {
  it('counts the six elements that follow the rule, and names no exception before the result', () => {
    const game = open('?ar=1');
    expect(game.card()).toContain(YEAR_1_LEVEL3);
    expect(game.card()).not.toMatch(EXCEPTION);
    game.openLevel();
    expect(game.container.textContent).toContain('Dæmi: kóbalt');
    expect(game.container.textContent).not.toMatch(EXCEPTION);

    game.press('Byrja');
    const seen = answer(game, 6);
    expect(seen.map((s) => s.element)).toEqual(['Ca', 'Ti', 'Br', 'Sr', 'Fe', 'Se']);
    for (const { before, after, mark } of seen) {
      expect(before).not.toMatch(EXCEPTION);
      expect(after).not.toMatch(EXCEPTION);
      expect(mark).toBeNull();
    }
    expect(game.result()).toBe('6 af 6 rétt');
    expect(saved()).toMatchObject({ level3Completed: true, level3Correct: 6, level3Total: 6 });
  });

  it('names no exception in what a wrong shorthand is told either', () => {
    const game = open('?ar=1');
    game.openLevel();
    game.press('Byrja');
    for (const { after } of answer(game, 6, false)) expect(after).not.toMatch(EXCEPTION);
    expect(game.result()).toBe('0 af 6 rétt');
  });

  it('offers Cr and Cu after the result, taught first, marked and never counted', () => {
    const game = open('?ar=1');
    game.openLevel();
    game.press('Byrja');
    answer(game, 6);
    expect(game.container.textContent).toContain(EXTRAS_NOTE);

    game.press(EXTRAS_OPEN);
    const heading = game.ui.getByRole('heading', { level: 2 });
    expect(heading.textContent).toContain('Tvær undantekningar');
    expect(heading.textContent).toContain(EXTRA_LABEL);
    expect(game.container.textContent).toContain('[Ar] 4s¹ 3d⁵');
    expect(game.container.textContent).toContain('[Ar] 4s¹ 3d¹⁰');

    game.press('Byrja');
    const seen = answer(game, 2, false);
    expect(seen.map((s) => s.element)).toEqual(['Cr', 'Cu']);
    for (const { mark } of seen) expect(mark).toContain(EXTRA_LABEL);
    // Two wrong answers later the result is the one the six gave, and so is what is saved.
    expect(game.result()).toBe('6 af 6 rétt');
    expect(saved()).toMatchObject({ level3Correct: 6, level3Total: 6 });
    // They can be opened again, from their page.
    game.press(EXTRAS_OPEN);
    expect(game.ui.getByRole('heading', { level: 2 }).textContent).toContain('Tvær undantekningar');
  });

  it('drops the second tap of a double tap on Opna ítarefni', () => {
    const game = open('?ar=1');
    game.openLevel();
    game.press('Byrja');
    answer(game, 6);
    game.press(EXTRAS_OPEN);
    fireEvent.click(game.ui.getByRole('button', { name: 'Byrja' }));
    expect(game.ui.getByRole('heading', { level: 2 }).textContent).toContain('Tvær undantekningar');
  });

  it('starts the six again from Æfa aftur after the Ítarefni', () => {
    const game = open('?ar=1');
    game.openLevel();
    game.press('Byrja');
    answer(game, 6);
    game.press(EXTRAS_OPEN);
    game.press('Byrja');
    answer(game, 2);
    game.press('Æfa aftur');
    expect(answer(game, 6).map((s) => s.element)).toEqual(['Ca', 'Ti', 'Br', 'Sr', 'Fe', 'Se']);
    expect(game.result()).toBe('6 af 6 rétt');
  });
});

describe('Part 3 opened from the Year 2 list', () => {
  it('teaches the exceptions first and counts all eight, with no mark and nothing after', () => {
    const game = open('');
    expect(game.card()).toContain('tvær undantekningar, króm og kopar');
    game.openLevel();
    expect(game.container.textContent).toContain('Tvær undantekningar');
    expect(game.mark()).toBeNull();
    game.press('Byrja');
    const seen = answer(game, 8);
    expect(seen.map((s) => s.element)).toEqual(periodicPuzzles.map((p) => p.element));
    for (const { mark } of seen) expect(mark).toBeNull();
    expect(game.result()).toBe('8 af 8 rétt');
    expect(game.container.textContent).not.toContain(EXTRAS_OPEN);
  });
});

describe('a browser that has opened the level both ways', () => {
  it('never mixes a count of eight with a count of six', () => {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({
        level1Completed: false,
        level2Completed: false,
        level3Completed: true,
        level3Correct: 8,
        level3Total: 8,
      })
    );
    const game = open('?ar=1');
    expect(game.card()).toContain('8 af 8 rétt');
    game.openLevel();
    game.press('Byrja');
    answer(game, 6, false);
    expect(saved()).toMatchObject({ level3Correct: 0, level3Total: 6 });
    // Runs over the same six keep the best.
    game.press('Æfa aftur');
    answer(game, 6);
    game.press('Æfa aftur');
    answer(game, 6, false);
    expect(saved()).toMatchObject({ level3Correct: 6, level3Total: 6 });
    game.press('Til baka í valmynd');
    expect(game.card()).toContain('6 af 6 rétt');
  });
});
