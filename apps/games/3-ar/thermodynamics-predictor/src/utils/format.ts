import { printDecimal } from '@shared/utils';

/**
 * A number the student reads, rounded to `decimals`: a decimal comma, a real minus, and `0` for
 * a value that rounds to zero, never `-0`.
 *
 * Rounding a small negative number keeps its sign: water freezes at a crossover of 272,7 K,
 * which is −0,3 °C, and the crossover panel printed `273 K (-0°C)`. The ΔG° at an equilibrium
 * temperature is a few hundredths either side of zero and printed `-0 kJ/mol` on the graph.
 */
export function formatRounded(value: number, decimals: number): string {
  return printDecimal(value, decimals);
}
