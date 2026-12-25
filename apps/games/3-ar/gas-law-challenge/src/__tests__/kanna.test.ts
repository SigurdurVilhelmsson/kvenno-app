import { describe, expect, it } from 'vitest';

import {
  COMBINE_WORDS,
  FREE_WORDS,
  HEAT_WORDS,
  OPENING_WORDS,
  RULES_WORDS,
  ZERO_WORDS,
  atm,
  celsius,
  twoFigures,
} from '../data/kanna';
import {
  AMOUNTS,
  COMBINE_READINGS,
  EXPRESSIONS,
  FREE_QUANTITIES,
  FREE_START,
  FREE_TEMPERATURES,
  GASES,
  GAUGE_MAX,
  RULE_IDS,
  START,
  TEMPERATURES,
  VOLUMES,
  bothChanged,
  constantOf,
  effectOf,
  heated,
  pairFor,
  pressureOf,
  syringe,
  untried,
  type Setting,
} from '../engine/kanna';
import { R } from '../types';

/** Every setting the last page can stand at. */
const EVERY: Setting[] = VOLUMES.flatMap((V) =>
  AMOUNTS.flatMap((n) => FREE_TEMPERATURES.map((T) => ({ V, n, T })))
);

describe('the readings', () => {
  it('are the ideal gas law', () => {
    for (const s of EVERY) expect(pressureOf(s)).toBeCloseTo((s.n * R * s.T) / s.V, 10);
    expect(atm(pressureOf(START))).toBe('1,23');
    expect(atm(pressureOf({ ...START, V: 40 }))).toBe('0,615');
  });

  it('stay on the gauge', () => {
    const most = Math.max(...EVERY.map(pressureOf));
    expect(most).toBeLessThan(GAUGE_MAX);
    expect(most).toBeGreaterThan(GAUGE_MAX * 0.8);
  });

  it('double in the syringe pushed in by half, and the prediction says so', () => {
    expect(syringe('from').P).toBeCloseTo(1, 10);
    expect(syringe('to').P).toBeCloseTo(2, 10);
    expect(syringe('to').millilitres * 2).toBe(syringe('from').millilitres);
    expect(OPENING_WORDS.outcome).toBe(effectOf('n'));
  });
});

describe('a rule needs two readings between which only its own quantity doubled', () => {
  it('finds the pair in either order, wherever the two stand in the log', () => {
    expect(pairFor('V', [START])).toBeNull();
    expect(pairFor('V', [START, { ...START, V: 40 }])).toEqual([0, 1]);
    expect(pairFor('V', [START, { ...START, V: 10 }])).toEqual([1, 0]);
    expect(pairFor('n', [START, { ...START, V: 40 }, { ...START, V: 40, n: 2 }])).toEqual([1, 2]);
  });

  it('takes no pair in which something else changed, or the quantity was made four times larger', () => {
    const both = [START, { ...START, V: 40, n: 2 }];
    expect(pressureOf(both[0])).toBeCloseTo(pressureOf(both[1]), 10);
    for (const rule of RULE_IDS) expect(pairFor(rule, both), rule).toBeNull();
    expect(bothChanged(both[0], both[1])).toBe(true);
    expect(bothChanged(START, { ...START, n: 2 })).toBe(false);
    expect(
      pairFor('V', [
        { ...START, V: 10 },
        { ...START, V: 40 },
      ])
    ).toBeNull();
  });

  it('can be shown from wherever the student starts: every value has a neighbour twice or half it', () => {
    for (const values of [VOLUMES, AMOUNTS]) {
      for (const value of values) {
        expect(
          values.includes(value * 2) || values.includes(value / 2),
          `${value} in ${values.join(', ')}`
        ).toBe(true);
      }
    }
  });

  it('halves with V and doubles with n', () => {
    expect(effectOf('V')).toBe('helmingast');
    expect(effectOf('n')).toBe('tvofaldast');
  });
});

describe('the temperature', () => {
  it('gives a straight line that meets zero at 0 K, −273 °C', () => {
    const slopes = TEMPERATURES.slice(1).map(
      (T, i) =>
        (pressureOf(heated(T)) - pressureOf(heated(TEMPERATURES[i]))) / (T - TEMPERATURES[i])
    );
    for (const slope of slopes) expect(slope).toBeCloseTo(slopes[0], 12);
    expect(pressureOf(START) - slopes[0] * START.T).toBeCloseTo(0, 10);
    expect(ZERO_WORDS.outcome).toBe('undir');
    expect(ZERO_WORDS.explanation[0]).toContain('−273 °C');
  });

  it('is read in °C with a real minus sign', () => {
    expect(TEMPERATURES.map(celsius)).toEqual(['−73', '27', '127', '227', '327']);
  });
});

describe('the expression', () => {
  const isConstant = (of: (s: Setting) => number, settings: Setting[]) => {
    const values = settings.map(of);
    return Math.max(...values) / Math.min(...values) < 1.0001;
  };

  it('is one of the four and one only, in the three readings shown and in every setting there is', () => {
    for (const settings of [COMBINE_READINGS, EVERY]) {
      expect(EXPRESSIONS.filter((e) => isConstant(e.of, settings)).map((e) => e.id)).toEqual([
        COMBINE_WORDS.outcome,
      ]);
    }
  });

  it('shows its difference in the figures printed: each of the other three changes on screen', () => {
    for (const { id, of } of EXPRESSIONS) {
      const printed = new Set(COMBINE_READINGS.map((s) => twoFigures(of(s))));
      expect(printed.size > 1, id).toBe(id !== COMBINE_WORDS.outcome);
    }
  });

  it('changes every quantity among the readings it is chosen from', () => {
    for (const quantity of ['V', 'n', 'T'] as const) {
      expect(new Set(COMBINE_READINGS.map((s) => s[quantity])).size, quantity).toBeGreaterThan(1);
    }
  });

  it('gives R, and the last page prints the same figure from every setting', () => {
    for (const s of EVERY) {
      expect(constantOf(s)).toBeCloseTo(R, 10);
      expect(twoFigures(constantOf(s))).toBe('0,082');
    }
    expect(FREE_WORDS.found).toContain('0,082');
    expect(FREE_WORDS.named).toContain('0,08206');
  });
});

describe('the last page', () => {
  it('waits for each quantity to have been changed from where the chamber stood', () => {
    expect(untried([FREE_START])).toEqual(FREE_QUANTITIES);
    expect(untried([FREE_START, { ...FREE_START, gas: 'He', T: 600 }])).toEqual(['V', 'n']);
    expect(untried([FREE_START, { gas: 'CO₂', V: 10, n: 2, T: 400 }])).toEqual([]);
    expect(GASES).toContain(FREE_START.gas);
  });

  it('names what is left in one sentence', () => {
    expect(FREE_WORDS.left(['V', 'n', 'T'])).toBe(
      'Þú átt eftir að breyta rúmmáli, mólfjölda og hitastigi.'
    );
    expect(FREE_WORDS.left(['gas'])).toBe('Þú átt eftir að breyta gasi.');
  });
});

describe('the words', () => {
  it('print numbers to the figures a gauge gives', () => {
    expect([0.615, 0.9996, 1, 2.4618].map(atm)).toEqual(['0,615', '1,00', '1,00', '2,46']);
    expect([0.0820574, 7385.2, 14.77, 0.00020514].map(twoFigures)).toEqual([
      '0,082',
      '7400',
      '15',
      '0,00021',
    ]);
  });

  it('do not name the laws before the student has found them', () => {
    const early = [
      OPENING_WORDS.setup,
      OPENING_WORDS.question,
      OPENING_WORDS.explanation,
      RULES_WORDS.heading,
      RULES_WORDS.body,
      HEAT_WORDS.heading,
      HEAT_WORDS.body,
      COMBINE_WORDS.setup,
      COMBINE_WORDS.question,
      FREE_WORDS.body,
    ].join(' ');
    expect(early).not.toMatch(/lögmál|hlutfalli|gasfasti|nRT/i);
  });
});
