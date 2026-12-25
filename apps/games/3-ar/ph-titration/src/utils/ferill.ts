/**
 * The numbers behind Teiknaðu ferilinn: a titration curve the student sketches before
 * seeing it, and what the flask holds at four places on it.
 *
 * The flask is Nærmynd's and the first curve of Stig 2: 25,0 mL of 0,100 M ediksýra
 * titrated with 0,100 M NaOH (titration 5). The second curve is titration 1, the same
 * amount of saltsýra. Both come from `calculatePH`, the function that draws every curve
 * in the game, so a sketch is compared with the curve the levels show.
 *
 * What is in the flask is counted, not solved: OH⁻ takes a proton from the acid until one
 * of the two is used up. The particles are the amounts on Nærmynd's scale, 8 per mmól, so
 * the acid is 20 particles in both.
 */

import { titrations } from '../data/titrations';
import type { MonoproticTitration } from '../types';
import {
  ACETIC,
  C_ACID,
  C_BASE,
  KA,
  KW,
  N_ACID,
  PARTICLES_PER_MMOL,
  V_ACID,
  V_EQ,
  V_HALF,
} from './naermynd';
import { calculatePH } from './ph-calculations';

const strong = titrations.find(
  (t): t is MonoproticTitration => t.id === 1 && t.type === 'strong-strong'
);
if (!strong) throw new Error('Teiknaðu ferilinn needs titration 1, saltsýra + NaOH');
if (
  strong.analyte.volume !== V_ACID ||
  strong.analyte.molarity !== C_ACID ||
  strong.titrant.molarity !== C_BASE
) {
  throw new Error('The two curves must be of the same amount of acid and the same NaOH');
}

export type CurveId = 'ediksyra' | 'saltsyra';

const TITRATION: Record<CurveId, MonoproticTitration> = { ediksyra: ACETIC, saltsyra: strong };

/** pH in the flask after `volume` mL of NaOH. */
export function curvePH(curve: CurveId, volume: number): number {
  return calculatePH(TITRATION[curve], volume);
}

// ───────────────────────────────────── the sketch ─────────────────────────────────────

/** The end of the volume axis: twice what the acid needs. */
export const VOLUME_MAX = 2 * V_EQ;
export const PH_MAX = 14;
/** The sketch is set in half pH units: a guess is no finer than that. */
export const PH_STEP = 0.5;

/**
 * Where the student places a point. The volumes stand at even steps from end to end, so
 * that they say nothing of where the curve jumps: it jumps between two of them.
 */
export const SKETCH_VOLUMES: readonly number[] = [0, 1, 2, 3, 4, 5].map(
  (step) => (step * VOLUME_MAX) / 5
);

/** One pH per volume, `null` until the student has placed it. */
export type Sketch = readonly (number | null)[];

export const EMPTY_SKETCH: Sketch = SKETCH_VOLUMES.map(() => null);

/** The nearest pH a point can stand at. */
export function snapPH(pH: number): number {
  const kept = Math.min(PH_MAX, Math.max(0, pH));
  return Math.round(kept / PH_STEP) * PH_STEP;
}

export function placePoint(sketch: Sketch, index: number, pH: number): Sketch {
  return sketch.map((old, i) => (i === index ? snapPH(pH) : old));
}

export function placedCount(sketch: Sketch): number {
  return sketch.filter((pH) => pH !== null).length;
}

export function isComplete(sketch: Sketch): boolean {
  return placedCount(sketch) === SKETCH_VOLUMES.length;
}

export interface SketchGap {
  volume: number;
  /** Where the student put the point. */
  sketched: number;
  /** Where the curve is. */
  real: number;
  gap: number;
}

/** Where the sketch is furthest from the curve; the first such place where two are equal. */
export function largestGap(sketch: Sketch, curve: CurveId): SketchGap | null {
  let worst: SketchGap | null = null;
  sketch.forEach((sketched, i) => {
    if (sketched === null) return;
    const volume = SKETCH_VOLUMES[i];
    const real = curvePH(curve, volume);
    const gap = Math.abs(sketched - real);
    if (!worst || gap > worst.gap + 1e-9) worst = { volume, sketched, real, gap };
  });
  return worst;
}

// ───────────────────────────────────── the flask ─────────────────────────────────────

/** mmól of each species in the flask, water, Na⁺ and the traces of ionisation left out. */
export interface FlaskAmounts {
  HA: number;
  A: number;
  OH: number;
  /** mmól of OH⁻ added so far. */
  added: number;
  /** mL in the flask. */
  volume: number;
}

export function flaskAt(volumeAdded: number): FlaskAmounts {
  const added = volumeAdded * C_BASE;
  const reacted = Math.min(added, N_ACID);
  return {
    HA: N_ACID - reacted,
    A: reacted,
    OH: added - reacted,
    added,
    volume: V_ACID + volumeAdded,
  };
}

/** Particles drawn of each species. A species that is not there is left out. */
export interface Particles {
  HA?: number;
  A?: number;
  H?: number;
  OH?: number;
}

export function particlesAt(volumeAdded: number): Particles {
  const flask = flaskAt(volumeAdded);
  const drawn: Particles = {};
  for (const kind of ['HA', 'A', 'OH'] as const) {
    const count = Math.round(flask[kind] * PARTICLES_PER_MMOL);
    if (count > 0) drawn[kind] = count;
  }
  return drawn;
}

/** The four places the questions are about: Stig 3 asks for the pH at the same four. */
export const PLACES = {
  start: 0,
  half: V_HALF,
  equivalence: V_EQ,
  beyond: 35,
} as const;

export type PlaceId = keyof typeof PLACES;

// ─────────────────────────────── the worked pH of each place ───────────────────────────────

/** [H⁺] of the acid alone, by √(Kₐ·C). */
export const START_H = Math.sqrt(KA * C_ACID);
/** The share of the acid that is ionised at the start. */
export const START_IONISED = START_H / C_ACID;
/** The pH a strong acid of the same strength has. */
export const START_PH_IF_STRONG = -Math.log10(C_ACID);
/** The pH if half of the acid had ionised: the second wrong picture of the start. */
export const START_PH_IF_HALF = -Math.log10(C_ACID / 2);

/** What √(Kₐ·C) gives half-way, with C the acid that is left: the acetate is forgotten. */
export const HALF_PH_IF_ALONE = (() => {
  const flask = flaskAt(PLACES.half);
  return -Math.log10(Math.sqrt((KA * flask.HA) / flask.volume));
})();

/** Kb of acetate, and the strength of the acetate and of OH⁻ at the equivalence point. */
export const KB = KW / KA;
export const EQ_ACETATE = flaskAt(PLACES.equivalence).A / flaskAt(PLACES.equivalence).volume;
export const EQ_OH = Math.sqrt(KB * EQ_ACETATE);

/** [OH⁻] left over beyond the equivalence point, in the whole volume. */
export const BEYOND_OH = flaskAt(PLACES.beyond).OH / flaskAt(PLACES.beyond).volume;
