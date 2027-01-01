import { describe, expect, it } from 'vitest';

import { reactionQuotient } from '@shared/engine/equilibrium';

import {
  BEITA_ROUNDS,
  DIRECTION_ROUNDS,
  ICE_ROUNDS,
  PRESSURE_ROUNDS,
  type BeitaProblem,
} from '../data/problems';

const written = (p: BeitaProblem) => JSON.stringify(p.initial);

describe('the second run poses other amounts', () => {
  it('changes every direction problem, and every answer with it', () => {
    const [first, second] = DIRECTION_ROUNDS;
    second.forEach((p, i) => {
      expect(p.reaction.id).toBe(first[i].reaction.id);
      expect(p.amounts).not.toEqual(first[i].amounts);
      // Remembering the first run's answers gets none of them right.
      expect(p.direction, p.context).not.toBe(first[i].direction);
      const said = p.q < p.k ? /minna en K/ : /stærra en K/;
      expect(p.context, `${p.id}: Q = ${p.q}, K = ${p.k}`).toMatch(said);
    });
  });

  it('keeps the close call close', () => {
    for (const [, , close] of DIRECTION_ROUNDS) {
      expect(Math.abs(close.q / close.k - 1), String(close.q)).toBeLessThan(0.35);
    }
  });

  it('changes every ICE problem but the salt, whose answer no amount moves', () => {
    const [first, second] = BEITA_ROUNDS;
    second.forEach((p, i) => {
      expect(p.id).toBe(first[i].id);
      if (p.reaction.id === 'ammoniumklorid') return;
      expect(written(p), p.id).not.toBe(written(first[i]));
      expect(p.result.extent / first[i].result.extent, p.id).not.toBeCloseTo(1, 1);
    });
  });

  it('solves to K, runs the same way and keeps the verdict on the five per cent rule', () => {
    BEITA_ROUNDS[1].forEach((p, i) => {
      const at = Object.fromEntries([
        ...Object.entries(p.initial),
        ...p.result.rows.map((r) => [r.formula, r.equilibrium] as const),
      ]);
      const k = p.reaction.constant!.value;
      expect(reactionQuotient(p.reaction, at) / k, p.id).toBeCloseTo(1, 6);
      expect(p.result.direction, p.id).toBe(BEITA_ROUNDS[0][i].result.direction);
      expect(p.result.approximationSafe, p.id).toBe(BEITA_ROUNDS[0][i].result.approximationSafe);
      p.result.rows.forEach((r) => expect(r.equilibrium, p.id).toBeGreaterThan(0));
    });
  });

  it('keeps what the sentences say of the numbers', () => {
    for (const problems of ICE_ROUNDS) {
      const of = (id: string) => problems.find((p) => p.reaction.id === id)!;
      const air = of('nituroxid').initial as Record<string, number>;
      expect(air['N₂'] / air['O₂']).toBeCloseTo(0.781 / 0.21, 6);
      const ammonia = of('ammoniak').initial as Record<string, number>;
      expect(ammonia['H₂'] / ammonia['N₂']).toBe(3);
    }
    for (const problems of PRESSURE_ROUNDS) {
      const nocl = problems.find((p) => p.reaction.id === 'nituroxidklorid')!;
      const no = nocl.result.rows.find((r) => r.formula === 'NO')!;
      expect(no.equilibrium / no.initial).toBeLessThan(0.1);
    }
  });
});
