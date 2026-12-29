/**
 * Part 1: the six rules for oxidation numbers and the ten formulas a student works through.
 *
 * Each formula lists its terms in the order it is written, so the sum a student is asked to
 * make can be printed back for any answer (`utils/slips.ts`), and `slips.test.ts`
 * holds every stored answer to the one the terms give.
 */

export interface OxidationRule {
  id: number;
  rule: string;
  /** The rule in a few words, for the list beside the questions and on the menu. */
  short: string;
  /** Never the formula and element of a question: see `oxidation-rules.test.ts`. */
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
   * The hint ends by naming the answer (`S þarf því að vera +6.`). A right answer given with it
   * open is not counted (REVIEW-QUEUE C3, extended to this level 2026-11-15).
   */
  hintStatesAnswer?: true;
}

export const oxidationRules: OxidationRule[] = [
  {
    id: 1,
    rule: 'Hreint frumefni hefur oxunartöluna 0',
    short: 'Hreint frumefni: 0',
    example: 'Fe, O₂, N₂ og S₈',
    explanation: 'Þetta á við frumefni sem er ekki í efnasambandi við önnur.',
  },
  {
    id: 2,
    rule: 'Oxunartala einatóma jónar er jöfn hleðslu hennar',
    short: 'Einatóma jón: jöfn hleðslunni',
    example: 'Mg²⁺ er +2, Al³⁺ er +3 og S²⁻ er −2',
    explanation:
      'Einatóma jón er jón úr einu atómi. Í efnasamböndum eru málmar í flokki 1 alltaf +1 og málmar í flokki 2 alltaf +2.',
  },
  {
    id: 3,
    rule: 'Vetni er yfirleitt +1',
    short: 'Vetni: yfirleitt +1',
    example: 'H í HCl, H₂S og CH₄',
    explanation: 'Undantekning: −1 í efnasambandi við málma, t.d. í NaH.',
  },
  {
    id: 4,
    rule: 'Súrefni er yfirleitt −2',
    short: 'Súrefni: yfirleitt −2',
    example: 'O í MgO, SO₂ og CaCO₃',
    explanation: 'Undantekningar: −1 í peroxíðum, t.d. H₂O₂, og +2 í OF₂.',
  },
  {
    id: 5,
    rule: 'Halógenar eru yfirleitt −1',
    short: 'Halógenar: yfirleitt −1',
    example: 'F í HF, Br í KBr og I í MgI₂',
    explanation:
      'F er alltaf −1 í efnasambandi. Cl, Br og I eru það líka, nema í efnasambandi við súrefni eða aðra halógena.',
  },
  {
    id: 6,
    rule: 'Summan er 0 eða hleðsla jónarinnar',
    short: 'Summan: 0 eða hleðsla jónar',
    example: 'MgCl₂: (+2) + 2(−1) = 0\nSO₃²⁻: (+4) + 3(−2) = −2',
    explanation:
      'Leggðu saman oxunartölur allra atómanna. Í óhlöðnu efni er summan 0 og í fjölatóma jón er hún jöfn hleðslunni.',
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
    hint: 'Natríum er +1 og summan er 0.',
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
    hint: 'Vetni er +1 og summan er 0.',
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
    hint: 'Súrefni er −2 og summan er 0.',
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
    hint: 'Þrjú O gefa 3(−2) = −6, svo tvö Fe þurfa að gefa +6 samtals.',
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
    hint: 'Tvö H gefa +2 og fjögur O gefa −8, samtals −6. S þarf því að vera +6.',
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
    hint: 'K gefur +1 og fjögur O gefa −8, samtals −7. Mn þarf því að vera +7.',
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
    hint: 'Þrjú H gefa +3 og summan er 0.',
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
    hint: 'H gefur +1 og þrjú O gefa −6, samtals −5. N þarf því að vera +5.',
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
    hint: 'Súlfatjónin, SO₄²⁻, gefur −2 í heild og summan er 0.',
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
    hint: 'Sjö O gefa −14 og summan er −2, svo tvö Cr þurfa að gefa +12 samtals.',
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
