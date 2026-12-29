import { describe, expect, it } from 'vitest';

import {
  answerOf,
  CLOSE,
  ITEMS,
  particleLines,
  placedLine,
  SKETCH_TASKS,
  sketchSummary,
} from '../data/ferill';
import {
  curvePH,
  EMPTY_SKETCH,
  EQ_OH,
  flaskAt,
  isComplete,
  KB,
  largestGap,
  particlesAt,
  PH_MAX,
  placedCount,
  placePoint,
  PLACES,
  SKETCH_VOLUMES,
  snapPH,
  START_PH_IF_HALF,
  START_PH_IF_STRONG,
  type Sketch,
} from '../utils/ferill';
import { KA, KW, PARTICLES_PER_MMOL, pHAt, PKA } from '../utils/naermynd';

/**
 * Teiknaðu ferilinn's numbers and words. Every number a student reads is computed, so
 * these hold the computed ones to the chemistry and the sentences to the numbers.
 */

/** A sketch that lies on the curve, snapped to the half pH a student can set. */
const onCurve = (curve: 'ediksyra' | 'saltsyra'): Sketch =>
  SKETCH_VOLUMES.map((volume) => snapPH(curvePH(curve, volume)));

describe('the curves', () => {
  it("is Nærmynd's curve for ediksýra at every place a question stands on", () => {
    for (const volume of Object.values(PLACES)) {
      expect(curvePH('ediksyra', volume)).toBeCloseTo(pHAt(volume), 1);
    }
  });

  it('tells the same story as the levels: 2,87, then pKa, then above 7', () => {
    expect(curvePH('ediksyra', PLACES.start)).toBeCloseTo(2.87, 2);
    expect(curvePH('ediksyra', PLACES.half)).toBeCloseTo(PKA, 2);
    expect(curvePH('ediksyra', PLACES.equivalence)).toBeCloseTo(8.72, 2);
    expect(curvePH('ediksyra', PLACES.beyond)).toBeCloseTo(12.22, 2);
  });

  it('starts saltsýra lower and ends both curves together, as the second sketch says', () => {
    expect(curvePH('saltsyra', 0)).toBeCloseTo(1, 5);
    expect(curvePH('saltsyra', 20)).toBeLessThan(curvePH('ediksyra', 20) - 2);
    for (const volume of [30, 40, 50]) {
      expect(curvePH('saltsyra', volume)).toBeCloseTo(curvePH('ediksyra', volume), 2);
    }
  });
});

describe('what is in the flask', () => {
  it('keeps every mole of acetate and every mole of OH⁻', () => {
    for (let volume = 0; volume <= 50; volume += 2.5) {
      const flask = flaskAt(volume);
      expect(flask.HA + flask.A).toBeCloseTo(2.5, 9);
      expect(flask.A + flask.OH).toBeCloseTo(flask.added, 9);
      expect(flask.volume).toBeCloseTo(25 + volume, 9);
      // OH⁻ and CH₃COOH never stand side by side.
      expect(Math.min(flask.HA, flask.OH)).toBe(0);
    }
  });

  it('draws whole particles, each worth the same number of moles', () => {
    for (const [place, volume] of Object.entries(PLACES)) {
      const flask = flaskAt(volume);
      const drawn = particlesAt(volume);
      expect(drawn.HA ?? 0, place).toBe(flask.HA * PARTICLES_PER_MMOL);
      expect(drawn.A ?? 0, place).toBe(flask.A * PARTICLES_PER_MMOL);
      expect(drawn.OH ?? 0, place).toBe(flask.OH * PARTICLES_PER_MMOL);
    }
  });

  it("works the wrong methods' numbers out rather than quoting them", () => {
    expect(START_PH_IF_STRONG).toBeCloseTo(1, 5);
    expect(START_PH_IF_HALF).toBeCloseTo(-Math.log10(0.05), 5);
    expect(KB).toBeCloseTo(KW / KA, 15);
    expect(14 + Math.log10(EQ_OH)).toBeCloseTo(8.72, 2);
  });
});

describe('the sketch', () => {
  it('snaps to half a pH and stays on the axis', () => {
    expect(snapPH(4.74)).toBe(4.5);
    expect(snapPH(4.76)).toBe(5);
    expect(snapPH(-3)).toBe(0);
    expect(snapPH(20)).toBe(PH_MAX);
  });

  it('places one point and leaves the others', () => {
    const one = placePoint(EMPTY_SKETCH, 2, 5.1);
    expect(one).toEqual([null, null, 5, null, null, null]);
    expect(EMPTY_SKETCH.every((pH) => pH === null)).toBe(true);
    expect(placedCount(one)).toBe(1);
    expect(isComplete(one)).toBe(false);
    expect(isComplete(onCurve('ediksyra'))).toBe(true);
  });

  it('tells how the sketch compares, and never calls it right or wrong', () => {
    for (const curve of ['ediksyra', 'saltsyra'] as const) {
      const near = onCurve(curve);
      expect(largestGap(near, curve)!.gap).toBeLessThanOrEqual(0.25 + 1e-9);
      const flat: Sketch = SKETCH_VOLUMES.map(() => 7);
      for (const text of [sketchSummary(near, curve), sketchSummary(flat, curve)]) {
        expect(text).not.toBe('');
        expect(text).not.toMatch(/rétt|rangt|vitlaus/i);
        expect(text).not.toMatch(/\d\.\d/);
      }
      expect(sketchSummary(near, curve)).not.toBe(sketchSummary(flat, curve));
    }
    expect(CLOSE).toBeGreaterThan(0.25);
  });

  it('counts the points placed', () => {
    expect(placedLine(0, 6)).toBe('Punktar komnir: 0 af 6');
    expect(placedLine(6, 6)).toBe('Punktar komnir: 6 af 6');
  });

  it("quotes the curve's own numbers in what follows each sketch", () => {
    const said = (pH: number) => pH.toFixed(2).replace('.', ',');
    expect(SKETCH_TASKS[0].explanation).toContain(said(curvePH('ediksyra', 0)));
    expect(SKETCH_TASKS[0].explanation).toContain(said(curvePH('ediksyra', 50)));
    expect(SKETCH_TASKS[1].explanation).toContain(said(curvePH('saltsyra', 0)));
  });
});

describe('the eight items', () => {
  it('asks what is in the flask and then how pH is worked out, at the four places in order', () => {
    expect(ITEMS.map((item) => item.place)).toEqual([
      'start',
      'start',
      'half',
      'half',
      'equivalence',
      'equivalence',
      'beyond',
      'beyond',
    ]);
    ITEMS.forEach((item, i) => {
      expect(
        item.options.every((option) => Boolean(option.particles) === (i % 2 === 0)),
        item.id
      ).toBe(true);
    });
  });

  it('has as the right glass the one the numbers give', () => {
    for (const item of ITEMS.filter((_, i) => i % 2 === 0)) {
      const right = item.options.find((option) => option.id === item.right)!;
      expect(particleLines(right.particles!), item.id).toEqual(
        particleLines(particlesAt(PLACES[item.place]))
      );
    }
  });

  it('has three different options, a remark on each wrong one and none on the right one', () => {
    for (const item of ITEMS) {
      expect(item.options, item.id).toHaveLength(3);
      expect(new Set(item.options.map((option) => option.label)).size, item.id).toBe(3);
      for (const option of item.options) {
        expect(Boolean(option.look), `${item.id} ${option.id}`).toBe(option.id !== item.right);
      }
    }
  });

  it('never gives the answer in what a first wrong try is told', () => {
    for (const item of ITEMS) {
      for (const option of item.options) {
        if (option.look) expect(option.look, item.id).not.toContain(answerOf(item));
      }
    }
  });

  it('stands the right option in no pattern', () => {
    const places = ITEMS.map((item) => item.options.findIndex((o) => o.id === item.right));
    for (const at of [0, 1, 2]) {
      expect(places.filter((place) => place === at).length).toBeLessThanOrEqual(3);
      expect(places).toContain(at);
    }
  });
});
