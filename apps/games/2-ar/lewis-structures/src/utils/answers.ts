/**
 * A whole-number answer (a count of electrons), or NaN. `parseInt` would read `8.5` as 8, so
 * a count is read whole or not at all, and what is not a count is asked for again. A whole
 * number written with a zero decimal part (`8.0`, `8,0`) is still that number.
 */
export function parseWholeNumber(text: string): number {
  const trimmed = text.trim();
  if (!/^[+-]?\d+(?:[.,]0*)?$/.test(trimmed)) return Number.NaN;
  return Number(trimmed.replace(/[.,]0*$/, ''));
}
