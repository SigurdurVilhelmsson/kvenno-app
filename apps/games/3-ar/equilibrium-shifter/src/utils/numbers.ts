import { formatScientific, printDecimal } from '@shared/utils';

/** Decimal comma, and scientific notation once a number stops being readable. */
export function show(value: number): string {
  if (!Number.isFinite(value)) return '∞';
  if (value === 0) return '0';
  const magnitude = Math.abs(value);
  if (magnitude >= 1e-3 && magnitude < 1e4) {
    return printDecimal(Number(value.toPrecision(3)));
  }
  return formatScientific(value, 3);
}

/**
 * ΔH as every screen prints it, to one decimal at most: `ΔH = −91,8 kJ/mól`. The stored values
 * carry up to two, so the pill over the equation and the panel under it used to disagree in the
 * last figure.
 */
export const deltaHText = (deltaH: number): string =>
  `ΔH = ${printDecimal(Math.round(deltaH * 10) / 10)} kJ/mól`;
