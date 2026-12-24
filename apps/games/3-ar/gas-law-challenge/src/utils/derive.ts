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
function solve(question: GasLawQuestion, scale: Scale): number {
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
        return (k('n') * R * k('T')) / k('V');
      case 'V':
        return (k('n') * R * k('T')) / k('P');
      case 'T':
        return (k('P') * k('V')) / (k('n') * R);
      case 'n':
        return (k('P') * k('V')) / (R * k('T'));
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

/** Whether `userAnswer` is the answer of a student who did not convert °C to kelvin. */
export function isCelsiusSlip(question: GasLawQuestion, userAnswer: number): boolean {
  const slip = celsiusSlip(question);
  if (slip === null || !Number.isFinite(slip) || slip === 0) return false;
  return Math.abs(userAnswer - slip) <= slip * SLIP_TOLERANCE;
}
