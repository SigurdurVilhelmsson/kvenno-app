// @vitest-environment jsdom
/**
 * Level 3's bar, its last button and its result all count the same run.
 *
 * The level was written for a ten-item pool and hardcoded `10` in three places:
 * the header, the bar and the mastery threshold. The pool then grew — to 18 in
 * the old repo in January, to 41 with the February harvest — and the harvest
 * bounded a run at `LEVEL_3_RUN_LENGTH`, twelve. The loop bound and the maximum
 * score followed the run; those three did not. So a student read `Áskorun 11 / 10`
 * and `Áskorun 12 / 10`, and the bar was set to 110 % of its track.
 *
 * The level is on the shared parts now (`SectionBar`, `usePracticeRun`,
 * `ResultScreen`), which take the run's length from the run. This holds them
 * to it: the position, the bar, the word on the last button and the count on
 * the result screen.
 */

import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Level3 } from '../components/Level3';
import { level3Challenges, type Level3Challenge } from '../data/challenges';
import { LEVEL_3_RUN_LENGTH } from '../utils/level3Run';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();

// `null` draws the real run, so the first test sees exactly what a student sees.
const run = vi.hoisted(() => ({ current: null as Level3Challenge[] | null }));

vi.mock('../utils/level3Run', async (importOriginal) => {
  const real = await importOriginal<typeof import('../utils/level3Run')>();
  return {
    ...real,
    buildLevel3Run: (...args: Parameters<typeof real.buildLevel3Run>) =>
      run.current ?? real.buildLevel3Run(...args),
  };
});

/** A real-world item, the one type graded on the typed answer alone. */
function item(n: number): Level3Challenge {
  return {
    id: `TEST-${n}`,
    type: 'real_world',
    prompt: `Dæmi ${n}: Þú átt 2 kg af hveiti og hvert deig þarf 500 g. Hversu mörg deig?`,
    startValue: 2,
    startUnit: 'kg',
    portionSize: 500,
    portionUnit: 'g',
    expectedAnswer: 4,
    requireInteger: true,
    explanation: '2000 g ÷ 500 g = 4 deig.',
  };
}

const items = (count: number) => Array.from({ length: count }, (_, i) => item(i + 1));

/** The position the bar prints, `3/12`. */
function position(container: HTMLElement) {
  return container.textContent?.match(/\d+\/\d+/)?.[0];
}

// Found by its classes: `SectionBar` gives its line no role.
function barPercent(container: HTMLElement) {
  const bar = container.querySelector<HTMLElement>('.bg-kvenno-orange.h-full');
  if (!bar) throw new Error('progress line not found');
  return Number.parseFloat(bar.style.width);
}

function send(value: string) {
  fireEvent.change(screen.getByPlaceholderText('Sláðu inn svar'), { target: { value } });
  fireEvent.change(screen.getByPlaceholderText(/Fyrst breytti ég/), {
    target: { value: 'Ég umbreytti kílóum í grömm og deildi svo með skammtastærðinni.' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
}

/** Answer the problem on screen, then move on. */
function answerAndContinue(value: string) {
  send(value);
  fireEvent.click(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
}

function renderLevel(onComplete = vi.fn()) {
  const view = render(<Level3 onComplete={onComplete} onBack={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Byrja' }));
  return { ...view, onComplete };
}

describe('Level 3 counts the run it draws', () => {
  beforeEach(() => {
    run.current = null;
  });

  // Running this file from the game directory does not enable globals, so
  // clean up explicitly (see level3-realworld.test.tsx).
  afterEach(cleanup);

  it('tells the student how long a drawn run is', () => {
    const { container } = renderLevel();
    // A pool no bigger than a run is played whole, so the run is the smaller.
    const length = Math.min(LEVEL_3_RUN_LENGTH, level3Challenges.length);
    expect(position(container)).toBe(`1/${length}`);
  });

  it('agrees with itself on every problem: position, bar and the last button', () => {
    run.current = items(12);
    const { container, onComplete } = renderLevel();

    for (let k = 1; k <= 12; k++) {
      expect(position(container)).toBe(`${k}/12`);
      const percent = barPercent(container);
      expect(percent).toBeLessThanOrEqual(100);
      // jsdom prints a width to six significant digits.
      expect(percent).toBeCloseTo((k / 12) * 100, 3);

      send('4');
      const next = screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ });
      expect(next.textContent).toBe(k < 12 ? 'Næsta' : 'Sjá niðurstöður');
      expect(onComplete).not.toHaveBeenCalled();
      fireEvent.click(next);
    }

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(12, 12);
    expect(container.textContent).toContain('12 af 12 rétt');
  });

  it('counts a run shorter than ten out of its own length', () => {
    // A pool no bigger than a run is played whole (`buildLevel3Run`), so a
    // short run is a supported shape, not a hypothetical one.
    run.current = items(8);
    const { container, onComplete } = renderLevel();
    for (let k = 1; k <= 8; k++) answerAndContinue('4');

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(8, 8);
    expect(container.textContent).toContain('8 af 8 rétt');
  });

  it('counts over the whole run, not its first ten', () => {
    run.current = items(12);
    const { container, onComplete } = renderLevel();
    for (let k = 1; k <= 12; k++) answerAndContinue(k <= 9 ? '4' : '40');

    expect(onComplete).toHaveBeenCalledWith(9, 12);
    expect(container.textContent).toContain('9 af 12 rétt');
  });

  it('a run answered wrongly ends at none right', () => {
    run.current = items(12);
    const { container, onComplete } = renderLevel();
    for (let k = 1; k <= 12; k++) answerAndContinue('40');

    expect(onComplete).toHaveBeenCalledWith(0, 12);
    expect(container.textContent).toContain('0 af 12 rétt');
  });
});
