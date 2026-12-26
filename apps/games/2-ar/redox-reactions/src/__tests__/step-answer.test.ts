import { describe, expect, it } from 'vitest';

import { problems, STEPS, type HalfReactionStep } from '../data/half-reactions';
import { namesReactant } from '../utils/answers';
import { stepAnswer } from '../utils/step-answer';

/**
 * `Sýna svarið` opens the answer to the step at hand and to no other (Siggi, 2026-12-26). Until
 * then it opened one hint for the whole problem, so a student who opened it on step 2 had read
 * the answers of steps 3 and 4, and those still counted.
 */
const text = (index: number, step: HalfReactionStep) => stepAnswer(problems[index], step).join(' ');

describe("one step's answer", () => {
  it('states that step', () => {
    problems.forEach((problem, i) => {
      const { oxidationHalf: ox, reductionHalf: red } = problem;
      expect(text(i, 'identify')).toContain(`${ox.speciesDisplay} oxast`);
      expect(text(i, 'identify')).toContain(`${red.speciesDisplay} afoxast`);
      expect(text(i, 'write-ox')).toContain(`Rétt svar: ${ox.electrons} e⁻`);
      expect(text(i, 'write-red')).toContain(`Rétt svar: ${red.electrons} e⁻`);
      expect(text(i, 'balance')).toContain(
        `${problem.multiplierOx} fyrir oxun og ${problem.multiplierRed} fyrir afoxun`
      );
    });
  });

  it('gives no count of electrons before the steps that ask for them', () => {
    problems.forEach((_, i) => {
      expect(text(i, 'identify'), `problem ${i + 1}`).not.toMatch(/[0-9]\s?e⁻/);
    });
  });

  it('names one half-reaction and no multiplier on the two steps that write a half', () => {
    problems.forEach(({ oxidationHalf: ox, reductionHalf: red }, i) => {
      expect(text(i, 'write-ox')).not.toContain(red.speciesDisplay);
      expect(text(i, 'write-red')).not.toContain(ox.speciesDisplay);
      for (const step of ['write-ox', 'write-red'] as const) {
        expect(text(i, step)).not.toMatch(/fyrir (?:oxun|afoxun)|×|margfald/);
      }
    });
  });

  it('is said of every step, so every step can offer it', () => {
    problems.forEach((_, i) => {
      for (const step of STEPS) expect(text(i, step)).toMatch(/^Rétt svar: /);
    });
  });
});

describe('what the identify answer prints is a right answer', () => {
  // `2H⁺ afoxast` on problem 3 and `2Br⁻ oxast` on problem 5: marked wrong until 2026-12-26.
  it('is accepted as it is printed, and typed without superscripts', () => {
    for (const { oxidationHalf, reductionHalf } of problems) {
      for (const half of [oxidationHalf, reductionHalf]) {
        expect(namesReactant(half.speciesDisplay, half), half.speciesDisplay).toBe(true);
        expect(namesReactant(half.species, half), half.species).toBe(true);
      }
    }
    expect(namesReactant('2H+', problems[2].reductionHalf)).toBe(true);
    expect(namesReactant('2 Br-', problems[4].oxidationHalf)).toBe(true);
  });

  it('with another number in front it is not', () => {
    expect(namesReactant('3H+', problems[2].reductionHalf)).toBe(false);
    expect(namesReactant('2Zn', problems[0].oxidationHalf)).toBe(false);
  });
});
