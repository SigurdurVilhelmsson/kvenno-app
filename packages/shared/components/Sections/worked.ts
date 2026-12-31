import { COARSE, fixed, share, type Printed, type Slip, type Target } from '../../utils/labRun';

/** A worked number as it is printed: to three figures, with a real minus sign. */
export function threeFigures(value: number): Printed {
  const power = Math.floor(Math.log10(Math.abs(value)) + 1e-9);
  const printed = fixed(value, Math.max(0, 2 - power));
  return { ...printed, text: printed.text.replace(/^-/, '−') };
}

/**
 * The target of a number a student works out on paper. Two percent leaves room for rounding on
 * the way. A slip that comes out as the right answer is dropped: it cannot be told from it.
 */
export function workedTarget(p: { raw: number; slips: readonly Slip[]; general: string }): Target {
  const printed = threeFigures(p.raw);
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
