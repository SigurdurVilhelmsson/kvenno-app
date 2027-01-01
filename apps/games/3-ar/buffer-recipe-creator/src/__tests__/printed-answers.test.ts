import { describe, expect, it } from 'vitest';

import { parseStudentNumber } from '@shared/utils';

import { LEVEL2_ROUND_ITEMS } from '../components/Level2';
import { LEVEL3_ROUND_ITEMS } from '../components/Level3';
import { LEVEL3_ROUNDS } from '../data/level3-puzzles';
import { BUFFER_PROBLEMS } from '../data/problems';
import { solveStockRecipe } from '../engine/buffer';

/**
 * A second wrong try prints the step's answer, and the next step is worked
 * from it. So the level must accept what it has just printed: until 2026-09-22
 * part 2 marked wrong the solution its own hints revealed on three puzzles of
 * five. These tests read each printed answer back and grade it.
 */

/** The numbers an answer line carries, in the order of the step's fields. */
const printed = (answer: string, fields: number) => {
  // `[Basi]/[Sýra] = 10^(0,26) = 1,82.` carries its exponent first: the answer is the last.
  const all = [...answer.matchAll(/(?<![\^(−\d,])\d+,\d+(?![\d)])/g)].map((m) =>
    parseStudentNumber(m[0])
  );
  return all.slice(all.length - fields);
};

for (const [level, items] of [
  [2, LEVEL2_ROUND_ITEMS.flat()],
  [3, LEVEL3_ROUND_ITEMS.flat()],
] as const) {
  describe(`Stig ${level}`, () => {
    items.forEach((item, i) => {
      for (const step of item.steps) {
        it(`puzzle ${i + 1}, step ${step.key}: accepts the answer it prints`, () => {
          if (step.kind === 'choice') {
            expect(step.options.map((o) => o.id)).toContain(step.correct);
            return;
          }
          const values = printed(step.answer, step.fields.length);
          expect(values, step.answer).toHaveLength(step.fields.length);
          expect(step.grade(values).right, step.answer).toBe(true);
        });

        it(`puzzle ${i + 1}, step ${step.key}: prints an answer and a line that end as sentences`, () => {
          expect(step.answer.trim()).toMatch(/\.$/);
          expect(String(step.done).trim()).toMatch(/\.$/);
          expect(step.answer).not.toMatch(/\d\.\d/);
          expect(String(step.done)).not.toMatch(/\d\.\d/);
        });
      }
    });
  });
}

describe('3. Stuðpúði úr stofnlausnum', () => {
  it('works the blood-buffer recipe by hand', () => {
    // 0,1 M × 0,1 L = 0,01 mól; ratio 10^0,20 = 1,585, so acid 0,01 / 2,585.
    const puzzle = LEVEL3_ROUNDS.flat()[0];
    const r = solveStockRecipe(
      BUFFER_PROBLEMS.find((p) => p.id === puzzle.problemId)!,
      puzzle
    );
    expect(r.totalMoles).toBeCloseTo(0.01, 10);
    expect(r.acidMoles).toBeCloseTo(0.003869, 6);
    expect(r.acidVolume).toBeCloseTo(7.737, 3);
    expect(r.baseVolume).toBeCloseTo(12.263, 3);
    expect(r.waterVolume).toBeCloseTo(80, 6);
  });

  it('prints moles from which the volumes it accepts follow', () => {
    // The volume step is typed from the two moles the step before printed:
    // dividing those by the stock strengths must land inside the tolerance.
    LEVEL3_ROUND_ITEMS.flat().forEach((item, i) => {
      const puzzle = LEVEL3_ROUNDS.flat()[i];
      const moles = item.steps.find((s) => s.key === 'mol')!;
      const volumes = item.steps.find((s) => s.key === 'rummal')!;
      if (volumes.kind !== 'fields') throw new Error('the volume step is typed');
      const [acid, base] = printed(moles.answer, 2);
      const graded = volumes.grade([
        (acid / puzzle.stockAcidConc) * 1000,
        (base / puzzle.stockBaseConc) * 1000,
      ]);
      expect(graded.right, `puzzle ${puzzle.id}`).toBe(true);
    });
  });
});
