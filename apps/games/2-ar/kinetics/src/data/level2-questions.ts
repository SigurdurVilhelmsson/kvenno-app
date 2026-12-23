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
  data: ExperimentData[];
  correctOrderA: number;
  correctOrderB: number;
  rateConstantUnit: string;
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

/** How far a student's k may sit from the true one, relative: 2 %, as Hess Stig 3 grades. */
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
    rateConstantUnit: 'M⁻²s⁻¹',
    hint: 'Berðu saman tilraunir þar sem aðeins einn styrkur breytist',
    explanation:
      'Tilraun 1→2: [A] tvöfaldast, hraðinn tvöfaldast → 1. stig í A. Tilraun 1→3: [B] tvöfaldast, hraðinn fjórfaldast → 2. stig í B.',
  },
  {
    id: 2,
    title: 'Mettað ensím',
    description: 'Ensímhvarf þar sem ensímið er mettað. Finndu stig efnahvarfsins.',
    equation: 'S → P (ensímhvörf)',
    data: [
      { experiment: 1, concentrationA: 0.5, concentrationB: 0, initialRate: 0.02 },
      { experiment: 2, concentrationA: 1.0, concentrationB: 0, initialRate: 0.02 },
      { experiment: 3, concentrationA: 2.0, concentrationB: 0, initialRate: 0.02 },
    ],
    correctOrderA: 0,
    correctOrderB: 0,
    rateConstantUnit: 'M·s⁻¹',
    hint: 'Ef hraðinn breytist ekki þegar styrkur breytist, hvert er stigið?',
    explanation:
      'Styrkur tvöfaldast en hraðinn helst sá sami → 0. stigs hvörf, svo hraði = k = 0,020 M·s⁻¹ (eining: styrkur/tími fyrir 0. stigs hvörf). Þegar ensím eru mettuð virka hvörf oft á 0. stigi.',
  },
  {
    id: 3,
    title: 'Niðurbrot NO₂',
    description: 'Finndu hraðalögmálið fyrir þetta hvarf.',
    equation: '2NO₂ → 2NO + O₂',
    data: [
      { experiment: 1, concentrationA: 0.01, concentrationB: 0, initialRate: 0.001 },
      { experiment: 2, concentrationA: 0.02, concentrationB: 0, initialRate: 0.004 },
      { experiment: 3, concentrationA: 0.03, concentrationB: 0, initialRate: 0.009 },
    ],
    correctOrderA: 2,
    correctOrderB: 0,
    rateConstantUnit: 'M⁻¹s⁻¹',
    hint: 'Hvað gerist við hraðann þegar styrkur tvöfaldast? Þrefaldast?',
    explanation:
      'Tilraun 1→2: [NO₂] tvöfaldast (×2), hraðinn fjórfaldast (×4 = 2²) → 2. stigs. k = hraði/[A]² = 0,001/0,01² = 10 M⁻¹s⁻¹.',
  },
  {
    id: 4,
    title: 'Tvö hvarfefni',
    description: 'Greindu stig efnahvarfsins með tilliti til bæði BrO₃⁻ og Br⁻.',
    equation: 'BrO₃⁻ + 5Br⁻ + 6H⁺ → 3Br₂ + 3H₂O',
    data: [
      { experiment: 1, concentrationA: 0.1, concentrationB: 0.1, initialRate: 0.8 },
      { experiment: 2, concentrationA: 0.2, concentrationB: 0.1, initialRate: 1.6 },
      { experiment: 3, concentrationA: 0.1, concentrationB: 0.3, initialRate: 2.4 },
    ],
    correctOrderA: 1,
    correctOrderB: 1,
    rateConstantUnit: 'M⁻¹s⁻¹',
    hint: 'A = BrO₃⁻, B = Br⁻. [H⁺] er sá sami í öllum tilraununum.',
    explanation:
      'Tilraun 1→2: [A] tvöfaldast → hraðinn tvöfaldast → 1. stig í A. Tilraun 1→3: [B] þrefaldast → hraðinn þrefaldast → 1. stig í B. Hvarfið er líka 2. stigs í H⁺: hraði = k[BrO₃⁻][Br⁻][H⁺]². Hér er [H⁺] sá sami í öllum tilraunum, svo hraðafastinn sem reiknast úr töflunni er k[H⁺]², ekki k sjálfur.',
  },
  {
    id: 5,
    title: 'Flóknari tilfelli',
    description: 'Ákvarðaðu heildarstig efnahvarfsins.',
    equation: '2H₂ + 2NO → N₂ + 2H₂O',
    data: [
      { experiment: 1, concentrationA: 0.1, concentrationB: 0.1, initialRate: 0.005 },
      { experiment: 2, concentrationA: 0.2, concentrationB: 0.1, initialRate: 0.01 },
      { experiment: 3, concentrationA: 0.1, concentrationB: 0.2, initialRate: 0.02 },
    ],
    correctOrderA: 1,
    correctOrderB: 2,
    rateConstantUnit: 'M⁻²s⁻¹',
    hint: 'A = H₂, B = NO. Heildarstig = m + n',
    explanation:
      '1. stig með tilliti til H₂ og 2. stig með tilliti til NO. Heildarstig = 1 + 2 = 3, svo hvörfin eru 3. stigs.',
  },
  {
    id: 6,
    title: 'Reikna k',
    description: 'Þú veist nú stig efnahvarfsins. Reiknaðu hraðafastann k.',
    equation: 'A + 2B → C',
    data: [
      { experiment: 1, concentrationA: 0.5, concentrationB: 0.5, initialRate: 0.25 },
      { experiment: 2, concentrationA: 1.0, concentrationB: 0.5, initialRate: 0.5 },
      { experiment: 3, concentrationA: 0.5, concentrationB: 1.0, initialRate: 1.0 },
    ],
    correctOrderA: 1,
    correctOrderB: 2,
    rateConstantUnit: 'M⁻²s⁻¹',
    asksForRateConstant: true,
    hint: 'k = hraði / ([A]^m × [B]^n)',
    explanation:
      'hraði = k[A][B]². Notum tilraun 1: k = 0,250 / (0,50 × 0,50²) = 0,250 / 0,125 = 2,0 M⁻²s⁻¹.',
  },
];
