import { describe, expect, it } from 'vitest';

import { bufferAfter, CAPACITY_STEP, capacityAt, waterAfter } from '../engine/profun';

/**
 * The chemistry behind `Prófaðu stuðpúðann`, by hand for a 0,05 : 0,05 acetate buffer.
 *
 * Until 2026-10-23 a used-up form was floored at 0,001 M, so past that point the pH stalled
 * near pKa ± 2 while the water beside it went on falling, and the buffer looked limitless
 * (mobile-pass decision 118 (a)).
 */
const after = (net: number) => bufferAfter(4.74, 0.05, 0.05, net);

describe('the buffer', () => {
  it('follows Henderson-Hasselbalch while both forms are left', () => {
    expect(after(0)).toEqual({ pH: 4.74, acid: 0.05, base: 0.05 });
    expect(after(0.01).pH).toBeCloseTo(4.74 + Math.log10(0.04 / 0.06), 9);
    expect(after(-0.01).pH).toBeCloseTo(4.74 + Math.log10(0.06 / 0.04), 9);
  });

  it('is the weak acid alone at the point where the base is used up', () => {
    // 0,10 M acetic acid: ½(4,74 − log 0,10) = 2,87.
    expect(after(0.05).pH).toBeCloseTo(2.87, 2);
    expect(after(0.05).base).toBe(0);
  });

  it('takes its pH from the excess strong acid or base beyond that', () => {
    expect(after(0.1).pH).toBeCloseTo(1.3, 2);
    expect(after(0.15).pH).toBeCloseTo(1, 9);
    expect(after(-0.1).pH).toBeCloseTo(12.7, 2);
  });

  it('falls at every step of acid, never rising where the base runs out', () => {
    const readings = Array.from({ length: 11 }, (_, i) => after(i / 100).pH);
    for (let i = 1; i < readings.length; i += 1) {
      expect(readings[i], `after ${i} × 0,01`).toBeLessThan(readings[i - 1]);
    }
    // The last five each leave 0,01 mól more strong acid over.
    expect(readings.slice(6).map((r) => Number(r.toFixed(2)))).toEqual([2, 1.7, 1.52, 1.4, 1.3]);
  });

  it('starts with no change even for a mixture missing one form', () => {
    expect(bufferAfter(4.74, 0.05, 0, 0).pH).toBeCloseTo((4.74 - Math.log10(0.05)) / 2, 9);
  });
});

describe('pure water', () => {
  it('has nothing to take the excess up', () => {
    expect(waterAfter(0)).toBe(7);
    expect(waterAfter(0.01)).toBeCloseTo(2, 9);
    expect(waterAfter(-0.01)).toBeCloseTo(12, 9);
    // 0,3 − 0,3 leaves a rounding error, not acid.
    expect(waterAfter(0.1 + 0.2 - 0.3)).toBe(7);
  });
});

describe('buffer capacity', () => {
  it('is the millimoles that move the pH by the step the page names', () => {
    // Worked back from the pH: at pKa + 0,1 the split of the same total has moved by this much.
    const total = 0.1;
    for (const pH of [3.9, 4.4, 4.74, 5.1, 5.6]) {
      const base = (at: number) => total / (1 + Math.pow(10, 4.74 - at));
      const exact = 1000 * (base(pH + CAPACITY_STEP / 2) - base(pH - CAPACITY_STEP / 2));
      expect(capacityAt(4.74, total, pH) / exact).toBeCloseTo(1, 2);
    }
  });

  it('is largest at pKa, falls the same both ways, and grows with the amounts', () => {
    const at = (pH: number, total = 0.1) => capacityAt(4.74, total, pH);
    expect(at(4.74)).toBeCloseTo(5.76, 2);
    expect(at(3.74)).toBeCloseTo(at(5.74), 9);
    expect(at(3.74)).toBeLessThan(at(4.74) / 2);
    expect(at(4.74, 0.2)).toBeCloseTo(2 * at(4.74), 9);
  });
});
