// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import {
  TITLES,
  button,
  check,
  compound1,
  hasRunningScore,
  next,
  problem3,
  problems2,
  question2,
  result,
  scientific,
  seedRandom,
  setup,
  startLevel1,
  write,
  written,
} from './play';

/**
 * No running score while a student practises — mobile-pass decision 1 (b),
 * applied to this game. Part 2 paid 10 points an answer and showed them in its
 * header twice over, then ended on `Þú fékkst {n} af 100 stigum`; part 3 kept
 * `{n} rétt` in its header and ended on a fraction and a percentage. Each
 * level ends on the shared result screen with how many the student got right,
 * `N af M rétt`, and the menu shows that per level.
 *
 * The count is reported as the result screen opens, at any count
 * (`docs/game-ux-standard.md`). Part 2 used to need six of ten before its
 * `Ljúka stigi` appeared, and part 3 reported from a `Ljúka stigi` of its own
 * (mobile-pass decision 42 (c)); neither button exists now.
 */

setup();

describe('Part 1 counts right answers', () => {
  it('shows no tally while playing and ends with "N af 10 rétt"', () => {
    const onComplete = vi.fn();
    render(<Level1 title={TITLES[1]} onBack={vi.fn()} onComplete={onComplete} />);
    startLevel1();
    for (let i = 0; i < 10; i++) {
      expect(hasRunningScore()).toBe(false);
      expect(screen.getByLabelText(`${i + 1} af 10`)).toBeTruthy();
      write(i < 6 ? written(compound1().molarMass) : '5000');
      check();
      expect(hasRunningScore()).toBe(false);
      next();
    }
    expect(result()).toBe('6 af 10 rétt');
    expect(screen.getByRole('heading', { level: 1, name: TITLES[1] })).toBeTruthy();
    expect(onComplete).toHaveBeenCalledWith(6, 10);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('Part 2 counts right answers', () => {
  let reset: () => void;
  beforeEach(() => {
    reset = seedRandom();
  });
  afterEach(() => vi.restoreAllMocks());

  function play(rightAt: (i: number) => boolean) {
    const problems = problems2(reset);
    const onComplete = vi.fn();
    render(<Level2 title={TITLES[2]} onBack={vi.fn()} onComplete={onComplete} initialProgress />);
    problems.forEach((problem, i) => {
      expect(question2()).toBe(problem.questionText);
      expect(hasRunningScore()).toBe(false);
      write(scientific(rightAt(i) ? problem.correctAnswer : problem.correctAnswer * 3));
      check();
      expect(hasRunningScore()).toBe(false);
      next();
    });
    return onComplete;
  }

  it('ends with "7 af 10 rétt" and reports it as the result opens', () => {
    const onComplete = play((i) => i < 7);
    expect(result()).toBe('7 af 10 rétt');
    expect(document.body.textContent).not.toMatch(/stigum/);
    expect(onComplete).toHaveBeenCalledWith(7, 10);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('reports a run under six of ten too, with no button to finish the level', () => {
    const onComplete = play((i) => i < 5);
    expect(result()).toBe('5 af 10 rétt');
    expect(onComplete).toHaveBeenCalledWith(5, 10);
    expect(button(/Ljúka stigi/)).toBeNull();
    expect(button('Til baka í valmynd')).not.toBeNull();
    expect(button('Æfa aftur')).not.toBeNull();
  });
});

describe('Part 3 counts right answers', () => {
  it('shows no tally while playing and ends with "N af 8 rétt"', () => {
    const onComplete = vi.fn();
    render(<Level3 title={TITLES[3]} onBack={vi.fn()} onComplete={onComplete} />);
    for (let i = 0; i < 8; i++) {
      expect(hasRunningScore()).toBe(false);
      expect(screen.getByLabelText(`${i + 1} af 8`)).toBeTruthy();
      const { answer } = problem3();
      write(scientific(i % 2 === 0 ? answer : answer * 3));
      check();
      expect(hasRunningScore()).toBe(false);
      next();
    }
    expect(result()).toBe('4 af 8 rétt');
    expect(document.body.textContent).not.toMatch(/%|Árangur/);
    expect(onComplete).toHaveBeenCalledWith(4, 8);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(button(/Ljúka stigi/)).toBeNull();
  });

  it('deals the eight again, in a new order, from "Æfa aftur"', () => {
    render(<Level3 title={TITLES[3]} onBack={vi.fn()} onComplete={vi.fn()} />);
    for (let i = 0; i < 8; i++) {
      write(scientific(problem3().answer));
      check();
      next();
    }
    expect(result()).toBe('8 af 8 rétt');
    fireEvent.click(screen.getByRole('button', { name: 'Æfa aftur' }));
    expect(result()).toBeNull();
    expect(screen.getByLabelText('1 af 8')).toBeTruthy();
    expect(() => problem3()).not.toThrow();
  });
});

describe('the menu shows each level’s count', () => {
  const KEY = 'molhugtakidProgress';
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('shows "N af M rétt" for a level played since the change', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ level2Completed: true, level2Correct: 7, level2Total: 10 })
    );
    render(<App />);
    expect(screen.getByRole('button', { name: /2\. Í mól og til baka/ }).textContent).toContain(
      '✓ 7 af 10 rétt'
    );
  });

  it('shows "Lokið" with no count for a level finished before counts were kept', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ level1Completed: true, level2Completed: true, level3Completed: false })
    );
    render(<App />);
    const card = screen.getByRole('button', { name: /2\. Í mól og til baka/ });
    expect(card.textContent).toContain('✓ Lokið');
    expect(card.textContent).not.toMatch(/\d+ af \d+/);
    // And none at all on a level not played.
    expect(
      screen.getByRole('button', { name: /3\. Dæmi í þremur skrefum/ }).textContent
    ).not.toContain('✓');
  });

  it('names the three levels on cards of the kind every game has', () => {
    render(<App />);
    for (const level of [1, 2, 3] as const) {
      const card = document.querySelector(`[data-level-card="${level}"]`);
      expect(card?.textContent, String(level)).toContain(TITLES[level]);
    }
    // What the cards replaced: the learning-path box and the chips of tags.
    expect(document.body.textContent).not.toContain('Námsferillinn');
  });
});
