import { formatDecimal } from '@shared/utils';

/** A potential or energy with a sign and a decimal comma: as the book gives it, or to `digits`. */
export const volts = (e: number, digits?: number) =>
  `${e > 0 ? '+' : e < 0 ? '−' : ''}${formatDecimal(Math.abs(e), digits)}`;
