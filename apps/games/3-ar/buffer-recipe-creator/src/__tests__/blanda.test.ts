import { describe, expect, it } from 'vitest';

import {
  KW,
  MODEL_MARGIN,
  formsOf,
  hendersonPH,
  hydrogenFromBalance,
  isBuffer,
  modelRecipe,
  orderRatio,
  pHOf,
  shown,
  testRecipe,
  twoFigures,
  withAdded,
  type Mixture,
  type OrderSpec,
  type PairSpec,
} from '../engine/blanda';
import {
  C_REAGENT,
  KA,
  ML_PER_PARTICLE,
  N_ACID,
  N_BASE,
  V_MAX,
  V_SAMPLE,
  pHAfter,
  type Glass,
  type Reagent,
} from '../engine/naermynd';

/**
 * The game's one calculation of a pH: the charge balance of whatever was put in
 * a glass. Nærmynd's numbers come from it since the two practices arrived, so
 * the first block holds that none of them moved.
 */

const ACETATE: PairSpec = { pKa: 4.74, acidCharge: 0 };
const AMMONIUM: PairSpec = { pKa: 9.26, acidCharge: 1 };
const PHOSPHATE: PairSpec = { pKa: 7.2, acidCharge: -1 };

/** Nærmynd's own bisection as it stood before it moved to `engine/blanda.ts`. */
function pHAfterAsItWas(glass: Glass, reagent: Reagent, v: number): number {
  const volume = V_SAMPLE + v;
  const added = C_REAGENT * v;
  const total = glass === 'buffer' ? (N_ACID + N_BASE) / volume : 0;
  const na = ((glass === 'buffer' ? N_BASE : 0) + (reagent === 'NaOH' ? added : 0)) / volume;
  const cl = (reagent === 'HCl' ? added : 0) / volume;
  const excess = (logH: number) => {
    const h = Math.pow(10, logH);
    return h + na - cl - (total * KA) / (KA + h) - KW / h;
  };
  let lo = -15;
  let hi = 1;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (excess(mid) > 0) hi = mid;
    else lo = mid;
  }
  return -(lo + hi) / 2;
}

describe('Nærmynd on the shared solver', () => {
  it('reads every glass at every volume as it did before', () => {
    const steps = Math.round(V_MAX / ML_PER_PARTICLE);
    let compared = 0;
    for (const glass of ['buffer', 'water'] as const) {
      for (const reagent of ['HCl', 'NaOH'] as const) {
        for (let i = 0; i <= steps; i++) {
          const v = i * ML_PER_PARTICLE;
          expect(pHAfter(glass, reagent, v)).toBeCloseTo(pHAfterAsItWas(glass, reagent, v), 9);
          compared += 1;
        }
      }
    }
    expect(compared).toBe(4 * (steps + 1));
  });
});

describe('the charge balance', () => {
  it('reads pure water as 7', () => {
    expect(pHOf({ volume: 1 })).toBeCloseTo(7, 6);
    expect(
      -Math.log10(hydrogenFromBalance({ pairConc: 0, ka: 1, acidCharge: 0, cations: 0, anions: 0 }))
    ).toBeCloseTo(7, 6);
  });

  it('reads a strong acid and a strong base by their own concentration', () => {
    expect(pHOf({ volume: 1, hcl: 0.01 })).toBeCloseTo(2, 4);
    expect(pHOf({ volume: 1, naoh: 0.01 })).toBeCloseTo(12, 4);
    // A salt of the two changes nothing.
    expect(pHOf({ volume: 1, nacl: 0.5 })).toBeCloseTo(7, 6);
    expect(pHOf({ volume: 1, hcl: 0.01, nacl: 0.5 })).toBeCloseTo(2, 4);
  });

  it('reads a weak acid alone as the quadratic does', () => {
    const c = 0.1;
    const ka = Math.pow(10, -ACETATE.pKa);
    const h = (-ka + Math.sqrt(ka * ka + 4 * ka * c)) / 2;
    expect(pHOf({ volume: 1, pair: ACETATE, acidForm: c })).toBeCloseTo(-Math.log10(h), 5);
  });

  it('agrees with Henderson-Hasselbalch for a buffer of any of the three charge types', () => {
    for (const pair of [ACETATE, AMMONIUM, PHOSPHATE]) {
      for (const [acid, base] of [
        [0.1, 0.1],
        [0.05, 0.2],
        [0.2, 0.05],
      ]) {
        const exact = pHOf({ volume: 1, pair, acidForm: acid, baseForm: base });
        expect(Math.abs(exact - hendersonPH(pair.pKa, acid, base))).toBeLessThan(0.005);
      }
    }
  });

  it('does not care which way a buffer was made', () => {
    // Acid with its salt, and the same acid half neutralised with NaOH.
    const mixed = pHOf({ volume: 1, pair: ACETATE, acidForm: 0.05, baseForm: 0.05 });
    const neutralised = pHOf({ volume: 1, pair: ACETATE, acidForm: 0.1, naoh: 0.05 });
    expect(neutralised).toBeCloseTo(mixed, 9);
    // A weak base half neutralised with HCl, and the base with its salt.
    const base = pHOf({ volume: 1, pair: AMMONIUM, baseForm: 0.1, hcl: 0.05 });
    expect(base).toBeCloseTo(
      pHOf({ volume: 1, pair: AMMONIUM, acidForm: 0.05, baseForm: 0.05 }),
      9
    );
  });

  it('refuses a weak acid with no pair named', () => {
    expect(() => pHOf({ volume: 1, acidForm: 0.1 })).toThrow();
  });

  it('adds the reagent with the volume it brings', () => {
    const glass: Mixture = { volume: 0.1, hcl: 0.001 };
    const after = withAdded(glass, 'NaOH', 0.002);
    expect(after.naoh).toBeCloseTo(0.002, 12);
    expect(after.hcl).toBeCloseTo(0.001, 12);
    expect(after.volume).toBeCloseTo(0.1 + 0.002 / C_REAGENT, 12);
    // The glass handed in is left as it was.
    expect(glass.volume).toBe(0.1);
    expect(glass.naoh).toBeUndefined();
  });
});

describe('what stands in a glass once the strong acid and base have reacted', () => {
  it('turns base form into acid form for each H⁺, and the other way for each OH⁻', () => {
    const afterAcid = formsOf({ volume: 1, acidForm: 0.05, baseForm: 0.05, hcl: 0.01 });
    expect(afterAcid.acid).toBeCloseTo(0.06, 12);
    expect(afterAcid.base).toBeCloseTo(0.04, 12);
    expect(afterAcid.strong).toBe(0);
    const afterBase = formsOf({ volume: 1, acidForm: 0.05, baseForm: 0.05, naoh: 0.02 });
    expect(afterBase.acid).toBeCloseTo(0.03, 12);
    expect(afterBase.base).toBeCloseTo(0.07, 12);
    expect(afterBase.strong).toBe(0);
  });

  it('leaves over what the pair cannot take', () => {
    const acid = formsOf({ volume: 1, acidForm: 0, baseForm: 0.01, hcl: 0.03 });
    expect(acid.base).toBe(0);
    expect(acid.strong).toBeCloseTo(0.02, 12);
    const base = formsOf({ volume: 1, acidForm: 0.01, baseForm: 0, naoh: 0.03 });
    expect(base.acid).toBe(0);
    expect(base.strong).toBeCloseTo(-0.02, 12);
  });
});

describe('what counts as a buffer', () => {
  const glass = (rest: Partial<Mixture>): Mixture => ({ volume: 0.1, pair: ACETATE, ...rest });

  it('needs both forms', () => {
    expect(isBuffer(glass({ acidForm: 0.01, baseForm: 0.01 }))).toBe(true);
    expect(isBuffer(glass({ acidForm: 0.01 }))).toBe(false);
    expect(isBuffer(glass({ baseForm: 0.01 }))).toBe(false);
  });

  it('takes a pair made by neutralising part of the acid or the base', () => {
    expect(isBuffer(glass({ acidForm: 0.01, naoh: 0.005 }))).toBe(true);
    expect(isBuffer({ volume: 0.1, pair: AMMONIUM, baseForm: 0.01, hcl: 0.005 })).toBe(true);
  });

  it('refuses a glass with nothing left of one form, or with strong acid or base over', () => {
    expect(isBuffer(glass({ acidForm: 0.01, naoh: 0.01 }))).toBe(false);
    expect(isBuffer(glass({ acidForm: 0.01, naoh: 0.02 }))).toBe(false);
    expect(isBuffer(glass({ baseForm: 0.01, hcl: 0.02 }))).toBe(false);
  });

  it('refuses a strong acid with its salt, whatever it reads', () => {
    expect(isBuffer({ volume: 0.1, hcl: 0.01, nacl: 0.01 })).toBe(false);
  });

  it('keeps the two forms within ten of each other, both ends included', () => {
    expect(isBuffer(glass({ acidForm: 0.01, baseForm: 0.1 }))).toBe(true);
    expect(isBuffer(glass({ acidForm: 0.1, baseForm: 0.01 }))).toBe(true);
    expect(isBuffer(glass({ acidForm: 0.01, baseForm: 0.11 }))).toBe(false);
    expect(isBuffer(glass({ acidForm: 0.11, baseForm: 0.01 }))).toBe(false);
  });
});

describe('an order and its test', () => {
  const ORDER: OrderSpec = {
    pair: ACETATE,
    volume: 1,
    targetPH: 5,
    window: 0.05,
    reagent: 'HCl',
    added: 0.01,
    limit: 0.1,
    cap: 0.5,
  };

  it('writes a reading and a figure as a student reads them', () => {
    expect(shown(4.7449)).toBe(4.74);
    expect(shown(4.745001)).toBe(4.75);
    expect(twoFigures(0.18197)).toBe(0.18);
    expect(twoFigures(1.5849)).toBe(1.6);
  });

  it('asks for the ratio that gives the order’s pH', () => {
    expect(orderRatio(ORDER)).toBeCloseTo(Math.pow(10, 5 - 4.74), 12);
  });

  it('judges a recipe on the readings it shows', () => {
    const test = testRecipe(ORDER, 0.1, 0.18);
    expect(test.before).toBe(5);
    expect(test.after).toBe(4.93);
    expect(test.shift).toBe(0.07);
    expect(test.total).toBeCloseTo(0.28, 12);
    expect(test).toMatchObject({ startsRight: true, holds: true, withinCap: true, passes: true });
  });

  it('fails a recipe on each of the three counts by itself', () => {
    // The right ratio with too little of both: the reading starts right and does not hold.
    const thin = testRecipe(ORDER, 0.01, 0.018);
    expect(thin).toMatchObject({ startsRight: true, holds: false, withinCap: true, passes: false });
    // Plenty of both at the wrong ratio.
    const off = testRecipe(ORDER, 0.2, 0.2);
    expect(off).toMatchObject({ startsRight: false, holds: true, withinCap: true, passes: false });
    // The right ratio with more than the order allows.
    const much = testRecipe(ORDER, 0.3, 0.546);
    expect(much).toMatchObject({ startsRight: true, holds: true, withinCap: false, passes: false });
  });

  it('takes any recipe that fills the order, not one stored answer', () => {
    for (const acid of [0.08, 0.1, 0.12, 0.15, 0.17]) {
      expect(testRecipe(ORDER, acid, acid * orderRatio(ORDER)).passes).toBe(true);
    }
  });

  it('reads a recipe with nothing of one form without failing', () => {
    expect(testRecipe(ORDER, 0.1, 0).passes).toBe(false);
    expect(testRecipe(ORDER, 0, 0.1).passes).toBe(false);
    expect(Number.isFinite(testRecipe(ORDER, 0, 0.1).after)).toBe(true);
  });

  it('prints a recipe that passes with room to spare', () => {
    const model = modelRecipe(ORDER);
    expect(model).toEqual({ acid: 0.1, base: 0.18 });
    const test = testRecipe(ORDER, model.acid, model.base);
    expect(test.passes).toBe(true);
    expect(test.before).toBe(ORDER.targetPH);
    expect(test.shift).toBeLessThanOrEqual(ORDER.limit - MODEL_MARGIN + 1e-9);
  });

  it('refuses an order no recipe under its cap can fill', () => {
    expect(() => modelRecipe({ ...ORDER, cap: 0.05 })).toThrow();
  });
});
