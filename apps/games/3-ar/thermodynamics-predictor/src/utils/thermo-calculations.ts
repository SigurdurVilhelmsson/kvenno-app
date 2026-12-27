import { parseStudentNumber } from '@shared/utils';

import type { Spontaneity } from '../types';

/**
 * Calculate Gibbs free energy (ΔG) using the equation ΔG = ΔH - TΔS.
 *
 * @param deltaH - Enthalpy change in kJ/mol
 * @param deltaS - Entropy change in J/(mol·K) (will be converted to kJ internally)
 * @param temp - Temperature in Kelvin
 * @returns ΔG in kJ/mol
 */
export function calculateDeltaG(deltaH: number, deltaS: number, temp: number): number {
  const deltaSinKJ = deltaS / 1000; // Convert J/(mol·K) to kJ/(mol·K)
  return deltaH - temp * deltaSinKJ;
}

/**
 * How close to 0 (kJ/mol) ΔG° must be to count as equilibrium: 1 kJ/mol, or half a per cent
 * of |ΔH°| where that is less.
 *
 * Near the crossover ΔG° = ΔS°(T_cross − T) and ΔH° = ΔS°·T_cross, so |ΔG°| / |ΔH°| is
 * |T − T_cross| / T_cross: half a per cent of ΔH° is "within half a per cent of the
 * crossover temperature". A flat 1 kJ/mol was that for no reaction in particular, and for
 * freezing water (ΔH° = −6,0, ΔS° = −22) it called everything from 228 K to 318 K
 * "jafnvægi", so ice at −45 °C was graded as at equilibrium (found 2026-11-14).
 */
export function equilibriumBand(deltaH?: number): number {
  if (deltaH === undefined) return 1;
  return Math.min(1, 0.005 * Math.abs(deltaH));
}

/**
 * Determine the spontaneity of a reaction based on its ΔG value.
 *
 * @param deltaG - Gibbs free energy in kJ/mol
 * @param deltaH - ΔH° in kJ/mol, which sets how wide "equilibrium" is (`equilibriumBand`)
 * @returns 'equilibrium' within the band, else 'spontaneous' or 'non-spontaneous' by sign
 */
export function getSpontaneity(deltaG: number, deltaH?: number): Spontaneity {
  if (Math.abs(deltaG) < equilibriumBand(deltaH)) return 'equilibrium';
  return deltaG < 0 ? 'spontaneous' : 'non-spontaneous';
}

/**
 * The temperature (K) at which ΔG° = 0, or `null` where there is none.
 *
 * T = ΔH° / ΔS° is a temperature only when ΔH° and ΔS° share a sign (scenarios 3 and 4).
 * Where they do not, ΔG° keeps one sign at every temperature and the quotient is negative.
 * Taking its absolute value, as the game did, invented a crossover for Demant → Grafít at
 * 576 K and drew a "ΔG = 0" point there, 3,8 kJ/mol off its own line.
 */
export function crossoverTemperature(deltaH: number, deltaS: number): number | null {
  if (deltaS === 0) return null;
  const temp = deltaH / (deltaS / 1000);
  return temp > 0 ? temp : null;
}

/** The ±tolerance on ΔG° never exceeds this (kJ/mol): the rule the game has always stated. */
export const DELTA_G_TOLERANCE_MAX = 3;

/**
 * How far (kJ/mol) a typed ΔG° may sit from the true value and still be right.
 *
 * ±3 kJ/mol, as the game has always graded — but never more than a quarter of |ΔG°|,
 * because a fixed ±3 swallows small answers whole: Demant → Grafít has ΔG° = −2,9 kJ/mól at
 * 298 K, so a flat ±3 marked `0`, half the answer and double it all right. A quarter keeps
 * every such guess out (half is off by a half, `0` by the whole), while an answer rounded to
 * a whole number still passes wherever |ΔG°| ≥ 2. The 0,1 floor is for answers at
 * equilibrium, where ΔG° is itself about 0 and a quarter of it would demand digits nobody
 * writes.
 */
export function deltaGTolerance(correctDeltaG: number): number {
  return Math.max(0.1, Math.min(DELTA_G_TOLERANCE_MAX, Math.abs(correctDeltaG) / 4));
}

/** Grade a typed ΔG°, read with the decimal comma, against the true value (both kJ/mol). */
export function isDeltaGCorrect(answer: string, correctDeltaG: number): boolean {
  const typed = parseStudentNumber(answer);
  if (!Number.isFinite(typed)) return false;
  return Math.abs(typed - correctDeltaG) <= deltaGTolerance(correctDeltaG);
}

/**
 * Half the height of the ΔG°-against-T graph's y-axis, in kJ/mol: the least of ±5, ±10, ±20,
 * ±50, ±100 … that holds the whole line over [tMin, tMax]. ΔG° is linear in T, so the two ends
 * bound it.
 *
 * It was ±500 for every reaction that fits in it, and freezing water, whose ΔG° runs from −1,6
 * to +20,4 kJ/mol, lay flat on the zero line: the one thing the graph is there to show, on which
 * side of zero the line is, could not be seen.
 */
export function deltaGAxisHalfRange(
  deltaH: number,
  deltaS: number,
  tMin: number,
  tMax: number
): number {
  const extreme = Math.max(
    Math.abs(calculateDeltaG(deltaH, deltaS, tMin)),
    Math.abs(calculateDeltaG(deltaH, deltaS, tMax))
  );
  for (let decade = 1; ; decade *= 10) {
    for (const step of [5, 10, 20]) {
      if (step * decade >= extreme) return step * decade;
    }
  }
}
