// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import {
  check,
  isRight,
  next,
  options,
  playChoice,
  question,
  retry,
  rightAnswer,
  startLevel3,
  verdict,
} from './play';
import { LEVEL3_CHALLENGES } from '../components/Level3';

/**
 * Stig 3 rendered its options in data order. The answer sat at b in six of
 * the twelve questions and at d in none, so position alone beat chance. The
 * level now shuffles per question, as Stig 1 already did, and the options carry
 * no letters at all: they are the shared option list.
 *
 * Grading follows the option, not its place: these tests pick by what the data
 * says is right and read the verdict from the screen.
 *
 * Its polarity card also listed "H₂O (beygð) → skautuð" beneath the question
 * "Er vatn (H₂O) skautuð eða óskautuð sameind?"; the example for the molecule
 * on screen is held back until the question is settled, and so is everything
 * else that draws or names the answer.
 *
 * Queries are scoped to the rendered container (the repo runs vitest with
 * `retry: 2` and no RTL auto-cleanup).
 */

let unmount: (() => void) | null = null;

// Næsta ignores a press within 400 ms of appearing; these tests press it at once.
clockPastNextGuard();

beforeEach(() => {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  unmount?.();
  unmount = null;
});

function start() {
  const level = startLevel3();
  unmount = level.unmount;
  return level;
}

const rightAt = (container: HTMLElement) =>
  options(container).findIndex((o) => o.textContent === rightAnswer(container, 3));

describe('Stig 3 shuffles its options', () => {
  it('does not keep the answer in one place', () => {
    // Question 1 has its answer at c in the data. The chance that 30 mounts
    // all put it in the same place by luck is 4 × 4^-30.
    const positions = new Set<number>();
    for (let mount = 0; mount < 30; mount++) {
      const { container } = start();
      positions.add(rightAt(container));
      unmount?.();
      unmount = null;
    }
    expect(positions.size).toBeGreaterThan(1);
  });

  it('holds the order still across a second try', () => {
    const { ui, container } = start();
    const before = options(container).map((o) => o.textContent);
    fireEvent.click(options(container)[rightAt(container) === 0 ? 1 : 0]);
    check(ui);
    retry(ui);
    expect(options(container).map((o) => o.textContent)).toEqual(before);
  });

  it('puts no letters on the options', () => {
    const { container } = start();
    for (const option of options(container)) {
      expect(option.textContent).not.toMatch(/^[a-d]\./);
    }
  });
});

describe('grading follows the shuffle', () => {
  it('says Rétt! exactly when the option picked is the right one, and counts it', () => {
    for (let run = 0; run < 3; run++) {
      const { ui, container, onComplete } = start();
      let right = 0;
      for (let q = 0; q < 16; q++) {
        const position = (q + run) % 4;
        const correctAt = rightAt(container);
        expect(correctAt, `question ${q + 1}`).toBeGreaterThanOrEqual(0);
        fireEvent.click(options(container)[position]);
        check(ui);
        expect(isRight(container), `question ${q + 1}`).toBe(correctAt === position);
        if (correctAt === position) right++;
        next(ui);
      }
      expect(onComplete).toHaveBeenCalledWith(right, 16);
      unmount?.();
      unmount = null;
    }
  });

  it('colours no option right or wrong', () => {
    const { ui, container } = start();
    fireEvent.click(options(container)[0]);
    check(ui);
    for (const option of options(container)) {
      expect(option.className).not.toMatch(/green|red/);
    }
  });
});

describe('what answers the question waits for the last verdict', () => {
  /** Questions 1–4 are hybridization; question 5 asks whether water is polar. */
  function toWater() {
    const level = start();
    for (let q = 0; q < 4; q++) playChoice(level.ui, level.container, 3, 'correct');
    expect(question(level.container)).toMatch(/Er vatn \(H₂O\) skautuð/);
    return level;
  }
  const pickWrong = (container: HTMLElement) =>
    fireEvent.click(options(container)[rightAt(container) === 0 ? 1 : 0]);

  it('the polarity card does not answer the question on screen', () => {
    const { ui, container } = toWater();
    expect(container.textContent).not.toContain('H₂O (beygð) → skautuð');
    // The other examples stay.
    expect(container.textContent).toContain('CO₂ (línuleg) → óskautuð');
    // A first wrong try has a second coming: still held back.
    pickWrong(container);
    check(ui);
    expect(container.textContent).not.toContain('H₂O (beygð) → skautuð');
    retry(ui);
    fireEvent.click(options(container)[rightAt(container)]);
    check(ui);
    expect(container.textContent).toContain('H₂O (beygð) → skautuð');
  });

  it('the concept explanation comes with the last verdict, not the first wrong one', () => {
    const { ui, container } = toWater();
    pickWrong(container);
    check(ui);
    expect(verdict(container)).toContain('Rangt');
    expect(verdict(container)).not.toContain('Rétt svar');
    expect(container.textContent).not.toContain('Hugtakaútskýring');
    retry(ui);
    pickWrong(container);
    check(ui);
    expect(verdict(container)).toContain('Rétt svar: Skautuð');
    expect(container.textContent).toContain('Hugtakaútskýring');
    expect(container.textContent).toContain('Tvískautsvægin jafnast ekki út → skautuð sameind.');
  });

  it('the hybridization diagram too', () => {
    const { ui, container } = start();
    // The diagram is headed with the answer: "Svigrúmablöndun: sp³".
    const diagram = () => /Svigrúmablöndun: sp/.test(container.textContent ?? '');
    expect(diagram()).toBe(false);
    pickWrong(container);
    check(ui);
    expect(diagram()).toBe(false);
    retry(ui);
    fireEvent.click(options(container)[rightAt(container)]);
    check(ui);
    expect(diagram()).toBe(true);
  });

  it('no wrong option’s reason names the right option', () => {
    for (const challenge of LEVEL3_CHALLENGES) {
      const right = challenge.options.find((o) => o.correct)!;
      for (const option of challenge.options.filter((o) => !o.correct)) {
        expect(option.explanation, challenge.question).not.toMatch(/^Rétt/);
        // A reason may name the wrong option it belongs to, which can contain the right
        // one's text ("sp" inside "sp²"): look for the right text as a whole word.
        const whole = new RegExp(
          `(^|[^\\p{L}\\p{N}²³])${right.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\p{N}²³])`,
          'u'
        );
        if (!whole.test(option.text)) {
          expect(option.explanation, `${challenge.question} / ${option.text}`).not.toMatch(whole);
        }
      }
    }
  });
});
