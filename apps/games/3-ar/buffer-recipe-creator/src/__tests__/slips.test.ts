import { describe, expect, it } from 'vitest';

import { LEVEL2_ROUND_ITEMS } from '../components/Level2';
import { LEVEL3_ROUND_ITEMS } from '../components/Level3';
import type { FieldsStep, StepItem } from '../components/StepPractice';
import { LEVEL2_ROUNDS } from '../data/level2-puzzles';
import { LEVEL3_ROUNDS } from '../data/level3-puzzles';
import { BUFFER_PROBLEMS } from '../data/problems';
import { solveBuffer, solveStockRecipe } from '../engine/buffer';
import {
  RATIO_METHOD,
  RATIO_SLIP_TEXT,
  VOLUME_SLIP_TEXT,
  massSlip,
  massSlipText,
  molesSlip,
  molesSlipText,
  pairOff,
  ratioSlip,
  volumeSlip,
} from '../engine/slips';

/**
 * What a first wrong verdict says (`docs/game-ux-standard.md`): what is wrong,
 * never the answer. Where the number typed is one a known mistake makes, the
 * verdict names the mistake; these tests make each mistake on every puzzle and
 * hold the sentence to that, and hold that no sentence carries the step's answer.
 */

const problemOf = (id: number) => BUFFER_PROBLEMS.find((p) => p.id === id)!;
const comma = (n: number, dp: number) => n.toFixed(dp).replace('.', ',');

const fields = (item: StepItem, key: string) =>
  item.steps.find((s) => s.key === key && s.kind === 'fields') as FieldsStep;

/** Every number in a sentence, read as a student would type it. */
const numbersIn = (text: string) =>
  [...text.matchAll(/\d+(?:,\d+)?/g)].map((m) => Number(m[0].replace(',', '.')));

/** No number in `text` is within one per cent of an answer. */
function expectNoAnswer(text: string, answers: number[], where: string) {
  for (const n of numbersIn(text)) {
    for (const a of answers) {
      expect(Math.abs(n - a) / a, `${where}: "${text}" gives ${a}`).toBeGreaterThan(0.01);
    }
  }
}

describe('the ratio step', () => {
  const cases = [
    ...LEVEL2_ROUNDS.flat().map((p, i) => ({
      puzzle: p,
      item: LEVEL2_ROUND_ITEMS.flat()[i],
      level: 2,
    })),
    ...LEVEL3_ROUNDS.flat().map((p, i) => ({
      puzzle: p,
      item: LEVEL3_ROUND_ITEMS.flat()[i],
      level: 3,
    })),
  ];
  for (const { puzzle, item, level } of cases) {
    const problem = problemOf(puzzle.problemId);
    const diff = problem.targetPH - problem.pKa;
    const ratio = Math.pow(10, diff);
    const step = fields(item, 'hlutfall');
    const where = `part ${level}, puzzle ${puzzle.id}`;

    it(`${where}: accepts the ratio and names each known mistake`, () => {
      expect(step.grade([ratio]).right).toBe(true);
      // pH = pKa makes every mistake below land on the answer itself.
      if (Math.abs(diff) < 0.01) return;
      const made: [number, string][] = [
        [Math.pow(10, -diff), RATIO_SLIP_TEXT.ofugt],
        [Math.abs(diff), RATIO_SLIP_TEXT.mismunur],
        [Math.exp(diff), RATIO_SLIP_TEXT.e],
        [problem.targetPH / problem.pKa, RATIO_SLIP_TEXT.deilt],
      ];
      for (const [value, sentence] of made) {
        const graded = step.grade([value]);
        // A mistake that lands inside the tolerance is simply right.
        if (graded.right) continue;
        expect(ratioSlip(value, problem.targetPH, problem.pKa), where).not.toBeNull();
        expect(Object.values(RATIO_SLIP_TEXT), where).toContain(graded.reason);
        // Two mistakes can make the same number; the first named is the one printed.
        if (graded.reason !== sentence) continue;
        expectNoAnswer(graded.reason, [ratio], where);
      }
    });

    it(`${where}: tells any other wrong number the method, without the ratio`, () => {
      const graded = step.grade([99]);
      expect(graded.right).toBe(false);
      expect(graded.reason).toBe(RATIO_METHOD);
      expectNoAnswer(graded.reason, [ratio], where);
    });

    it(`${where}: rejects zero-like, double and half`, () => {
      for (const value of [1e-9, ratio * 2, ratio / 2]) {
        expect(step.grade([value]).right, `${value}`).toBe(false);
      }
    });
  }
});

describe('Part 2, the masses', () => {
  LEVEL2_ROUNDS.flat().forEach((puzzle, i) => {
    const problem = problemOf(puzzle.problemId);
    const r = solveBuffer(problem);
    const total = problem.totalConcentration * problem.volume;
    const step = fields(LEVEL2_ROUND_ITEMS.flat()[i], 'massi');
    const ratioText = comma(r.ratio, 3);
    const truth = {
      totalMoles: total,
      acidMoles: r.acidMoles,
      baseMoles: r.baseMoles,
      acidMolarMass: problem.acidMolarMass,
      baseMolarMass: problem.baseMolarMass,
    };
    const where = `puzzle ${puzzle.id}`;
    const { acidMolarMass: ma, baseMolarMass: mb } = problem;

    it(`${where}: accepts the masses`, () => {
      expect(step.grade([r.acidMass, r.baseMass]).right).toBe(true);
    });

    it(`${where}: names each known mistake, without a mass`, () => {
      const made: [string, [number, number]][] = [
        ['mol', [r.acidMoles, r.baseMoles]],
        ['reitir', [r.baseMass, r.acidMass]],
        ['ofugt', [r.baseMoles * ma, r.acidMoles * mb]],
        ['jafnt', [(total / 2) * ma, (total / 2) * mb]],
        ['heild', [total * ma, total * mb]],
      ];
      for (const [slip, [acid, base]] of made) {
        const graded = step.grade([acid, base]);
        if (graded.right) continue;
        const found = massSlip(acid, base, truth);
        expect(found, `${where} ${slip}`).not.toBeNull();
        expect(graded.reason).toBe(massSlipText(found!, ratioText));
        // The ratio is the step before's, and may be quoted; the masses may not.
        expectNoAnswer(graded.reason.replaceAll(ratioText, ''), [r.acidMass, r.baseMass], where);
      }
    });

    it(`${where}: says which mass is off, and which way, for any other number`, () => {
      const graded = step.grade([r.acidMass * 1.3, r.baseMass]);
      expect(graded.right).toBe(false);
      expect(graded.reason).toBe('Massi sýrunnar er of mikill.');
      expect(step.grade([r.acidMass, r.baseMass * 0.7]).reason).toBe('Massi basans er of lítill.');
      expect(step.grade([r.acidMass * 0.7, r.baseMass * 1.3]).reason).toBe(
        'Massi sýrunnar er of lítill. Massi basans er of mikill.'
      );
    });

    it(`${where}: rejects zero-like, double and half`, () => {
      for (const f of [1e-9, 2, 0.5]) {
        expect(step.grade([r.acidMass * f, r.baseMass * f]).right, `${f}`).toBe(false);
      }
    });
  });
});

describe('Part 3, the moles and the volumes', () => {
  LEVEL3_ROUNDS.flat().forEach((puzzle, i) => {
    const problem = problemOf(puzzle.problemId);
    const r = solveStockRecipe(problem, puzzle);
    const moles = fields(LEVEL3_ROUND_ITEMS.flat()[i], 'mol');
    const volumes = fields(LEVEL3_ROUND_ITEMS.flat()[i], 'rummal');
    const truth = { totalMoles: r.totalMoles, acidMoles: r.acidMoles, baseMoles: r.baseMoles };
    const stocks = { stockAcidConc: puzzle.stockAcidConc, stockBaseConc: puzzle.stockBaseConc };
    const where = `puzzle ${puzzle.id}`;

    it(`${where}: accepts the moles and the volumes`, () => {
      expect(moles.grade([r.acidMoles, r.baseMoles]).right).toBe(true);
      expect(volumes.grade([r.acidVolume, r.baseVolume]).right).toBe(true);
    });

    it(`${where}: names each known mistake in the moles, without them`, () => {
      const made: [number, number][] = [
        [r.acidMoles * 1000, r.baseMoles * 1000],
        [r.baseMoles, r.acidMoles],
        [r.totalMoles / 2, r.totalMoles / 2],
        [r.totalMoles, r.totalMoles],
      ];
      const n = {
        ratio: comma(r.ratio, 3),
        volumeMl: String(puzzle.targetVolume).replace('.', ','),
        volumeL: String(puzzle.targetVolume / 1000).replace('.', ','),
      };
      for (const [acid, base] of made) {
        const graded = moles.grade([acid, base]);
        if (graded.right) continue;
        const found = molesSlip(acid, base, truth);
        expect(found, where).not.toBeNull();
        expect(graded.reason).toBe(molesSlipText(found!, n));
        expectNoAnswer(graded.reason, [r.acidMoles, r.baseMoles], where);
      }
    });

    it(`${where}: names each known mistake in the volumes, without them`, () => {
      const made: [number, number][] = [
        [r.acidVolume / 1000, r.baseVolume / 1000],
        [r.baseVolume, r.acidVolume],
        [r.acidMoles * puzzle.stockAcidConc * 1000, r.baseMoles * puzzle.stockBaseConc * 1000],
      ];
      for (const [acid, base] of made) {
        const graded = volumes.grade([acid, base]);
        if (graded.right) continue;
        const found = volumeSlip(acid, base, { ...truth, ...stocks });
        expect(found, where).not.toBeNull();
        expect(graded.reason).toBe(VOLUME_SLIP_TEXT[found!]);
        // "margfaldaðu með 1000" is the unit, not a volume.
        expectNoAnswer(graded.reason.replace('1000', ''), [r.acidVolume, r.baseVolume], where);
      }
    });

    it(`${where}: says which number is off, and which way, for any other answer`, () => {
      expect(moles.grade([r.acidMoles * 1.4, r.baseMoles]).reason).toBe('Mól sýru eru of mörg.');
      expect(moles.grade([r.acidMoles, r.baseMoles * 0.6]).reason).toBe('Mól basa eru of fá.');
      expect(volumes.grade([r.acidVolume * 1.3, r.baseVolume]).reason).toBe(
        'Rúmmál sýrunnar er of mikið.'
      );
      expect(volumes.grade([r.acidVolume, r.baseVolume * 0.7]).reason).toBe(
        'Rúmmál basans er of lítið.'
      );
    });

    it(`${where}: grades the volumes within the puzzle's own tolerance`, () => {
      const inside = 1 + puzzle.volumeTolerance * 0.8;
      const outside = 1 + puzzle.volumeTolerance * 1.2;
      expect(volumes.grade([r.acidVolume * inside, r.baseVolume * inside]).right).toBe(true);
      expect(volumes.grade([r.acidVolume * outside, r.baseVolume]).right).toBe(false);
    });

    it(`${where}: rejects zero-like, double and half`, () => {
      for (const f of [1e-9, 2, 0.5]) {
        expect(moles.grade([r.acidMoles * f, r.baseMoles * f]).right, `moles ${f}`).toBe(false);
        expect(volumes.grade([r.acidVolume * f, r.baseVolume * f]).right, `mL ${f}`).toBe(false);
      }
    });
  });
});

describe('pairOff', () => {
  it('reads each number against its own answer', () => {
    expect(pairOff(1, 2, 1, 2, 0.05)).toEqual({ acid: null, base: null });
    expect(pairOff(1.2, 1.5, 1, 2, 0.05)).toEqual({ acid: 'high', base: 'low' });
  });
});
