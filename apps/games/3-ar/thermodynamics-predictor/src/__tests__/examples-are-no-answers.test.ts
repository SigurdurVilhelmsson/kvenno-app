import { describe, expect, it } from 'vitest';

import { parseStudentNumber } from '@shared/utils';

import { FIELD_EXAMPLE } from '../components/GameScreen';
import { G_EXAMPLE, K_EXAMPLE, answerOf } from '../components/GibbsKScreen';
import { GIBBS_K_PROBLEMS } from '../data/gibbs-k';
import { K_TOLERANCE, isGibbsDeltaGCorrect } from '../utils/gibbs-k';
import { calculateDeltaG, isDeltaGCorrect } from '../utils/thermo-calculations';
import { ALL_PROBLEMS } from './play';

/**
 * The number an empty field shows as an example is no problem's answer.
 *
 * **Why this exists.** The K field's example was 3,2 × 10⁻¹, which is the first problem's Kp, and
 * the ΔG° field's was −33,5, which the grader took for `Myndun ammoníaks` at 298 K (−32,5). A
 * student who copied the grey text was marked right.
 */
/** The same number with the other sign: the line that asks again names both. */
const flipped = (example: string) => (example.startsWith('−') ? example.slice(1) : `−${example}`);

describe('the examples in the empty fields', () => {
  it.each(ALL_PROBLEMS.map(({ problem }) => [problem.name, problem] as const))(
    'the ΔG° field: %s',
    (_, { deltaH, deltaS, defaultTemp }) => {
      const right = calculateDeltaG(deltaH, deltaS, defaultTemp);
      expect(isDeltaGCorrect(FIELD_EXAMPLE, right)).toBe(false);
      expect(isDeltaGCorrect(flipped(FIELD_EXAMPLE), right)).toBe(false);
    }
  );

  it.each(GIBBS_K_PROBLEMS.map((p) => [p.name, p] as const))('ΔG° og K: %s', (_, p) => {
    const right = answerOf(p);
    if (p.kind === 'G-fra-K') {
      expect(isGibbsDeltaGCorrect(G_EXAMPLE, right)).toBe(false);
      expect(isGibbsDeltaGCorrect(flipped(G_EXAMPLE), right)).toBe(false);
      return;
    }
    const example =
      parseStudentNumber(K_EXAMPLE.mantissa) * 10 ** parseStudentNumber(K_EXAMPLE.exponent);
    expect(example).toBeCloseTo(0.0045, 10);
    expect(Math.abs(example - right) / right).toBeGreaterThan(K_TOLERANCE);
  });
});
