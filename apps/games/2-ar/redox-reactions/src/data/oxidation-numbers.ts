/**
 * Stig 1: the six rules for oxidation numbers and the ten formulas a student works through.
 *
 * Each formula lists its terms in the order it is written, so the sum a student is asked to
 * make can be printed back for any answer (`utils/slips.ts`), and `oxidation-numbers.test.ts`
 * holds every stored answer to the one the terms give.
 */

export interface OxidationRule {
  id: number;
  rule: string;
  example: string;
  explanation: string;
}

/** One term of a formula: a symbol, how many of it, and its oxidation number. */
export interface OxidationTerm {
  /** `H`, `O`, or a group taken whole (`SO₄`). */
  symbol: string;
  count: number;
  /** `null` marks the element the question asks about. */
  ox: number | null;
}

export interface OxidationProblem {
  id: number;
  compound: string;
  compoundDisplay: string;
  targetElement: string;
  correctAnswer: number;
  /** The formula's terms, in the order it is written. Exactly one has `ox: null`. */
  terms: OxidationTerm[];
  /** The sum the oxidation numbers make: 0, or the charge of an ion. */
  charge: number;
  hint: string;
  /**
   * The hint ends by naming the answer (`S þarf að vera +6`). A right answer given with it
   * open is not counted (REVIEW-QUEUE C3, extended to this level 2026-11-15).
   */
  hintStatesAnswer?: true;
}

export const oxidationRules: OxidationRule[] = [
  {
    id: 1,
    rule: 'Hreint frumefni = 0',
    example: 'Fe, O₂, N₂, S₈',
    explanation: 'Öll frumefni í sinni hreinustu mynd hafa oxunartölu 0',
  },
  {
    id: 2,
    rule: 'Einatóma jón = hleðsla',
    example: 'Na⁺ = +1, Cl⁻ = −1, Fe³⁺ = +3',
    explanation: 'Oxunartala einatóma jónar er jöfn hleðslu hennar',
  },
  {
    id: 3,
    rule: 'Vetni (H) = +1 yfirleitt',
    example: 'H₂O, HCl, NH₃',
    explanation: 'Vetni er +1 nema í málmhýdríðum (þá −1)',
  },
  {
    id: 4,
    rule: 'Súrefni (O) = −2 yfirleitt',
    example: 'H₂O, CO₂, MgO',
    explanation: 'Súrefni er −2 nema í peroxíðum (−1) og OF₂ (+2)',
  },
  {
    id: 5,
    rule: 'Halógenar = −1 yfirleitt',
    example: 'NaCl, HBr, KI',
    explanation: 'F, Cl, Br, I eru −1 þegar þau eru bundin við málma eða vetni',
  },
  {
    id: 6,
    rule: 'Summa = 0 (hlutlaust) eða hleðsla (jón)',
    example: 'H₂O: 2(+1) + (−2) = 0',
    explanation: 'Summa allra oxunartalna í sameind jafngildir heildarhleðslu',
  },
];

export const problems: OxidationProblem[] = [
  {
    id: 1,
    compound: 'NaCl',
    compoundDisplay: 'NaCl',
    targetElement: 'Cl',
    correctAnswer: -1,
    terms: [
      { symbol: 'Na', count: 1, ox: 1 },
      { symbol: 'Cl', count: 1, ox: null },
    ],
    charge: 0,
    hint: 'Natríum er +1, summan er 0',
  },
  {
    id: 2,
    compound: 'H2O',
    compoundDisplay: 'H₂O',
    targetElement: 'O',
    correctAnswer: -2,
    terms: [
      { symbol: 'H', count: 2, ox: 1 },
      { symbol: 'O', count: 1, ox: null },
    ],
    charge: 0,
    hint: 'Vetni er +1, summan er 0',
  },
  {
    id: 3,
    compound: 'CO2',
    compoundDisplay: 'CO₂',
    targetElement: 'C',
    correctAnswer: 4,
    terms: [
      { symbol: 'C', count: 1, ox: null },
      { symbol: 'O', count: 2, ox: -2 },
    ],
    charge: 0,
    hint: 'Súrefni er −2, summan er 0',
  },
  {
    id: 4,
    compound: 'Fe2O3',
    compoundDisplay: 'Fe₂O₃',
    targetElement: 'Fe',
    correctAnswer: 3,
    terms: [
      { symbol: 'Fe', count: 2, ox: null },
      { symbol: 'O', count: 3, ox: -2 },
    ],
    charge: 0,
    hint: '3 súrefni × (−2) = −6, þú þarft +6 frá 2 Fe',
  },
  {
    id: 5,
    compound: 'H2SO4',
    compoundDisplay: 'H₂SO₄',
    targetElement: 'S',
    correctAnswer: 6,
    terms: [
      { symbol: 'H', count: 2, ox: 1 },
      { symbol: 'S', count: 1, ox: null },
      { symbol: 'O', count: 4, ox: -2 },
    ],
    charge: 0,
    hint: '2H (+2) + 4O (−8) = −6, S þarf að vera +6',
    hintStatesAnswer: true,
  },
  {
    id: 6,
    compound: 'KMnO4',
    compoundDisplay: 'KMnO₄',
    targetElement: 'Mn',
    correctAnswer: 7,
    terms: [
      { symbol: 'K', count: 1, ox: 1 },
      { symbol: 'Mn', count: 1, ox: null },
      { symbol: 'O', count: 4, ox: -2 },
    ],
    charge: 0,
    hint: 'K (+1) + 4O (−8) = −7, Mn þarf að vera +7',
    hintStatesAnswer: true,
  },
  {
    id: 7,
    compound: 'NH3',
    compoundDisplay: 'NH₃',
    targetElement: 'N',
    correctAnswer: -3,
    terms: [
      { symbol: 'N', count: 1, ox: null },
      { symbol: 'H', count: 3, ox: 1 },
    ],
    charge: 0,
    hint: '3H = +3, summan er 0',
  },
  {
    id: 8,
    compound: 'HNO3',
    compoundDisplay: 'HNO₃',
    targetElement: 'N',
    correctAnswer: 5,
    terms: [
      { symbol: 'H', count: 1, ox: 1 },
      { symbol: 'N', count: 1, ox: null },
      { symbol: 'O', count: 3, ox: -2 },
    ],
    charge: 0,
    hint: 'H (+1) + 3O (−6) = −5, N þarf að vera +5',
    hintStatesAnswer: true,
  },
  {
    id: 9,
    compound: 'CuSO4',
    compoundDisplay: 'CuSO₄',
    targetElement: 'Cu',
    correctAnswer: 2,
    // The SO₄²⁻ ion is taken whole, as the hint does.
    terms: [
      { symbol: 'Cu', count: 1, ox: null },
      { symbol: 'SO₄', count: 1, ox: -2 },
    ],
    charge: 0,
    hint: 'SO₄ er −2 (súlfatjón)',
  },
  {
    id: 10,
    compound: 'Cr2O7_2-',
    compoundDisplay: 'Cr₂O₇²⁻',
    targetElement: 'Cr',
    correctAnswer: 6,
    terms: [
      { symbol: 'Cr', count: 2, ox: null },
      { symbol: 'O', count: 7, ox: -2 },
    ],
    charge: -2,
    hint: '7O (−14) + heildarhleðsla (−2), 2 Cr þarf að gefa +12',
  },
];

/**
 * Whether the problem's formula is an ion, which its id marks with a charge suffix
 * (`Cr2O7_2-`). The question used to call every formula a molecule, NaCl and CuSO₄
 * included, which are ionic compounds, and Cr₂O₇²⁻, which is an ion (decisions item 85).
 */
export function isIon(problem: OxidationProblem): boolean {
  return /_\d*[+-]$/.test(problem.compound);
}
