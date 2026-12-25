/**
 * The arithmetic of "Sýrur, basar og pH", the practice that stands before Ka.
 *
 * Chapter 14 opens on what an acid is, on water's own ions and on the pH scale,
 * and reaches Ka only after them. The four phases of this game start at Ka, so
 * these few functions are what the opening practice computes with: Kw, the
 * logarithm and its way back, and a strong acid counted together with the
 * water it is dissolved in.
 *
 * Nothing here knows a weak acid; `ka.ts` does that.
 */

import { KW } from './ka';

/** pKw at 25 °C: pH + pOH. */
export const P_KW = -Math.log10(KW);

/** [H⁺] in pure water at 25 °C, and the [OH⁻] beside it. */
export const NEUTRAL_H = Math.sqrt(KW);

/** The other ion's concentration from Kw: [OH⁻] from [H⁺], or [H⁺] from [OH⁻]. */
export function otherIon(concentration: number): number {
  if (!(concentration > 0)) throw new Error(`No ion concentration is ${concentration}.`);
  return KW / concentration;
}

/** −log₁₀ of a concentration: pH from [H⁺], pOH from [OH⁻]. */
export function pOf(concentration: number): number {
  if (!(concentration > 0)) throw new Error(`No logarithm of ${concentration}.`);
  return -Math.log10(concentration);
}

/** The way back: [H⁺] from pH, [OH⁻] from pOH. */
export function concentrationFromP(p: number): number {
  return Math.pow(10, -p);
}

/** pH from pOH, or pOH from pH. */
export function otherP(p: number): number {
  return P_KW - p;
}

/**
 * [H⁺] of a strong acid that gives one róteind, with water's own share counted.
 *
 * Charge balance, [H⁺] = C + [OH⁻] = C + Kw/[H⁺], is a quadratic in [H⁺]. At
 * the strengths a lab uses the root is C to every figure anyone prints, which
 * is why the levels say [H⁺] = C. It matters only once the acid is thinner
 * than water's own 1,0 × 10⁻⁷ M, and that is exactly the case the opening
 * prediction is about: thinning an acid takes its pH towards 7 and never past.
 */
export function strongAcidH(concentration: number): number {
  if (!(concentration >= 0)) throw new Error(`No acid has the strength ${concentration}.`);
  return (concentration + Math.sqrt(concentration * concentration + 4 * KW)) / 2;
}

/** pH of a strong acid of one róteind at a lab's strength: [H⁺] = C. */
export function strongAcidPH(concentration: number): number {
  return pOf(concentration);
}

/** pH of a strong base that gives one OH⁻: [OH⁻] = C, then pH = pKw − pOH. */
export function strongBasePH(concentration: number): number {
  return otherP(pOf(concentration));
}

/** How many times more H⁺ one solution holds than another, from their pH. */
export function timesMoreH(pHLow: number, pHHigh: number): number {
  return Math.pow(10, pHHigh - pHLow);
}

/** Millilitres of a base of one OH⁻ that use up an acid of one róteind. */
export function baseVolumeToNeutralise(
  acidConcentration: number,
  acidVolumeMl: number,
  baseConcentration: number
): number {
  return (acidConcentration * acidVolumeMl) / baseConcentration;
}
