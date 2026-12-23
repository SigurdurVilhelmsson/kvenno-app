import { describe, expect, it } from 'vitest';

import { ALL_PROBLEMS, problemById } from './play';
import {
  METHOD_TEXT,
  SIGN_RULE,
  SLIP_TEXT,
  slipValues,
  sumSlip,
  type SumSlip,
} from '../utils/slips';
import { calculateDeltaG, isDeltaGCorrect } from '../utils/thermo-calculations';

/**
 * The mistakes a wrong ΔG° is read as.
 *
 * A first wrong try is told what went wrong and never the answer
 * (`docs/game-ux-standard.md`). So a mistake may only be named for a number that is wrong,
 * the right answer may never be read as a mistake, and no sentence said on a first try may
 * hold a number from the answer.
 */

const SLIPS = Object.keys(SLIP_TEXT) as SumSlip[];
const comma = (x: number) => String(x).replace('.', ',');

/** Every problem at its own temperature and across the slider's range. */
const CASES = ALL_PROBLEMS.flatMap(({ problem }) =>
  [problem.defaultTemp, ...Array.from({ length: 101 }, (_, i) => 200 + 10 * i)].map((T) => ({
    problem,
    T,
    answer: calculateDeltaG(problem.deltaH, problem.deltaS, T),
  }))
);

describe('sumSlip', () => {
  it('covers every problem across the slider', () => {
    expect(CASES.length).toBe(30 * 102);
  });

  it('names no mistake for the right answer', () => {
    for (const { problem, T, answer } of CASES) {
      expect(sumSlip(answer, problem.deltaH, problem.deltaS, T), `id ${problem.id} at ${T}`).toBe(
        null
      );
    }
  });

  it('names a mistake only for a number the grader marks wrong', () => {
    let named = 0;
    for (const { problem, T, answer } of CASES) {
      const values = slipValues(problem.deltaH, problem.deltaS, T);
      for (const slip of SLIPS) {
        const found = sumSlip(values[slip], problem.deltaH, problem.deltaS, T);
        if (found === null) continue;
        named += 1;
        expect(
          isDeltaGCorrect(comma(values[slip]), answer),
          `id ${problem.id} at ${T} K: ${slip} = ${values[slip]}`
        ).toBe(false);
      }
    }
    // Or this proves nothing.
    expect(named).toBeGreaterThan(CASES.length * 3);
  });

  it('reads each mistake off the Haber process at 500 K', () => {
    // Id 11: ΔH° = −91,8 kJ/mól, ΔS° = −199 J/(mól·K); ΔG° = 7,7 kJ/mól at 500 K.
    const { problem } = problemById(11);
    const read = (typed: number) => sumSlip(typed, problem.deltaH, problem.deltaS, 500);
    expect(read(-91.8 + 500 * 199)).toBe('joule');
    expect(read(-91.8 + 227 * 0.199)).toBe('celsius');
    expect(read(-91.8 - 500 * 0.199)).toBe('plus');
    expect(read(-7.7)).toBe('formerki');
    expect(read(12345)).toBe(null);
    expect(read(Number.NaN)).toBe(null);
  });

  it('names no mistake that lands on the right answer', () => {
    // Where ΔS° is small, 273 K either way hardly moves ΔG°: methane burning (id 1) is
    // −800,4 kJ/mól at 310 K and −802,4 with the temperature in °C, which the grader's ±3
    // marks right. That is no mistake, and neither is the next one down the list that
    // happens to sit beside it.
    const { problem } = problemById(1);
    const celsius = slipValues(problem.deltaH, problem.deltaS, 310).celsius;
    expect(
      isDeltaGCorrect(comma(celsius), calculateDeltaG(problem.deltaH, problem.deltaS, 310))
    ).toBe(true);
    expect(sumSlip(celsius, problem.deltaH, problem.deltaS, 310)).toBe(null);

    let landed = 0;
    for (const { problem: p, T, answer } of CASES) {
      for (const value of Object.values(slipValues(p.deltaH, p.deltaS, T))) {
        if (!isDeltaGCorrect(comma(value), answer)) continue;
        landed += 1;
        expect(sumSlip(value, p.deltaH, p.deltaS, T), `id ${p.id} at ${T} K`).toBe(null);
      }
    }
    expect(landed).toBeGreaterThan(0);
  });
});

describe('what a first wrong try is told', () => {
  const sentences = [...Object.values(SLIP_TEXT), METHOD_TEXT, SIGN_RULE];

  it('holds no number but the two every sum here uses, 1000 and 273', () => {
    for (const sentence of sentences) {
      // `ΔG° < 0` and `ΔG° > 0` in the rule for reading a sign are not numbers from an answer.
      const rest = sentence.replace(/1000|273|[<>] 0/g, '');
      expect(rest, sentence).not.toMatch(/\d/);
    }
  });

  it('names no verdict as the answer', () => {
    for (const sentence of [...Object.values(SLIP_TEXT), METHOD_TEXT]) {
      expect(sentence).not.toMatch(/sjálfgeng|jafnvægi/i);
    }
    // The rule for reading a sign names all three, each with its condition.
    expect(SIGN_RULE.match(/ef ΔG°/g)).toHaveLength(3);
  });
});
