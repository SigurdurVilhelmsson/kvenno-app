import { describe, expect, it } from 'vitest';

import { parseStudentNumber } from '@shared/utils';

import { LEVEL2_ROUNDS } from '../data/level2-puzzles';
import { LEVEL3_ROUNDS } from '../data/level3-puzzles';
import { BUFFER_PROBLEMS } from '../data/problems';
import { solveBuffer, solveStockRecipe } from '../engine/buffer';

/**
 * The hints of parts 2 and 3, and each puzzle's closing explanation.
 *
 * **Why this exists.** The hint tiers were typed by hand and were not touched
 * when grading moved to `engine/buffer.ts` or when Appendix D corrected the
 * ammonium pKa from 9,25 to 9,26, so on three of five puzzles the level marked
 * wrong the solution it had just revealed. The numbers are derived now, and
 * these tests read them back out of the text a student sees.
 *
 * Since 2026-12-22 a hint belongs to a step and never gives that step's answer
 * (`docs/game-ux-standard.md`): the worked solution is printed by the level
 * once the answer is out. A hint may quote what an earlier step found.
 */

const problemOf = (id: number) => BUFFER_PROBLEMS.find((p) => p.id === id)!;
const comma = (n: number, dp: number) => n.toFixed(dp).replace('.', ',');

/** Every `pKa = 4,74` or `pKa (4,74)` in `text`, but not the pH of `pH − pKa = 7,40 − 7,20`. */
const quotedPKa = (text: string) =>
  [...text.matchAll(/(?<!pH − )pKa(?: =| \()\s*(\d+,\d+)/g)].map((m) => parseStudentNumber(m[1]));

/** Every exponent written as `10^(0,26)` or `10^(−0,20)`. */
const exponents = (text: string) =>
  [...text.matchAll(/10\^\(([−-]?\d+,\d+)\)/g)].map((m) =>
    parseStudentNumber(m[1].replace('−', '-'))
  );

/** Two numbers with a sign of arithmetic between them: `7,40 − 7,20`, `0,1 ÷ 2,585`. */
const SUM = /\d\s*(?:[M·×÷+−/]\s*)+\(?\s*\d/;

/** A hint with its `10^(−0,40)` taken out: an exponent can read like the ratio it gives. */
const withoutExponents = (text: string) => text.replace(/10\^\([^)]*\)/g, '');

describe('Part 2 hints', () => {
  for (const puzzle of LEVEL2_ROUNDS.flat()) {
    const problem = problemOf(puzzle.problemId);
    const r = solveBuffer(problem);
    const steps = puzzle.stepHints;
    const all = [...Object.values(steps).flat(), puzzle.explanationIs].join(' ');
    const ratioText = comma(r.ratio, 2);

    describe(`puzzle ${puzzle.id} (problem ${problem.id})`, () => {
      it('has a hint for every step, each of them a sentence', () => {
        for (const step of ['stefna', 'hlutfall', 'massi'] as const) {
          expect(steps[step].length, step).toBeGreaterThan(0);
          for (const hint of steps[step]) expect(hint.trim().length, step).toBeGreaterThan(10);
        }
      });

      it('never says which way the pH lies before that step is answered', () => {
        // "pKa = 3,74, lægra en ediksýra" compares two acids, which is not the answer.
        for (const hint of steps.stefna) {
          expect(hint).not.toMatch(/pH er (hærra|lægra|jafnt)|meira (þarf )?af (sýru|basa)/i);
        }
      });

      it('never gives the ratio in a hint of the ratio step', () => {
        for (const hint of steps.hlutfall) expect(withoutExponents(hint)).not.toContain(ratioText);
      });

      it('never gives a mass in a hint of the mass step', () => {
        for (const hint of steps.massi) {
          expect(hint).not.toContain(`${comma(r.acidMass, 2)} g`);
          expect(hint).not.toContain(`${comma(r.baseMass, 2)} g`);
          expect(hint).not.toMatch(/= \d+,\d+ g\b/);
        }
      });

      it('closes on the ratio the level accepts', () => {
        const quoted = [...puzzle.explanationIs.matchAll(/= (\d+,\d{3})\./g)].map((m) =>
          parseStudentNumber(m[1])
        );
        expect(quoted).toHaveLength(1);
        expect(quoted[0]).toBeCloseTo(r.ratio, 3);
      });

      it('sets none of its own numbers into a formula in a hint', () => {
        // Such a hint leaves only arithmetic and would have to cost the count (the standard).
        for (const hint of Object.values(steps).flat()) expect(hint).not.toMatch(SUM);
      });

      it('quotes the pKa and the exponent the problem actually has', () => {
        const pKas = quotedPKa(all);
        expect(pKas.length).toBeGreaterThan(0);
        for (const q of pKas) expect(q).toBeCloseTo(problem.pKa, 2);
        for (const e of exponents(all)) expect(e).toBeCloseTo(problem.targetPH - problem.pKa, 2);
      });

      it('writes decimals with a comma', () => {
        expect([puzzle.taskIs, all].join(' ')).not.toMatch(/\d\.\d/);
      });
    });
  }
});

describe('Part 3 hints', () => {
  for (const puzzle of LEVEL3_ROUNDS.flat()) {
    const problem = problemOf(puzzle.problemId);
    const r = solveStockRecipe(problem, puzzle);
    const steps = puzzle.stepHints;
    const all = [...Object.values(steps).flat(), puzzle.explanationIs].join(' ');
    const ratioText = comma(r.ratio, 2);

    describe(`puzzle ${puzzle.id} (problem ${problem.id})`, () => {
      it('has a hint for every step, each of them a sentence', () => {
        for (const step of ['hlutfall', 'mol', 'rummal'] as const) {
          expect(steps[step].length, step).toBeGreaterThan(0);
          for (const hint of steps[step]) expect(hint.trim().length, step).toBeGreaterThan(10);
        }
      });

      it('never gives the ratio in a hint of the ratio step', () => {
        for (const hint of steps.hlutfall) expect(withoutExponents(hint)).not.toContain(ratioText);
      });

      it('never gives the moles in a hint of the mole step', () => {
        for (const hint of steps.mol) expect(hint).not.toMatch(/= 0,\d+ mól/);
      });

      it('never gives a volume in a hint of the volume step', () => {
        for (const hint of steps.rummal) expect(hint).not.toMatch(/\d+,\d+ mL/);
      });

      it('sets none of its own numbers into a formula in a hint', () => {
        for (const hint of Object.values(steps).flat()) expect(hint).not.toMatch(SUM);
      });

      it('closes on the volumes and the ratio the level prints', () => {
        const volumes = [...puzzle.explanationIs.matchAll(/(\d+,\d+) mL/g)].map((m) =>
          parseStudentNumber(m[1])
        );
        const ratios = [...puzzle.explanationIs.matchAll(/\b(\d+,\d{3})\b/g)].map((m) =>
          parseStudentNumber(m[1])
        );
        expect(ratios).toHaveLength(1);
        expect(ratios[0]).toBeCloseTo(r.ratio, 3);
        if (volumes.length) {
          expect(volumes).toHaveLength(2);
          // The sentence names the larger volume first, worked from the moles as printed.
          expect(volumes[0]).toBeCloseTo(Math.max(r.baseVolume, r.acidVolume), 0);
          expect(volumes[1]).toBeCloseTo(Math.min(r.baseVolume, r.acidVolume), 0);
        }
      });

      it('stores no answer of its own', () => {
        expect(Object.keys(puzzle)).not.toContain('correctAcidVolume');
        expect(Object.keys(puzzle)).not.toContain('correctBaseVolume');
        expect(Object.keys(puzzle)).not.toContain('correctWaterVolume');
      });

      it('writes decimals with a comma', () => {
        expect([puzzle.taskIs, all].join(' ')).not.toMatch(/\d\.\d/);
      });
    });
  }
});
