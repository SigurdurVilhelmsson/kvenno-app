import { formatDecimal } from '@shared/utils';

import type { GasValue, Variable } from '../types';

/**
 * A given as `Gefnar upplýsingar` prints it: its stated label when the number alone
 * cannot carry the figures (`2,0` L, `1,0` atm), else the value with the decimal comma.
 */
export function givenLabel(given: GasValue): string {
  return given.label ?? formatDecimal(given.value);
}

/** A whole number of °C as it is printed: a real minus sign, never a hyphen. */
export function celsiusLabel(celsius: number): string {
  return `${celsius < 0 ? '−' : ''}${Math.abs(celsius)}`;
}

/**
 * A given as the question states it: its symbol, and its value with the unit.
 *
 * A temperature the question states in °C prints as `t`, lower case, with its °C
 * (`t: 37 °C`), never as the kelvin the law needs: the conversion is the student's to do
 * (Siggi, 2026-12-24). `T` is kept for kelvin, as Gasblöndur og efnahvörf writes it.
 */
export function statedGiven(variable: Variable, given: GasValue): { symbol: string; text: string } {
  if (variable === 'T' && given.celsius !== undefined) {
    return { symbol: 't', text: `${celsiusLabel(given.celsius)} °C` };
  }
  return { symbol: variable, text: `${givenLabel(given)} ${given.unit}` };
}
