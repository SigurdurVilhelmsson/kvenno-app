/**
 * What Kanna's table prints for one solution of an acid, as a student with a calculator gets it.
 *
 * The meter reads pH to three decimals. [H⁺] is worked out from that reading and Ka from C and
 * that [H⁺], each rounded as it is printed, so the row can be worked through by hand. From a
 * two-decimal pH it cannot: ediksýra at 0,100 M then gives 1,7 where the column said 1,8.
 */

import { percentDissociation } from './grade';
import { kaFromMeasuredPH, solveWeakAcid } from './ka';

export interface Measurement {
  /** The acid's concentration before it comes apart, in M. */
  c: number;
  /** The meter's reading, to three decimals. */
  pH: number;
  /** x = [H⁺] from that reading, to three figures. */
  x: number;
  /** Ka from C and x as printed. */
  ka: number;
  /** The share that came apart, in percent. */
  pct: number;
}

const toFigures = (n: number, figures: number) => Number(n.toPrecision(figures));

export function measureSolution(acid: { ka: number }, c: number): Measurement {
  const pH = Number(solveWeakAcid(acid.ka, c).pH.toFixed(3));
  const x = toFigures(10 ** -pH, 3);
  return {
    c,
    pH,
    x,
    ka: kaFromMeasuredPH(-Math.log10(x), c),
    pct: percentDissociation(acid.ka, c),
  };
}

/** The end of a scale that holds `largest`: the next of 1, 2, 5 or 10 times a power of ten. */
export function niceScale(largest: number): number {
  const power = 10 ** Math.floor(Math.log10(largest));
  const step = [1, 2, 5, 10].find((s) => s * power >= largest) ?? 10;
  return toFigures(step * power, 1);
}
