import { calculateDeltaG, deltaGTolerance } from './thermo-calculations';

/**
 * The mistakes a wrong ΔG° can be read as, from the number alone.
 *
 * A first wrong try is told what went wrong and not the answer
 * (`docs/game-ux-standard.md`). Each of these is a number a known mistake
 * makes from the problem's own ΔH°, ΔS° and T, so a student who made it is
 * told which one, and everyone else gets the method.
 */
export type SumSlip = 'joule' | 'celsius' | 'plus' | 'formerki';

/** In the order they are looked for: the first that fits is the one named. */
const ORDER: SumSlip[] = ['joule', 'celsius', 'plus', 'formerki'];

/** What each mistake gives (kJ/mól) for ΔH° (kJ/mól), ΔS° (J/(mól·K)) and T (K). */
export function slipValues(deltaH: number, deltaS: number, temp: number): Record<SumSlip, number> {
  return {
    // ΔS° left in J/(mól·K): a thousand times too much is taken off.
    joule: deltaH - temp * deltaS,
    // The temperature put in as °C.
    celsius: calculateDeltaG(deltaH, deltaS, temp - 273),
    // TΔS° added, or the sign of a negative ΔS° lost.
    plus: deltaH + (temp * deltaS) / 1000,
    // The right size with the wrong sign.
    formerki: -calculateDeltaG(deltaH, deltaS, temp),
  };
}

/**
 * Which mistake, if any, gives the ΔG° a student typed. A value is read as a
 * mistake by the grader's own rule for a right answer, so "close enough" means
 * here what it means there. A mistake that lands on the right answer (the
 * Celsius one, where ΔS° is small) is no mistake and is never named.
 */
export function sumSlip(
  typed: number,
  deltaH: number,
  deltaS: number,
  temp: number
): SumSlip | null {
  if (!Number.isFinite(typed)) return null;
  const answer = calculateDeltaG(deltaH, deltaS, temp);
  // A number the grader marks right is no mistake, even where one lands beside it.
  if (within(typed, answer)) return null;
  const values = slipValues(deltaH, deltaS, temp);
  for (const slip of ORDER) {
    const value = values[slip];
    if (within(value, answer)) continue;
    if (within(typed, value)) return slip;
  }
  return null;
}

/** `typed` would be graded right were `target` the answer. */
function within(typed: number, target: number): boolean {
  return Math.abs(typed - target) <= deltaGTolerance(target);
}

/** The sentence for each mistake. None of them holds a number from the answer. */
export const SLIP_TEXT: Record<SumSlip, string> = {
  joule:
    'ΔS° var ekki breytt í kJ/(mól·K). ΔH° er í kJ/mól en ΔS° í J/(mól·K): deildu ΔS° með 1000 áður en þú margfaldar með T.',
  celsius: 'Hitastigið var sett inn í °C. T í jöfnunni er í kelvinum: K = °C + 273.',
  plus: 'Formerkið á TΔS° snerist við. Í ΔG° = ΔH° − TΔS° er TΔS° dregið frá, og þegar ΔS° er neikvætt verður liðurinn jákvæður.',
  formerki:
    'Stærðin er rétt en formerkið ekki. Farðu yfir formerki ΔH° og TΔS° þegar þú dregur frá.',
};

/** The way into the sum, for a wrong ΔG° that is none of the mistakes above. */
export const METHOD_TEXT =
  'Margfaldaðu fyrst T og ΔS° og dragðu útkomuna svo frá ΔH°. Gættu að formerkjunum.';

/**
 * A first wrong try whose ΔG° was right: how its sign is read. The rule, not the verdict.
 */
export const SIGN_RULE =
  'Formerki ΔG° ræður: ef ΔG° < 0 er hvarfið sjálfgengt, ef ΔG° > 0 er það ekki sjálfgengt, og ef ΔG° er um það bil núll er kerfið í jafnvægi.';
