export interface ExperimentData {
  experiment: number;
  concentrationA: number;
  concentrationB: number;
  initialRate: number;
}

export interface RateLawChallenge {
  id: number;
  title: string;
  description: string;
  equation: string;
  /**
   * What the table's two concentrations are of, the second `null` where there is only one. The
   * columns, the rows of buttons and the rate law are written with these. They said [A] and [B]
   * for every reaction until 2026-12-26, and only the hint told that A was BrO₃⁻.
   */
  substances: readonly [string, string | null];
  data: ExperimentData[];
  correctOrderA: number;
  correctOrderB: number;
  /**
   * The card asks for k as well as the orders, so the level gives a field for it and grades it
   * against `rateConstantOf` (decisions item 82). "Reikna k" used to ask for k and grade only
   * the two orders.
   */
  asksForRateConstant?: boolean;
  hint: string;
  explanation: string;
}

/**
 * k, derived from the challenge's own first experiment and its rate law.
 *
 * It used to be stored beside the table as `correctRateConstant`, and nothing held the two
 * together: "Flóknari tilfelli" stored 50 M⁻²s⁻¹ while its rows give
 * 0,005 / (0,1 × 0,1²) = 5 M⁻²s⁻¹. Deriving it makes that disagreement unwritable — the same
 * cure `1-ar/molmassi` and `3-ar/buffer-recipe-creator` got for their stored arithmetic.
 * `rate-constants.test.tsx` checks the result against every row, not just the first.
 */
export function rateConstantOf(challenge: RateLawChallenge): number {
  const row = challenge.data[0];
  const hasB = challenge.data.some((d) => d.concentrationB > 0);
  const denominator =
    row.concentrationA ** challenge.correctOrderA *
    (hasB ? row.concentrationB ** challenge.correctOrderB : 1);
  return row.initialRate / denominator;
}

/** The units offered for k: those of a reaction of order 0, 1, 2 and 3 overall. */
export const RATE_CONSTANT_UNITS = ['M/s', 's⁻¹', 'M⁻¹s⁻¹', 'M⁻²s⁻¹'] as const;

/**
 * The unit of k follows from the overall order alone: M/s divided by M once for each order. It was
 * stored beside each table until 2026-12-30, when the level began to ask for it. An overall order
 * of 4, which only wrong picks can make, has no unit among those offered.
 */
export const unitForOrder = (overall: number): string | undefined => RATE_CONSTANT_UNITS[overall];

export const rateConstantUnitOf = (challenge: RateLawChallenge): string =>
  unitForOrder(challenge.correctOrderA + challenge.correctOrderB)!;

/** How far a student's k may sit from the true one, relative: 2 %, as Hess part 3 grades. */
export const RATE_CONSTANT_TOLERANCE = 0.02;

/** Whether a written k matches the challenge's, read with the decimal comma. */
export function rateConstantMatches(challenge: RateLawChallenge, written: number): boolean {
  const k = rateConstantOf(challenge);
  return Number.isFinite(written) && Math.abs(written - k) <= RATE_CONSTANT_TOLERANCE * k;
}

export const challenges: RateLawChallenge[] = [
  {
    id: 1,
    title: 'Einföld hvörf',
    substances: ['A', 'B'],
    description:
      'Finndu stig efnahvarfsins með tilliti til A og B með því að bera saman tilraunir.',
    equation: 'A + B → myndefni',
    data: [
      { experiment: 1, concentrationA: 0.1, concentrationB: 0.1, initialRate: 0.015 },
      { experiment: 2, concentrationA: 0.2, concentrationB: 0.1, initialRate: 0.03 },
      { experiment: 3, concentrationA: 0.1, concentrationB: 0.2, initialRate: 0.06 },
    ],
    correctOrderA: 1,
    correctOrderB: 2,
    hint: 'Berðu saman tilraunir þar sem aðeins einn styrkur breytist.',
    explanation:
      'Tilraunir 1 og 2: [A] tvöfaldast og hraðinn tvöfaldast, svo stigið er 1. Tilraunir 1 og 3: [B] tvöfaldast og hraðinn fjórfaldast, svo stigið er 2.',
  },
  {
    id: 2,
    title: 'Mettað ensím',
    substances: ['S', null],
    description:
      'Ensím breytir hvarfefninu S í myndefnið P. Ensímið er mettað: hver einasta ensímsameind er þegar upptekin. Finndu stig efnahvarfsins með tilliti til S.',
    equation: 'S → P',
    data: [
      { experiment: 1, concentrationA: 0.5, concentrationB: 0, initialRate: 0.02 },
      { experiment: 2, concentrationA: 1.0, concentrationB: 0, initialRate: 0.02 },
      { experiment: 3, concentrationA: 2.0, concentrationB: 0, initialRate: 0.02 },
    ],
    correctOrderA: 0,
    correctOrderB: 0,
    hint: 'Ef hraðinn breytist ekki þegar styrkur breytist, hvert er stigið?',
    explanation:
      '[S] tvöfaldast en hraðinn helst sá sami, svo hvarfið er 0. stigs og hraðinn er alltaf k = 0,020 M/s. Meira S flýtir ekki fyrir þegar allar ensímsameindirnar eru uppteknar.',
  },
  {
    id: 3,
    title: 'Niðurbrot NO₂',
    substances: ['NO₂', null],
    description: 'Finndu stig efnahvarfsins með tilliti til NO₂.',
    equation: '2NO₂ → 2NO + O₂',
    data: [
      { experiment: 1, concentrationA: 0.01, concentrationB: 0, initialRate: 0.001 },
      { experiment: 2, concentrationA: 0.02, concentrationB: 0, initialRate: 0.004 },
      { experiment: 3, concentrationA: 0.03, concentrationB: 0, initialRate: 0.009 },
    ],
    correctOrderA: 2,
    correctOrderB: 0,
    hint: 'Hvað verður um hraðann þegar styrkurinn tvöfaldast? En þegar hann þrefaldast?',
    explanation:
      'Tilraunir 1 og 2: [NO₂] tvöfaldast og hraðinn fjórfaldast, 2² = 4, svo hvarfið er 2. stigs. k = hraði/[NO₂]² = 0,001/0,01² = 10 M⁻¹s⁻¹.',
  },
  {
    id: 4,
    title: 'Tvö hvarfefni',
    substances: ['BrO₃⁻', 'Br⁻'],
    description:
      'Finndu stig efnahvarfsins með tilliti til BrO₃⁻ og Br⁻. [H⁺] er sá sami í öllum tilraununum.',
    equation: 'BrO₃⁻ + 5Br⁻ + 6H⁺ → 3Br₂ + 3H₂O',
    data: [
      { experiment: 1, concentrationA: 0.1, concentrationB: 0.1, initialRate: 0.8 },
      { experiment: 2, concentrationA: 0.2, concentrationB: 0.1, initialRate: 1.6 },
      { experiment: 3, concentrationA: 0.1, concentrationB: 0.3, initialRate: 2.4 },
    ],
    correctOrderA: 1,
    correctOrderB: 1,
    hint: 'Í tilraunum 1 og 3 þrefaldast [Br⁻]. Hve margfaldur verður hraðinn þá?',
    explanation:
      'Tilraunir 1 og 2: [BrO₃⁻] tvöfaldast og hraðinn tvöfaldast, svo stigið er 1. Tilraunir 1 og 3: [Br⁻] þrefaldast og hraðinn þrefaldast, svo stigið er 1. Hvarfið er líka 2. stigs með tilliti til H⁺, en [H⁺] breytist ekki hér, svo gildið sem reiknast úr töflunni er k[H⁺]², ekki k sjálfur.',
  },
  {
    id: 5,
    title: 'Heildarstig',
    substances: ['H₂', 'NO'],
    description:
      'Finndu stig efnahvarfsins með tilliti til H₂ og NO. Heildarstig hvarfsins er summa þeirra.',
    equation: '2H₂ + 2NO → N₂ + 2H₂O',
    data: [
      { experiment: 1, concentrationA: 0.1, concentrationB: 0.1, initialRate: 0.005 },
      { experiment: 2, concentrationA: 0.2, concentrationB: 0.1, initialRate: 0.01 },
      { experiment: 3, concentrationA: 0.1, concentrationB: 0.2, initialRate: 0.02 },
    ],
    correctOrderA: 1,
    correctOrderB: 2,
    hint: 'Finndu tvær tilraunir þar sem aðeins [H₂] breytist og aðrar tvær þar sem aðeins [NO] breytist.',
    explanation:
      'Tilraunir 1 og 2: [H₂] tvöfaldast og hraðinn tvöfaldast, svo stigið er 1. Tilraunir 1 og 3: [NO] tvöfaldast og hraðinn fjórfaldast, svo stigið er 2. Heildarstigið er 1 + 2 = 3.',
  },
  {
    id: 6,
    title: 'Reikna k',
    substances: ['A', 'B'],
    description: 'Finndu fyrst stigin og reiknaðu svo hraðafastann k.',
    equation: 'A + 2B → C',
    data: [
      { experiment: 1, concentrationA: 0.5, concentrationB: 0.5, initialRate: 0.25 },
      { experiment: 2, concentrationA: 1.0, concentrationB: 0.5, initialRate: 0.5 },
      { experiment: 3, concentrationA: 0.5, concentrationB: 1.0, initialRate: 1.0 },
    ],
    correctOrderA: 1,
    correctOrderB: 2,
    asksForRateConstant: true,
    hint: 'k = hraði/([A]^m[B]^n). Settu inn tölurnar úr einni tilraun.',
    explanation:
      'hraði = k[A][B]². Úr tilraun 1: k = 0,250/(0,50 × 0,50²) = 0,250/0,125 = 2,0 M⁻²s⁻¹.',
  },
];
