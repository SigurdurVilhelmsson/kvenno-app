import { describe, expect, it } from 'vitest';

import { LEVEL2_REACTIONS } from '../components/Level2';
import { YIELD_PROBLEMS } from '../data/yieldProblems';
import { calculateCorrectAnswer } from '../utils/calculations';
import {
  FEWER_IS_NOT_LIMITING,
  LARGER_QUOTIENT,
  MASS_FROM_EXCESS,
  MOLES_NOT_GRAMS,
  NOT_MULTIPLIED,
  NO_MOLE_RATIO,
  PERCENT_AS_FRACTION,
  PERCENT_INVERTED,
  PERCENT_METHOD,
  PERCENT_OVER_100,
  PRODUCTS_METHOD,
  RAW_COUNT,
  REACTANT_COEFFICIENT,
  SUM_OF_MASSES,
  THEORETICAL_METHOD,
  TIMES_METHOD,
  countAnswer,
  countSlip,
  countSlips,
  isRightMass,
  isRightPercent,
  limitingPickSlip,
  percentSlip,
  pickSlip,
  theoreticalSlip,
  theoreticalSlips,
} from '../utils/slips';

/**
 * What a wrong first try is told (`docs/game-ux-standard.md`): the mistake its
 * number makes, or the method, and never the answer. Every reason is held to
 * two things here: it is said only of the number that mistake gives, and no
 * sentence carries a digit of an answer.
 */

/** Counts as the two count levels deal them: whole multiples of the coefficients. */
const DEALS = LEVEL2_REACTIONS.flatMap((reaction) =>
  [
    [2, 4],
    [4, 2],
    [3, 4],
    [5, 3],
  ].map(([a, b]) => ({
    reaction,
    r1: reaction.reactant1.coeff * a,
    r2: reaction.reactant2.coeff * b,
  }))
);

const SENTENCES = [
  FEWER_IS_NOT_LIMITING,
  TIMES_METHOD,
  PRODUCTS_METHOD,
  LARGER_QUOTIENT,
  RAW_COUNT,
  NOT_MULTIPLIED,
  REACTANT_COEFFICIENT,
  THEORETICAL_METHOD,
  MASS_FROM_EXCESS,
  NO_MOLE_RATIO,
  MOLES_NOT_GRAMS,
  SUM_OF_MASSES,
  PERCENT_METHOD,
  PERCENT_INVERTED,
  PERCENT_AS_FRACTION,
];

describe('no reason states an answer', () => {
  it('carries no number but the 100 of a percentage', () => {
    for (const sentence of [...SENTENCES, PERCENT_OVER_100]) {
      expect(sentence.replace(/\b100\b/g, ''), sentence).not.toMatch(/\d/);
    }
  });

  it('says nothing at all for the answer itself', () => {
    // A slip that equals the right answer would tell a right student they erred.
    for (const { reaction, r1, r2 } of DEALS) {
      const answer = calculateCorrectAnswer(reaction, r1, r2);
      for (const type of ['times', 'products'] as const) {
        const right = countAnswer(type, reaction, answer);
        const method = type === 'times' ? TIMES_METHOD : PRODUCTS_METHOD;
        expect(countSlip(type, reaction, r1, r2, answer, right)).toBe(method);
      }
    }
    for (const problem of YIELD_PROBLEMS) {
      const { theoreticalGrams, percent } = problem.result;
      expect(theoreticalSlip(problem, theoreticalGrams)).toBe(THEORETICAL_METHOD);
      expect(percentSlip(problem, percent)).toBe(PERCENT_METHOD);
    }
  });
});

describe('Part 1: the pick', () => {
  it('speaks to the student who picked the reactant there is less of, and to no other', () => {
    let spoken = 0;
    for (const { reaction, r1, r2 } of DEALS) {
      const { limitingReactant } = calculateCorrectAnswer(reaction, r1, r2);
      const wrong =
        limitingReactant === reaction.reactant1.formula
          ? reaction.reactant2.formula
          : reaction.reactant1.formula;
      const [wrongCount, rightCount] = wrong === reaction.reactant1.formula ? [r1, r2] : [r2, r1];
      const said = pickSlip(reaction, r1, r2, wrong);
      if (wrongCount < rightCount) {
        expect(said).toBe(FEWER_IS_NOT_LIMITING);
        spoken++;
      } else {
        expect(said).toBeUndefined();
      }
    }
    expect(spoken, 'no deal where the more numerous reactant is limiting').toBeGreaterThan(0);
  });
});

describe('Part 2: a count', () => {
  it('names the higher quotient, the undivided count and the factor left out', () => {
    const seen = new Set<string>();
    for (const { reaction, r1, r2 } of DEALS) {
      const answer = calculateCorrectAnswer(reaction, r1, r2);
      for (const type of ['times', 'products'] as const) {
        const right = countAnswer(type, reaction, answer);
        for (const slip of countSlips(type, reaction, r1, r2, answer)) {
          if (slip.value === right) continue;
          const said = countSlip(type, reaction, r1, r2, answer, slip.value);
          // The first slip that gives this number is the one said.
          const first = countSlips(type, reaction, r1, r2, answer).find(
            (s) => s.value !== right && s.value === slip.value
          )!;
          expect(said).toBe(first.text);
          seen.add(said);
        }
      }
    }
    for (const reason of [LARGER_QUOTIENT, RAW_COUNT, NOT_MULTIPLIED, REACTANT_COEFFICIENT]) {
      expect(seen, `no deal reaches: ${reason}`).toContain(reason);
    }
  });

  it('holds each reason to the mistake it names', () => {
    for (const { reaction, r1, r2 } of DEALS) {
      const answer = calculateCorrectAnswer(reaction, r1, r2);
      const higher = Math.max(answer.timesFromR1, answer.timesFromR2);
      const times = countSlips('times', reaction, r1, r2, answer);
      for (const slip of times) {
        if (slip.text === LARGER_QUOTIENT) expect(slip.value).toBe(higher);
        if (slip.text === RAW_COUNT) expect([r1, r2]).toContain(slip.value);
      }
      const products = countSlips('products', reaction, r1, r2, answer);
      for (const slip of products) {
        if (slip.text === NOT_MULTIPLIED) expect(slip.value).toBe(answer.timesReactionRuns);
        if (slip.text === REACTANT_COEFFICIENT) {
          expect([
            answer.timesReactionRuns * reaction.reactant1.coeff,
            answer.timesReactionRuns * reaction.reactant2.coeff,
          ]).toContain(slip.value);
        }
      }
    }
  });

  it('falls back on the method for a number no mistake here makes', () => {
    const { reaction, r1, r2 } = DEALS[0];
    const answer = calculateCorrectAnswer(reaction, r1, r2);
    expect(countSlip('times', reaction, r1, r2, answer, 9999)).toBe(TIMES_METHOD);
    expect(countSlip('products', reaction, r1, r2, answer, 9999)).toBe(PRODUCTS_METHOD);
  });
});

describe('Part 3: the limiting reactant', () => {
  it('answers a wrong pick by which reactant was picked', () => {
    const seen = new Set<string>();
    for (const problem of YIELD_PROBLEMS) {
      const { reaction, result, gramsR1, gramsR2 } = problem;
      const wrongIsFirst = result.limitingFormula !== reaction.reactant1.formula;
      const wrong = wrongIsFirst ? reaction.reactant1.formula : reaction.reactant2.formula;
      const [wrongGrams, rightGrams] = wrongIsFirst ? [gramsR1, gramsR2] : [gramsR2, gramsR1];
      const [wrongMoles, rightMoles] = wrongIsFirst
        ? [result.molesR1, result.molesR2]
        : [result.molesR2, result.molesR1];
      const expected =
        wrongGrams < rightGrams
          ? /minna er af í grömmum/
          : wrongMoles < rightMoles
            ? /Mólfjöldinn einn og sér/
            : /Hvarfefnið sem meira er af í grömmum klárast ekki alltaf fyrst/;
      const said = limitingPickSlip(problem, wrong);
      expect(said).toMatch(expected);
      // It names neither reactant: the line above it does that.
      expect(said).not.toContain(result.limitingFormula);
      seen.add(String(expected));
    }
    // The lighter pick is the one the grams guess makes; it must be answered.
    expect(seen).toContain(String(/minna er af í grömmum/));
  });
});

describe('Part 3: the theoretical yield', () => {
  it('names the mistake each known wrong mass makes', () => {
    const seen = new Set<string>();
    for (const problem of YIELD_PROBLEMS) {
      const right = problem.result.theoreticalGrams;
      for (const slip of theoreticalSlips(problem)) {
        if (isRightMass(slip.value, right)) continue;
        const first = theoreticalSlips(problem).find(
          (s) => !isRightMass(s.value, right) && isRightMass(slip.value, s.value)
        )!;
        expect(theoreticalSlip(problem, slip.value)).toBe(first.text);
        seen.add(first.text);
      }
    }
    for (const reason of [MASS_FROM_EXCESS, NO_MOLE_RATIO, MOLES_NOT_GRAMS, SUM_OF_MASSES]) {
      expect(seen, `no problem reaches: ${reason}`).toContain(reason);
    }
  });

  it('the sum of the reactants is never the yield: something is always left over', () => {
    for (const problem of YIELD_PROBLEMS) {
      const sum = problem.gramsR1 + problem.gramsR2;
      expect(isRightMass(sum, problem.result.theoreticalGrams), problem.id).toBe(false);
      expect(theoreticalSlip(problem, sum)).not.toBe(THEORETICAL_METHOD);
    }
  });

  it('falls back on the method', () => {
    for (const problem of YIELD_PROBLEMS) {
      expect(theoreticalSlip(problem, 0.001)).toBe(THEORETICAL_METHOD);
    }
  });
});

describe('Part 3: the percent yield', () => {
  it('names the ratio turned over, the fraction and a yield over 100 %', () => {
    for (const problem of YIELD_PROBLEMS) {
      const { actualGrams, theoreticalGrams, percent } = problem.result;
      expect(percentSlip(problem, (theoreticalGrams / actualGrams) * 100)).toBe(PERCENT_INVERTED);
      expect(percentSlip(problem, percent / 100)).toBe(PERCENT_AS_FRACTION);
      expect(percentSlip(problem, 250)).toBe(PERCENT_OVER_100);
      expect(percentSlip(problem, 3)).toBe(PERCENT_METHOD);
    }
  });
});

describe('grading', () => {
  it('rejects zero, double, half and not-a-number on every graded step', () => {
    for (const problem of YIELD_PROBLEMS) {
      const { theoreticalGrams, percent } = problem.result;
      for (const wrong of [0, theoreticalGrams * 2, theoreticalGrams / 2, NaN]) {
        expect(isRightMass(wrong, theoreticalGrams), `${problem.id}: ${wrong} g`).toBe(false);
      }
      for (const wrong of [0, percent * 2, percent / 2, NaN]) {
        expect(isRightPercent(wrong, percent), `${problem.id}: ${wrong} %`).toBe(false);
      }
      expect(isRightMass(theoreticalGrams, theoreticalGrams)).toBe(true);
      expect(isRightPercent(percent, percent)).toBe(true);
      // The answer as the game prints it is taken.
      expect(isRightMass(Number(theoreticalGrams.toFixed(2)), theoreticalGrams)).toBe(true);
      expect(isRightPercent(Number(percent.toFixed(1)), percent)).toBe(true);
    }
  });
});
