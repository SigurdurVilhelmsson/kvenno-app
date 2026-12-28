import { describe, expect, it } from 'vitest';

import { formatDecimal } from '@shared/utils';

import { questions } from '../data/questions';
import type { GasLawQuestion, GasValue, Variable } from '../types';
import { celsiusSlip, deriveAnswer, isCelsiusSlip, statesCelsius } from '../utils/derive';
import { answerText, checkAnswer } from '../utils/gas-calculations';
import { celsiusLabel, givenLabel } from '../utils/given';

/**
 * Every stored answer follows from its own question, to the figures of its data.
 *
 * **Why this exists.** The answers were typed in by hand and nothing re-derived them.
 * Two had been worked with R = 0,0821 while the game states R = 0,08206: question 2's
 * 0,211 mol is 0,2116, and question 11's 0,946 atm is 0,9453, which is 0,945. Both sat
 * inside their tolerances, so no grade changed, but the hints and worked solutions
 * printed a last digit the student's own correct arithmetic could not reproduce.
 * `1-ar/reynsluformulur` and `3-ar/buffer-recipe-creator` derive for the same reason.
 *
 * **Figures (Siggi, 2026-12-24).** Every printed answer is rounded to the figures its data
 * has. Six answers carried three figures on two-figure data (3,82 L from 1,0 atm and
 * 0,15 mól), which is the habit Einingagreining's Markverðir stafir teaches against. Each is now
 * either rounded (3,8 L) or its data states a third figure (1,00 atm), and the tests below
 * count the figures of every given, so a new question cannot bring the habit back.
 *
 * The second state of a part 2 or 3 question is in its data (`second`), and the test
 * checks the scenario really states it, so the two cannot drift apart.
 */

const VARS: Variable[] = ['P', 'V', 'T', 'n'];

/**
 * Significant figures of a number as written, by the book's rules as Einingagreining
 * states them: leading zeros never count, and a whole number's trailing zeros are
 * ambiguous and are not counted (`150` is two, `4900` two, `360` two).
 */
function figuresOf(written: string): number {
  const digits = written.replace(/^[−-]/, '');
  const [whole, decimals] = digits.split(',');
  if (decimals !== undefined) return (whole + decimals).replace(/^0+/, '').length;
  return whole.replace(/^0+/, '').replace(/0+$/, '').length;
}

/**
 * The figures one given carries. A temperature stated in whole °C becomes a kelvin value
 * good to the unit by the rule for sums (27 + 273 = 300 K, three figures), which is why
 * the questions whose kelvin would end in an ambiguous zero state their °C.
 */
function givenFigures(variable: Variable, given: GasValue): number {
  if (variable === 'T' && given.celsius !== undefined) return String(given.value).length;
  return figuresOf(givenLabel(given));
}

/** Every value the question states, in either state. */
function stated(q: GasLawQuestion): [Variable, GasValue][] {
  const values: [Variable, GasValue][] = [];
  for (const state of [q.given, q.second ?? {}]) {
    for (const v of VARS) {
      const given = state[v];
      if (given) values.push([v, given]);
    }
  }
  return values;
}

/** The figures the answer may carry: as many as the least precise of its data. */
function dataFigures(q: GasLawQuestion): number {
  return Math.min(...stated(q).map(([v, given]) => givenFigures(v, given)));
}

/** `value` rounded to `figures` significant figures. */
function roundToFigures(value: number, figures: number): number {
  return Number(value.toPrecision(figures));
}

const cases = questions.map((q) => [q.id, q] as const);
const twoState = questions.filter((q) => q.gasLaw !== 'ideal');

describe('stored answers', () => {
  it('give every two-state question its second state, and no ideal-gas question one', () => {
    for (const q of questions) {
      expect(q.second !== undefined, `question ${q.id}`).toBe(q.gasLaw !== 'ideal');
    }
  });

  it.each(twoState.map((q) => [q.id, q] as const))(
    'question %i states its second-state values in its scenario',
    (_id, q) => {
      for (const v of VARS) {
        const given = q.second?.[v];
        if (!given) continue;
        const written =
          given.celsius !== undefined
            ? `${celsiusLabel(given.celsius)} °C`
            : `${givenLabel(given)} ${given.unit}`;
        expect(q.scenario_is, `question ${q.id} scenario lacks ${written}`).toContain(written);
      }
    }
  );

  it.each(cases)('question %i: the stored answer is the derived one, rounded', (_id, q) => {
    expect(q.answer).toBe(roundToFigures(deriveAnswer(q), dataFigures(q)));
  });

  it.each(cases)('question %i: the answer is printed to the figures of its data', (_id, q) => {
    expect(figuresOf(answerText(q)), answerText(q)).toBe(dataFigures(q));
  });

  it.each(cases)(
    'question %i: no given is a whole number whose figures cannot be counted, save one',
    (_id, q) => {
      // Question 6's 150 mól could be two figures or three. Its 1,0 atm has two, so the
      // answer has two either way, and it is the one whole number with a trailing zero left.
      const ambiguous = stated(q)
        .filter(([v, given]) => !(v === 'T' && given.celsius !== undefined))
        .map(([, given]) => givenLabel(given))
        .filter((label) => /^\d*0$/.test(label));
      expect(ambiguous).toEqual(q.id === 6 ? ['150'] : []);
    }
  );

  it.each(cases)(
    'question %i: the scenario asks nothing the answer field cannot take',
    (_id, q) => {
      // Question 11 asked "Hvað gerist við loftþrýsting þegar hitastigið lækkar?" — a
      // qualitative question about a temperature change its data does not contain — above
      // a field that grades one pressure at one temperature.
      expect(q.scenario_is).not.toMatch(/Hvað gerist/i);
    }
  );

  it.each(cases)('question %i: the worked solution ends on the stored answer', (_id, q) => {
    // answerText falls back to the stored number when the calculation does not end on it.
    const numbers = q.solution.calculation.match(/\d+(?:,\d+)?/g) ?? [];
    expect(numbers[numbers.length - 1]).toBe(answerText(q));
  });

  it.each(cases)(
    'question %i: a rounded answer is shown beside the number it was rounded from',
    (_id, q) => {
      const derived = deriveAnswer(q);
      const decimals = answerText(q).split(',')[1]?.length ?? 0;
      // Nothing to show where the calculator already reads the printed answer (4,5 L).
      if (Math.abs(derived - q.answer) < 0.5 * 10 ** -(decimals + 2)) return;
      const numbers = (q.solution.calculation.match(/\d+(?:,\d+)?/g) ?? []).map((n) =>
        Number(n.replace(',', '.'))
      );
      const unrounded = numbers.find(
        (n) => n !== q.answer && Math.abs(n - derived) < 0.01 * derived
      );
      // A three-figure answer whose unrounded value the solution does not print is one
      // the older data already wrote to its figures (question 4's 305 K).
      if (figuresOf(answerText(q)) === 3 && unrounded === undefined) return;
      expect(unrounded, `question ${q.id}: ${q.solution.calculation}`).toBeDefined();
      expect(q.solution.calculation).toContain('≈');
      expect(q.solution.steps.join(' ')).toMatch(/markverð/);
      expect(q.hints[q.hints.length - 1]).toMatch(/markverðum stöfum/);
    }
  );
});

describe('the grader', () => {
  it.each(cases)('question %i takes the printed answer and the unrounded one', (_id, q) => {
    expect(checkAnswer(q.answer, q.answer, q.tolerance)).toBe(true);
    expect(checkAnswer(deriveAnswer(q), q.answer, q.tolerance)).toBe(true);
    // The unrounded value written to three and to four figures, as a student copies it.
    for (const figures of [3, 4]) {
      const typed = roundToFigures(deriveAnswer(q), figures);
      expect(checkAnswer(typed, q.answer, q.tolerance), formatDecimal(typed)).toBe(true);
    }
  });

  it.each(cases)('question %i rejects nothing, half, double and a tenth off', (_id, q) => {
    for (const wrong of [0, q.answer / 2, q.answer * 2, q.answer * 0.9, q.answer * 1.1, NaN]) {
      expect(checkAnswer(wrong, q.answer, q.tolerance), String(wrong)).toBe(false);
    }
  });

  it.each(cases)('question %i keeps its tolerance near two percent', (_id, q) => {
    const share = q.tolerance / q.answer;
    expect(share).toBeGreaterThan(0.015);
    expect(share).toBeLessThan(0.025);
  });
});

describe('temperatures stated in °C', () => {
  const inCelsius = questions.filter(statesCelsius);

  it('are stated by some questions of every level, and not by most', () => {
    expect(inCelsius.map((q) => q.id)).toEqual([1, 6, 9, 10, 16, 18, 20, 21]);
  });

  it.each(cases)('question %i: every °C is a whole number and K = °C + 273', (_id, q) => {
    for (const [v, given] of stated(q)) {
      if (given.celsius === undefined) continue;
      expect(v).toBe('T');
      expect(Number.isInteger(given.celsius)).toBe(true);
      expect(given.value).toBe(given.celsius + 273);
      expect(given.unit).toBe('K');
    }
  });

  it.each(inCelsius.map((q) => [q.id, q] as const))(
    'question %i states its °C in the scenario and converts first in the worked solution',
    (_id, q) => {
      for (const [, given] of stated(q)) {
        if (given.celsius === undefined) continue;
        const celsius = celsiusLabel(given.celsius);
        expect(q.scenario_is).toContain(`${celsius} °C`);
        expect(q.scenario_is).not.toContain(`${given.value} K`);
        // The conversion comes before the numbers go into the law.
        const converts = q.solution.steps.findIndex((step) => step.startsWith('Breyta hitastig'));
        const substitutes = q.solution.steps.findIndex((step) => /^Setja inn/.test(step));
        expect(converts).toBeGreaterThanOrEqual(0);
        expect(converts).toBeLessThan(substitutes);
        expect(q.solution.steps.join(' ')).toContain(`${celsius} + 273 = ${given.value} K`);
        expect(q.solution.steps[substitutes]).toContain(`${given.value} K`);
      }
      // A hint before the substitution reminds the student to convert, without doing it.
      const early = q.hints.slice(0, -2).join(' ');
      expect(early).toContain('K = °C + 273');
      expect(early).not.toMatch(/\d+ \+ 273/);
    }
  );

  it.each(inCelsius.map((q) => [q.id, q] as const))(
    'question %i: the answer of a student who did not convert is recognised, and is wrong',
    (_id, q) => {
      const slip = celsiusSlip(q)!;
      expect(slip).toBeGreaterThan(0);
      expect(checkAnswer(slip, q.answer, q.tolerance)).toBe(false);
      expect(isCelsiusSlip(q, slip)).toBe(true);
      expect(isCelsiusSlip(q, Number(slip.toPrecision(2)))).toBe(true);
      expect(isCelsiusSlip(q, q.answer)).toBe(false);
      expect(isCelsiusSlip(q, deriveAnswer(q))).toBe(false);
    }
  );

  it('recognises no slip where the question states kelvin', () => {
    for (const q of questions.filter((x) => !statesCelsius(x))) {
      expect(celsiusSlip(q)).toBeNull();
      expect(isCelsiusSlip(q, q.answer)).toBe(false);
    }
  });

  it('gives the slips the arithmetic says', () => {
    const slipOf = (id: number) => celsiusSlip(questions.find((q) => q.id === id)!)!;
    // V = (0,15)(0,08206)(37)/(1,0)
    expect(slipOf(1)).toBeCloseTo(0.4554, 3);
    // V₂ = 3,0 × 177/27
    expect(slipOf(16)).toBeCloseTo(19.667, 2);
    // T₂ = 27 × 2,0 × 0,60
    expect(slipOf(21)).toBeCloseTo(32.4, 5);
    // V₂ = 5,0 × 2,0 × (−20/20), a negative volume: its size is what a student types.
    expect(slipOf(20)).toBeCloseTo(10, 5);
  });
});
