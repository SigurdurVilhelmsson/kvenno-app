import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { ELEMENTS } from '../data/elements';
import { averageMass, ISOTOPE_SAMPLES } from '../data/isotopes';
import { clockPastNextGuard } from './next-guard-clock';
import {
  answerAnyhow,
  bySymbol,
  cell,
  check,
  next,
  options,
  question,
  retry,
  start,
  type,
  verdict,
} from './play';

// The action row ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

/**
 * The practice loop every game shares (`docs/game-ux-standard.md`), as this
 * game runs it since 2026-12-22: a wrong first try gets `Reyna aftur` beside
 * `Næsta` and a reason that does not give the answer, a right second try
 * counts, a second wrong try prints the answer, and a question with two
 * options has one try. Each level is one counted run that ends on the shared
 * result screen, and its card keeps the best run.
 */

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const retryButton = () => screen.queryByRole('button', { name: 'Reyna aftur' });
const result = () => document.querySelector('[data-result]')?.textContent;

/** The right pick for a part 2 question, read from its own text. */
function level1Answer(): { z: number } | { name: string } {
  const text = question();
  const found = text.match(/\(([A-Z][a-z]?)\) í lotukerfinu/);
  if (found) return { z: bySymbol(found[1]).atomicNumber };
  const place = text.match(/í lotu (\d+), flokki (\d+)/);
  if (place) {
    const el = ELEMENTS.find((e) => e.period === +place[1] && e.group === +place[2])!;
    return { z: el.atomicNumber };
  }
  return { name: bySymbol(text.match(/táknið (\S+)\?/)![1]).name };
}

function pickLevel1(right: boolean) {
  const answer = level1Answer();
  if ('z' in answer) {
    const other = answer.z === 1 ? 2 : 1;
    fireEvent.click(cell(right ? answer.z : other));
  } else {
    fireEvent.click(options().find((o) => (o.textContent === answer.name) === right)!);
  }
}

/** The answer to a typed part 1 question, read from its own text. */
function level3Answer(): number | string {
  const text = question();
  if (/meðalatómmassi/.test(text)) {
    const sample = ISOTOPE_SAMPLES.find((s) => text.includes(`% ${s.symbol}-`))!;
    return averageMass(sample).toFixed(2).replace('.', ',');
  }
  const ion = text.match(/\(([A-Z][a-z]?)([²³]?)([⁺⁻])\)/);
  if (ion) {
    const size = ion[2] === '²' ? 2 : ion[2] === '³' ? 3 : 1;
    return bySymbol(ion[1]).atomicNumber - (ion[3] === '⁺' ? size : -size);
  }
  const m = text.match(/\(([A-Z][a-z]?)(?:-(\d+))?\)/)!;
  const el = bySymbol(m[1]);
  return /nifteindir/.test(text) ? Number(m[2]) - el.atomicNumber : el.atomicNumber;
}

function answerLevel3(right: boolean) {
  const z = Number(question().match(/hefur (\d+) róteind(?:ir)? og/)?.[1]);
  if (z) fireEvent.click(cell(right ? z : z === 1 ? 2 : 1));
  else type(right ? level3Answer() : 999);
}

describe('2. Þekkja frumefni', () => {
  it('counts a right second try, and says so only in the verdict', () => {
    const onComplete = vi.fn();
    render(<Level1 onBack={() => {}} onComplete={onComplete} />);
    start();
    for (let i = 0; i < 10; i++) {
      pickLevel1(false);
      check();
      expect(verdict()!.textContent).toContain('Rangt');
      // A first wrong try: both buttons, and no element card or answer yet.
      expect(retryButton()).not.toBeNull();
      expect(verdict()!.textContent).not.toContain('Rétt svar');
      expect(screen.queryByText(/^Meðalatómmassi:/)).toBeNull();
      retry();
      pickLevel1(true);
      check();
      expect(verdict()!.textContent).toContain('Rétt');
      expect(retryButton()).toBeNull();
      next();
    }
    expect(onComplete).toHaveBeenCalledWith(10, 10);
    expect(result()).toBe('10 af 10 rétt');
  });

  it('prints the answer after a second wrong try, offers no third, and does not count it', () => {
    const onComplete = vi.fn();
    render(<Level1 onBack={() => {}} onComplete={onComplete} />);
    start();
    for (let i = 0; i < 10; i++) {
      pickLevel1(false);
      check();
      retry();
      pickLevel1(false);
      check();
      expect(verdict()!.textContent).toContain('Rétt svar:');
      expect(retryButton()).toBeNull();
      next();
    }
    expect(onComplete).toHaveBeenCalledWith(0, 10);
    expect(result()).toBe('0 af 10 rétt');
  });

  it('Næsta after a first wrong try moves on, uncounted', () => {
    const onComplete = vi.fn();
    render(<Level1 onBack={() => {}} onComplete={onComplete} />);
    start();
    for (let i = 0; i < 10; i++) {
      // The first three are passed over after one wrong try; the rest are right.
      pickLevel1(i >= 3);
      check();
      next();
    }
    expect(onComplete).toHaveBeenCalledWith(7, 10);
  });

  it('Æfa aftur starts a new run at the first question', () => {
    const onComplete = vi.fn();
    render(<Level1 onBack={() => {}} onComplete={onComplete} />);
    start();
    for (let i = 0; i < 10; i++) {
      pickLevel1(true);
      check();
      next();
    }
    fireEvent.click(screen.getByRole('button', { name: 'Æfa aftur' }));
    expect(screen.getByText('1/10')).toBeTruthy();
    expect(verdict()).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Athuga' }).disabled).toBe(true);
    for (let i = 0; i < 10; i++) {
      pickLevel1(i < 4);
      check();
      next();
    }
    expect(onComplete).toHaveBeenLastCalledWith(4, 10);
  });
});

describe('3. Flokkar og lotubundnir eiginleikar', () => {
  it('gives a two-option question one try and every other a second, and counts what the verdicts say', () => {
    const onComplete = vi.fn();
    let right = 0;
    let twoOption = 0;
    let secondTries = 0;
    render(<Level2 onBack={() => {}} onComplete={onComplete} />);
    start();
    for (let i = 0; i < 10; i++) {
      const count = options().length;
      fireEvent.click(options()[0]);
      check();
      let isRight = verdict()!.textContent!.includes('Rétt!');
      if (count === 2) {
        twoOption++;
        // Right or wrong, the answer is out: a second try would be a certainty.
        expect(retryButton()).toBeNull();
      } else if (!isRight) {
        expect(retryButton()).not.toBeNull();
        // The option picked is cleared, the others stay open.
        retry();
        expect(options().every((o) => o.getAttribute('aria-checked') === 'false')).toBe(true);
        fireEvent.click(options()[1]);
        check();
        secondTries++;
        isRight = verdict()!.textContent!.includes('Rétt!');
        expect(retryButton()).toBeNull();
      }
      if (isRight) right++;
      next();
    }
    // A run has two trend questions, each between two elements.
    expect(twoOption).toBe(2);
    expect(secondTries).toBeGreaterThan(0);
    expect(onComplete).toHaveBeenCalledWith(right, 10);
  });
});

describe('1. Atómbygging', () => {
  it('counts a right second try on every kind of question', () => {
    const onComplete = vi.fn();
    render(<Level3 onBack={() => {}} onComplete={onComplete} />);
    start();
    for (let i = 0; i < 12; i++) {
      answerLevel3(false);
      check();
      expect(verdict()!.textContent).toContain('Rangt');
      expect(retryButton()).not.toBeNull();
      // The worked answer, the particle counts and the isotope table wait.
      expect(screen.queryByText(/^Massatala = róteindir \+ nifteindir/)).toBeNull();
      expect(screen.queryByText(/^Samsætur /)).toBeNull();
      retry();
      answerLevel3(true);
      check();
      expect(verdict()!.textContent, question()).toContain('Rétt');
      next();
    }
    expect(onComplete).toHaveBeenCalledWith(12, 12);
    expect(result()).toBe('12 af 12 rétt');
  });

  it('keeps the average mass off the table until the answer is out', () => {
    render(<Level3 onBack={() => {}} onComplete={() => {}} />);
    start();
    let seen = 0;
    for (let i = 0; i < 12; i++) {
      const average = /meðalatómmassi/.test(question());
      const masses = () => screen.queryAllByText(/^\d+,\d$/).length;
      if (average) {
        seen++;
        expect(masses()).toBe(0);
        type(999);
        check();
        // A first wrong try: still masked, or the second try is read off the table.
        expect(masses()).toBe(0);
        retry();
        type(String(level3Answer()));
        check();
        expect(masses()).toBe(ELEMENTS.length);
      } else {
        answerLevel3(true);
        check();
      }
      next();
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('the menu', () => {
  const card = (level: number) => document.querySelector(`[data-level-card="${level}"]`)!;

  it('shows the best run on a card, and Lokið for a level finished before runs were counted', () => {
    localStorage.setItem(
      'lotukerfidProgress',
      JSON.stringify({
        level1Completed: true,
        level2Completed: true,
        level2Correct: 7,
        level2Total: 10,
        level3Completed: false,
      })
    );
    render(<App />);
    expect(card(1).textContent).toContain('Lokið');
    expect(card(2).textContent).toContain('7 af 10 rétt');
    expect(card(3).textContent).not.toMatch(/Lokið|rétt/);
  });

  it('keeps the best run when a later one is worse, and the card names the level as its bar does', () => {
    localStorage.setItem(
      'lotukerfidProgress',
      JSON.stringify({
        level1Completed: true,
        level1Correct: 6,
        level1Total: 10,
        level2Completed: false,
        level3Completed: false,
      })
    );
    render(<App />);
    fireEvent.click(card(1));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('2. Þekkja frumefni');
    start();
    let right = 0;
    for (let i = 0; i < 10; i++) {
      answerAnyhow();
      if (retryButton()) {
        retry();
        answerAnyhow();
      }
      if (verdict()!.textContent!.includes('Rétt!')) right++;
      next();
    }
    // Vetni and the first option are right now and then, never six times in ten.
    expect(right).toBeLessThan(6);
    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(card(1).textContent).toContain('6 af 10 rétt');
  });

  it('has no site header on a level, and one way back', () => {
    render(<App />);
    expect(document.querySelector('header')).not.toBeNull();
    fireEvent.click(card(2));
    expect(document.querySelector('header')).toBeNull();
    expect(screen.getAllByRole('button', { name: /Til baka/ })).toHaveLength(1);
  });
});
