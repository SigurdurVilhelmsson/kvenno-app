// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import App from '../App';
import { YIELD_PROBLEMS } from '../data/yieldProblems';
import {
  PROGRESS_KEY,
  TITLES,
  answer1,
  begin,
  check,
  count2,
  next,
  playProblem3,
  press,
  result,
  setup,
  write,
} from './play';

setup();

/**
 * What the menu remembers of a level, and when.
 *
 * A level's result screen is its end, so the run is recorded as that screen
 * opens: there is no button to press first, and a student who closes the tab on
 * `5 af 8 rétt` has those five. The best run is kept, the menu prints it on the
 * level's card, and a level left by `Til baka` records nothing.
 */

type Level = 1 | 2 | 3;

const STEPS = YIELD_PROBLEMS.length * 3;

const card = (level: Level | 'alOgKopar') =>
  document.querySelector(`[data-level-card="${level}"]`) as HTMLElement;
const open = (level: Level) => fireEvent.click(card(level));
const saved = () => JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '{}');
const save = (progress: object) => localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));

/** Plays part 1 to its result with `right` of the eight right. */
function playPart1(right: number) {
  open(1);
  begin();
  for (let q = 0; q < 8; q++) answer1(q < right);
}

/** Plays part 2 to its result with `right` of the eight right at once, the rest left wrong. */
function playPart2(right: number) {
  open(2);
  for (let q = 0; q < 8; q++) {
    write(q < right ? String(count2().answer) : '9999');
    check();
    next();
  }
}

/** Plays part 3 to its result with every step of `right` problems right. */
function playPart3(right: number) {
  open(3);
  begin();
  for (let p = 0; p < YIELD_PROBLEMS.length; p++) {
    playProblem3(p < right ? [true, true, true] : [false, false, false]);
  }
}

describe('the menu', () => {
  it('names each level as the level names itself, in the order they are taught', () => {
    render(<App />);
    const cards = [...document.querySelectorAll('[data-level-card]')];
    expect(cards.map((c) => c.getAttribute('data-level-card'))).toEqual([
      'blodrur',
      '1',
      '2',
      'moltafla',
      '3',
      'blad',
      'alOgKopar',
    ]);
    for (const level of [1, 2, 3] as const) {
      expect(card(level).textContent).toContain(TITLES[level]);
      open(level);
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(TITLES[level]);
      // A section has its own bar and no game header.
      expect(screen.queryByRole('banner')).toBeNull();
      press(/Til baka/);
    }
  });

  it('shows no result on a level not yet played, and no tally of levels', () => {
    render(<App />);
    for (const level of [1, 2, 3] as const) {
      expect(card(level).textContent).not.toMatch(/rétt|Lokið/);
    }
    expect(document.body.textContent).not.toMatch(/\d\/3/);
  });
});

describe('a level is recorded as its result opens', () => {
  it('1. Hvort klárast fyrst?', () => {
    render(<App />);
    playPart1(5);
    expect(result()).toBe('5 af 8 rétt');
    // Before any button of the result is pressed.
    expect(saved()).toMatchObject({ level1Completed: true, level1Correct: 5, level1Total: 8 });
    press('Til baka í valmynd');
    expect(card(1).textContent).toContain('5 af 8 rétt');
    expect(card(2).textContent).not.toMatch(/rétt|Lokið/);
  });

  it('2. Hve mikið myndast?', () => {
    render(<App />);
    playPart2(6);
    expect(result()).toBe('6 af 8 rétt');
    expect(saved()).toMatchObject({ level2Completed: true, level2Correct: 6, level2Total: 8 });
    press('Til baka í valmynd');
    expect(card(2).textContent).toContain('6 af 8 rétt');
  });

  it('part 3, by steps', () => {
    render(<App />);
    playPart3(3);
    expect(result()).toBe(`9 af ${STEPS} rétt`);
    expect(saved()).toMatchObject({ level3Completed: true, level3Correct: 9, level3Total: STEPS });
    press('Til baka í valmynd');
    expect(card(3).textContent).toContain(`9 af ${STEPS} rétt`);
  });

  it('part 3 with nothing right is finished all the same', () => {
    render(<App />);
    playPart3(0);
    expect(saved()).toMatchObject({ level3Completed: true, level3Correct: 0, level3Total: STEPS });
    press('Til baka í valmynd');
    expect(card(3).textContent).toContain(`0 af ${STEPS} rétt`);
  });
});

describe('the best run is kept', () => {
  it('a worse run does not lower it, a better one raises it', () => {
    save({ level1Completed: true, level1Correct: 6, level1Total: 8, level2Completed: false });
    render(<App />);
    playPart1(3);
    expect(result()).toBe('3 af 8 rétt');
    expect(saved().level1Correct).toBe(6);
    press('Æfa aftur');
    for (let q = 0; q < 8; q++) answer1(true);
    expect(saved().level1Correct).toBe(8);
    press('Til baka í valmynd');
    expect(card(1).textContent).toContain('8 af 8 rétt');
  });

  it('a run played again from its result is recorded too', () => {
    render(<App />);
    playPart2(2);
    expect(saved().level2Correct).toBe(2);
    press('Æfa aftur');
    for (let q = 0; q < 8; q++) {
      write(String(count2().answer));
      check();
      next();
    }
    expect(saved().level2Correct).toBe(8);
  });
});

describe('progress saved before counts were kept', () => {
  it('shows a level with points and no count as done, with no number', () => {
    save({ level1Completed: true, level1Score: 50, level2Completed: false, totalGamesPlayed: 1 });
    render(<App />);
    expect(card(1).textContent).toContain('Lokið');
    expect(card(1).textContent).not.toMatch(/\d+ af \d+/);
    expect(card(1).textContent).not.toContain('50');
  });

  it('takes old part 3 points for the level having been played', () => {
    save({ level1Completed: false, level2Completed: false, level3BestScore: 120 });
    render(<App />);
    expect(card(3).textContent).toContain('Lokið');
    expect(card(3).textContent).not.toContain('120');
  });
});

describe('a level left before its end', () => {
  it('records nothing', () => {
    render(<App />);
    open(1);
    begin();
    for (let q = 0; q < 3; q++) answer1(true);
    press(/Til baka/);
    expect(saved().level1Completed ?? false).toBe(false);
    expect(card(1).textContent).not.toMatch(/rétt|Lokið/);
  });
});

describe('the result screen', () => {
  it('drops a press that comes within 400 ms of opening', () => {
    // The clock is moved by hand here: the last Næsta and the press after it
    // are one double tap.
    let now = performance.now() + 1000;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => now);
    const later = () => {
      now += 1000;
    };
    render(<App />);
    open(1);
    later();
    begin();
    for (let q = 0; q < 8; q++) {
      later();
      fireEvent.click(screen.getAllByRole('radio')[0]);
      check();
      later();
      next();
    }
    expect(result()).not.toBeNull();
    press('Til baka í valmynd');
    expect(result(), 'the double tap left the result').not.toBeNull();
    press('Æfa aftur');
    expect(result()).not.toBeNull();
    later();
    press('Til baka í valmynd');
    expect(card(1)).not.toBeNull();
    clock.mockRestore();
  });
});

describe('Endurstilla', () => {
  const reset = () => screen.queryByRole('button', { name: 'Endurstilla' });

  it('is not offered while there is nothing to clear', () => {
    render(<App />);
    expect(reset()).toBeNull();
  });

  it('asks first, and clears every level and the bench', () => {
    save({
      level1Completed: true,
      level1Correct: 8,
      level1Total: 8,
      level2Completed: false,
      alOgKoparCorrect: 4,
      alOgKoparTotal: 9,
    });
    render(<App />);
    fireEvent.click(reset()!);
    fireEvent.click(screen.getByRole('button', { name: 'Hætta við' }));
    expect(card(1).textContent).toContain('8 af 8 rétt');

    fireEvent.click(reset()!);
    fireEvent.click(screen.getByRole('button', { name: 'Já, endurstilla' }));
    expect(card(1).textContent).not.toMatch(/rétt|Lokið/);
    expect(card('alOgKopar').textContent).not.toMatch(/af \d+ rétt/);
    expect(reset()).toBeNull();
  });

  it('is offered after the bench alone', () => {
    save({
      level1Completed: false,
      level2Completed: false,
      alOgKoparCorrect: 2,
      alOgKoparTotal: 9,
    });
    render(<App />);
    expect(reset()).not.toBeNull();
  });
});
