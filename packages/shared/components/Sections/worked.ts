import { COARSE, fixed, share, type Printed, type Slip, type Target } from '../../utils/labRun';

function toFigures(value: number, figures: number): Printed {
  const power = Math.floor(Math.log10(Math.abs(value)) + 1e-9);
  const printed = fixed(value, Math.max(0, figures - 1 - power));
  return { ...printed, text: printed.text.replace(/^-/, '−') };
}
/** A worked number as it is printed: to three figures, with a real minus sign. */
export const threeFigures = (value: number): Printed => toFigures(value, 3);
/** A final answer worked from a Ka, a Ksp or a pH, which carry two figures (Siggi, 2027-01-02). */
export const twoFigures = (value: number): Printed => toFigures(value, 2);

/**
 * The target of a number a student works out on paper. Two percent leaves room for rounding on
 * the way. A slip that comes out as the right answer is dropped: it cannot be told from it.
 */
export function workedTarget(p: {
  raw: number;
  slips: readonly Slip[];
  general: string;
  /** How the answer is printed, where three figures are too many. */
  print?: (value: number) => Printed;
}): Target {
  const printed = (p.print ?? threeFigures)(p.raw);
  const accepts = share(p.raw, printed, 0.02);
  return {
    raw: p.raw,
    printed,
    accepts,
    coarse: COARSE,
    slips: p.slips.filter(({ value }) => !accepts(value)),
    general: p.general,
  };
}
