/**
 * The chemistry of `Prófaðu stuðpúðann`: 1 L of a buffer and 1 L of pure water, and the same
 * moles of strong acid or strong base added to both.
 *
 * Every amount is in moles in one litre, so an amount and its concentration are one number.
 */

/** Water's ion product at 25 °C. */
const KW = 1e-14;

export interface TestedBuffer {
  pH: number;
  /** Moles of the weak acid and of its base that are left. */
  acid: number;
  base: number;
}

/**
 * The buffer after a net amount of strong acid (negative for strong base) has reacted with it:
 * A⁻ + H⁺ → HA, HA + OH⁻ → A⁻ + H₂O.
 *
 * - Both forms left: Henderson-Hasselbalch, kept between the pH of the weak acid alone and of
 *   the weak base alone at the same total. Near exhaustion the log ratio runs away, and a trace
 *   of A⁻ cannot make a solution more acidic than the weak acid without it.
 * - One used up: the excess strong acid or base sets [H⁺] or [OH⁻], unless the weak acid or base
 *   now making up the whole mixture sets more (√(Ka·C), √(Kb·C)), as at the equivalence point.
 *   This is the textbook's treatment (mobile-pass decision 118 (a)). A used-up form was once
 *   floored at 0,001 M instead, so the pH stopped moving and the buffer looked limitless.
 */
export function bufferAfter(
  pKa: number,
  acid0: number,
  base0: number,
  netStrongAcid: number
): TestedBuffer {
  const Ka = Math.pow(10, -pKa);
  const Kb = KW / Ka;
  const total = acid0 + base0;
  // Amounts are added in hundredths, and a hundredth has no exact double: without this a base
  // that is just used up would keep 10⁻¹⁷ mól and count as left.
  const tidy = (moles: number) => Number(moles.toFixed(9));
  const acid = tidy(acid0 + netStrongAcid);
  const base = tidy(base0 - netStrongAcid);

  if (base <= 0) {
    // Every A⁻ is now HA; −base is the strong acid nothing has neutralised. Never above 7.
    const H = Math.max(-base, Math.sqrt(Ka * total), 1e-7);
    return { pH: -Math.log10(H), acid: total, base: 0 };
  }
  if (acid <= 0) {
    const OH = Math.max(-acid, Math.sqrt(Kb * total), 1e-7);
    return { pH: 14 + Math.log10(OH), acid: 0, base: total };
  }
  const weakAcidPH = -Math.log10(Math.max(Math.sqrt(Ka * total), 1e-7));
  const weakBasePH = 14 + Math.log10(Math.max(Math.sqrt(Kb * total), 1e-7));
  const pH = pKa + Math.log10(base / acid);
  return { pH: Math.min(weakBasePH, Math.max(weakAcidPH, pH)), acid, base };
}

/** Pure water with the same net amount in it: nothing takes it up, so the excess is [H⁺]. */
export function waterAfter(netStrongAcid: number): number {
  const excess = Number(Math.abs(netStrongAcid).toFixed(9));
  if (excess < 1e-7) return 7;
  return netStrongAcid > 0 ? -Math.log10(excess) : 14 + Math.log10(excess);
}

/** The step in pH the capacity curve is measured by. */
export const CAPACITY_STEP = 0.1;

/**
 * Buffer capacity in words a student can check: how many millimoles of strong acid or base one
 * litre takes before its pH has moved by 0,1. It is β = 2,303 · C · Ka[H⁺] / (Ka + [H⁺])² times
 * that step, and over so small a step the two agree within one per cent (`profun.test.ts`).
 */
export function capacityAt(pKa: number, total: number, pH: number): number {
  const Ka = Math.pow(10, -pKa);
  const H = Math.pow(10, -pH);
  const beta = Math.LN10 * total * ((Ka * H) / Math.pow(Ka + H, 2));
  return beta * CAPACITY_STEP * 1000;
}
