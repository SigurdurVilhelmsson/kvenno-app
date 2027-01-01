import { R, type GasLawQuestion, type GasState, type Variable } from '../types';

/**
 * A question's answer, worked from its own numbers.
 *
 * The stored `answer` is what the screen prints: this value rounded to the figures of the
 * question's data (Siggi, 2026-12-24). `answers-derive.test.ts` holds the two together, so
 * no answer is typed in that its question does not give, and the grader's tolerance is
 * held wide enough to take this unrounded value as well as the printed one.
 */

/** How a temperature is read: in kelvin, as the law needs it, or in °C as the question states it. */
type Scale = 'kelvin' | 'celsius';

function read(state: GasState | undefined, variable: Variable, scale: Scale): number | undefined {
  const given = state?.[variable];
  if (!given) return undefined;
  return variable === 'T' && scale === 'celsius' && given.celsius !== undefined
    ? given.celsius
    : given.value;
}

/**
 * Solve PV = nRT for one state, or P₁V₁/(n₁T₁) = P₂V₂/(n₂T₂) across two. A quantity the
 * question never states is held constant, so it cancels: it is taken as 1 on both sides.
 */
function solve(question: GasLawQuestion, scale: Scale, gasConstant: number = R): number {
  const { find } = question;

  if (question.gasLaw === 'ideal') {
    const k = (variable: Variable): number => {
      const value = read(question.given, variable, scale);
      if (value === undefined) {
        throw new Error(`Question ${question.id} does not state ${variable}`);
      }
      return value;
    };
    switch (find) {
      case 'P':
        return (k('n') * gasConstant * k('T')) / k('V');
      case 'V':
        return (k('n') * gasConstant * k('T')) / k('P');
      case 'T':
        return (k('P') * k('V')) / (k('n') * gasConstant);
      case 'n':
        return (k('P') * k('V')) / (gasConstant * k('T'));
    }
  }

  const first = (variable: Variable) => read(question.given, variable, scale) ?? 1;
  const second = (variable: Variable) => read(question.second, variable, scale) ?? first(variable);
  // PV/(nT) is the same in both states.
  const ratio = (first('P') * first('V')) / (first('n') * first('T'));
  // Isolate the sought variable from P₂V₂ / (n₂T₂) = ratio: set it to 1 and solve.
  const at = (variable: Variable) => (variable === find ? 1 : second(variable));
  const top = at('P') * at('V');
  const bottom = at('n') * at('T');
  return find === 'P' || find === 'V' ? (ratio * bottom) / top : top / (ratio * bottom);
}

/** The answer the question's numbers give, unrounded, with every temperature in kelvin. */
export function deriveAnswer(question: GasLawQuestion): number {
  return solve(question, 'kelvin');
}

/** Whether the question states a temperature in °C, in either state. */
export function statesCelsius(question: GasLawQuestion): boolean {
  return question.given.T?.celsius !== undefined || question.second?.T?.celsius !== undefined;
}

/**
 * What a student gets who puts the question's °C straight into the law, or `null` where
 * the question states no temperature in °C.
 *
 * A temperature below zero makes this negative, and the answer field takes no negative
 * number, so a student who drops the sign is caught by its size.
 */
export function celsiusSlip(question: GasLawQuestion): number | null {
  return statesCelsius(question) ? Math.abs(solve(question, 'celsius')) : null;
}

/**
 * A slip is recognised within 5 % of its value: wide enough for one rounded to two figures
 * (1563 L typed as 1600), and nowhere near a right answer, which differs from the slip by
 * the ratio of kelvin to °C.
 */
const SLIP_TOLERANCE = 0.05;

function near(userAnswer: number, slip: number): boolean {
  if (!Number.isFinite(slip) || slip <= 0) return false;
  return Math.abs(userAnswer - slip) <= slip * SLIP_TOLERANCE;
}

/** Whether `userAnswer` is the answer of a student who did not convert °C to kelvin. */
export function isCelsiusSlip(question: GasLawQuestion, userAnswer: number): boolean {
  const slip = celsiusSlip(question);
  return slip !== null && near(userAnswer, slip);
}

/** R in joules, which goes with pascals and cubic metres, and never with atm and litres. */
const R_JOULE = 8.314;

/** The mistakes the game can name from the number a student typed. */
export type SlipKind =
  /** °C put into the law in place of kelvin. */
  | 'celsius'
  /** A temperature worked right and then given in °C. */
  | 'answerInCelsius'
  /** R = 8,314 with atm and L. */
  | 'joule'
  /** R left out. */
  | 'noR'
  /** A volume asked for in mL, given in L. */
  | 'litres'
  /** The equation rearranged, or the ratio of the two states set up, the wrong way round. */
  | 'inverted'
  /** One of the quantities that change left out of the combined law. */
  | 'leftOut';

export interface Slip {
  kind: SlipKind;
  /** The number a student gets who makes it. */
  value: number;
  /** The quantity left out, for `leftOut`. */
  variable?: Variable;
}

/** Every slip the question's own numbers show, in the order they are looked for. */
export function slipsFor(question: GasLawQuestion): Slip[] {
  // One that lands by the right answer cannot be told from a rounding: n = 1,03 upside down
  // is 0,97.
  const clear = (value: number) => Math.abs(value - question.answer) > question.answer * 0.1;
  return slipCandidates(question).filter((slip) => clear(slip.value));
}

function slipCandidates(question: GasLawQuestion): Slip[] {
  const { find, gasLaw } = question;
  const answer = deriveAnswer(question);
  const slips: Slip[] = [];

  // Before °C: from 20 °C to −20 °C the two give one number, and a student who used °C
  // there has a minus sign, which the field refuses.
  if (gasLaw === 'combined') {
    for (const variable of ['P', 'V', 'T'] as const) {
      const before = question.given[variable];
      if (variable === find || !before || !question.second?.[variable]) continue;
      const unchanged = { ...question, second: { ...question.second, [variable]: before } };
      slips.push({ kind: 'leftOut', variable, value: solve(unchanged, 'kelvin') });
    }
  }
  const celsius = celsiusSlip(question);
  if (celsius !== null) slips.push({ kind: 'celsius', value: celsius });
  // Below 0 °C the answer would be negative, and the field refuses it with its own line.
  if (find === 'T' && answer > 273) slips.push({ kind: 'answerInCelsius', value: answer - 273 });

  if (gasLaw === 'ideal') {
    slips.push({ kind: 'joule', value: solve(question, 'kelvin', R_JOULE) });
    slips.push({ kind: 'noR', value: solve(question, 'kelvin', 1) });
    slips.push({ kind: 'inverted', value: 1 / answer });
    return slips;
  }

  const start = question.given[find];
  if (find === 'V' && start?.unit === 'mL') slips.push({ kind: 'litres', value: answer / 1000 });
  // V₂ = V₁ · P₂/P₁ in place of V₁ · P₁/P₂: the same factor, the wrong way.
  if (start) slips.push({ kind: 'inverted', value: start.value ** 2 / answer });
  return slips;
}

/** The slip a wrong answer shows, or `null` where it matches none. */
export function findSlip(question: GasLawQuestion, userAnswer: number): Slip | null {
  return slipsFor(question).find((slip) => near(userAnswer, slip.value)) ?? null;
}
