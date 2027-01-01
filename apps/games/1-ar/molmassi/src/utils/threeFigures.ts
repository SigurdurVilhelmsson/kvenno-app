import { formatDecimal, formatScientific } from '@shared/utils';

/**
 * A result to three significant figures, as a student reads it: Icelandic
 * decimal comma, and Avogadro-scale values as `1,20 × 10²⁴` rather than
 * `× 10^24` — which `parseScientificAnswer` reads back, superscripts and all. Parts 2 and 3 both
 * print their answers with it: the masses they give have three figures at most
 * (part 2 printed four until 2027-01-01).
 */
export function threeFigures(n: number): string {
  if (Math.abs(n) < 1000 && Math.abs(n) >= 0.01) {
    // Three significant figures, trailing zeros kept (`36,0`), as toPrecision.
    return formatDecimal(n, Math.max(0, 2 - Math.floor(Math.log10(Math.abs(n)))));
  }
  return formatScientific(n, 3);
}
