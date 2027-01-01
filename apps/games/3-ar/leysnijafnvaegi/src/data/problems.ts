/**
 * The problems Leysnijafnvægi serves.
 *
 * **No answer is written down.** Each problem names a salt and the numbers a
 * student would be given; the engine computes what follows. The old
 * `solubility-equilibrium` stored 21 answer keys beside the data they came
 * from — the assessment recomputed them and they were sound, but the PbI₂ pair
 * had already drifted apart (9,8 × 10⁻⁹ stored against 8,8 × 10⁻⁹ derived), and
 * one drift in a file is the whole argument for not keeping two copies.
 */

import {
  molarSolubility,
  mixAndCompare,
  precipitationOrder,
  solubilityWithCommonIon,
} from '../engine/ksp';
import { SALTS, saltBy } from './salts';

export type Difficulty = 'ledd' | 'mid' | 'thung';

/** "Here is Ksp — what is the molar solubility?" and its inverse. */
export interface SolubilityProblem {
  id: string;
  formula: string;
  difficulty: Difficulty;
  direction: 'kspToS' | 'sToKsp';
  /** Derived, never stored. */
  answer: number;
}

/**
 * No page before part 2 prints what one of these asks for. Part 1 works Ag₂CrO₄ out, Nærmynd and
 * the opening search give AgCl's solubility, and Kanna gives a solubility to one figure only,
 * which is not enough for an answer; until 2026-12-27 five of the ten answers stood on those
 * pages. The salts asked about from the other end, from s to Ksp, are not in Kanna's list.
 * The first is CuCO₃ and not CaCO₃, whose 6,7 × 10⁻⁵ M is by chance also part 1's answer.
 * NiCO₃ is a 1:1 salt after a row of cube roots, so the ratio has to be read each time.
 */
type SolubilitySource = Pick<SolubilityProblem, 'formula' | 'difficulty' | 'direction'>;

const SOLUBILITY_ORDER: SolubilitySource[] = [
  { formula: 'CuCO₃', difficulty: 'ledd', direction: 'kspToS' },
  { formula: 'FeCO₃', difficulty: 'ledd', direction: 'kspToS' },
  { formula: 'SrCO₃', difficulty: 'ledd', direction: 'sToKsp' },
  { formula: 'CaF₂', difficulty: 'mid', direction: 'kspToS' },
  { formula: 'PbF₂', difficulty: 'mid', direction: 'kspToS' },
  { formula: 'Mn(OH)₂', difficulty: 'mid', direction: 'sToKsp' },
  { formula: 'PbCl₂', difficulty: 'mid', direction: 'kspToS' },
  { formula: 'Ag₂CO₃', difficulty: 'thung', direction: 'kspToS' },
  { formula: 'NiCO₃', difficulty: 'thung', direction: 'kspToS' },
  { formula: 'Ag₂SO₄', difficulty: 'thung', direction: 'sToKsp' },
];

/**
 * The second time through. The rule above leaves five salts to ask about from s to Ksp, and only
 * two of them are 1:2 or 2:1, so Ag₂SO₄ is asked the same way both times; PbF₂, PbCl₂ and Ag₂CO₃
 * come again too, and the other six are another salt or the same salt from the other end.
 */
const SOLUBILITY_AGAIN: SolubilitySource[] = [
  { formula: 'SrCO₃', difficulty: 'ledd', direction: 'kspToS' },
  { formula: 'AgBr', difficulty: 'ledd', direction: 'kspToS' },
  { formula: 'CuCO₃', difficulty: 'ledd', direction: 'sToKsp' },
  { formula: 'Mn(OH)₂', difficulty: 'mid', direction: 'kspToS' },
  { formula: 'PbCl₂', difficulty: 'mid', direction: 'kspToS' },
  { formula: 'AgI', difficulty: 'mid', direction: 'kspToS' },
  { formula: 'PbF₂', difficulty: 'mid', direction: 'kspToS' },
  { formula: 'NiCO₃', difficulty: 'thung', direction: 'sToKsp' },
  { formula: 'Ag₂CO₃', difficulty: 'thung', direction: 'kspToS' },
  { formula: 'Ag₂SO₄', difficulty: 'thung', direction: 'sToKsp' },
];

const solubilityRun = (order: SolubilitySource[]): SolubilityProblem[] =>
  order.map((p) => {
    const salt = saltBy(p.formula);
    return {
      id: `${p.formula}-${p.direction}`,
      formula: p.formula,
      difficulty: p.difficulty,
      direction: p.direction,
      answer: p.direction === 'kspToS' ? molarSolubility(salt) : salt.ksp,
    };
  });

/** What part 2 asks, the first time through and the next. */
export const SOLUBILITY_ROUNDS = [SOLUBILITY_ORDER, SOLUBILITY_AGAIN].map(solubilityRun);
export const SOLUBILITY_PROBLEMS: SolubilityProblem[] = SOLUBILITY_ROUNDS[0];

/** The common-ion effect: same salt, pure water against a solution of one ion. */
export interface CommonIonProblem {
  id: string;
  formula: string;
  ion: 'cation' | 'anion';
  concentration: number;
  difficulty: Difficulty;
  pure: number;
  exact: number;
  approximate: number;
  /** How many times less soluble. The number that makes the point. */
  suppression: number;
}

const COMMON_ION_ORDER: {
  formula: string;
  ion: 'cation' | 'anion';
  concentration: number;
  difficulty: Difficulty;
}[] = [
  { formula: 'AgCl', ion: 'anion', concentration: 0.1, difficulty: 'ledd' },
  { formula: 'AgCl', ion: 'cation', concentration: 0.01, difficulty: 'ledd' },
  { formula: 'BaSO₄', ion: 'anion', concentration: 0.05, difficulty: 'mid' },
  { formula: 'CaF₂', ion: 'anion', concentration: 0.01, difficulty: 'thung' },
  { formula: 'CaF₂', ion: 'cation', concentration: 0.01, difficulty: 'thung' },
  { formula: 'Ag₂CrO₄', ion: 'cation', concentration: 0.01, difficulty: 'thung' },
];

export const COMMON_ION_PROBLEMS: CommonIonProblem[] = COMMON_ION_ORDER.map((p) => {
  const salt = saltBy(p.formula);
  const pure = molarSolubility(salt);
  const { exact, approximate } = solubilityWithCommonIon(salt, p.ion, p.concentration);
  return {
    id: `${p.formula}-${p.ion}-${p.concentration}`,
    formula: p.formula,
    ion: p.ion,
    concentration: p.concentration,
    difficulty: p.difficulty,
    pure,
    exact,
    approximate,
    suppression: pure / exact,
  };
});

/** Mix two solutions: does a precipitate form? */
export interface MixingProblem {
  id: string;
  formula: string;
  difficulty: Difficulty;
  cation: { concentration: number; volume: number; source: string };
  anion: { concentration: number; volume: number; source: string };
  context: string;
  /** Everything below is derived. */
  q: number;
  ksp: number;
  precipitates: boolean;
  ratio: number;
  diluted: { cation: number; anion: number };
}

type MixingSource = Omit<MixingProblem, 'q' | 'ksp' | 'precipitates' | 'ratio' | 'diluted' | 'id'>;

const MIXING_ORDER: MixingSource[] = [
  {
    formula: 'AgCl',
    difficulty: 'ledd',
    cation: { concentration: 2.0e-4, volume: 0.05, source: 'AgNO₃' },
    anion: { concentration: 2.0e-4, volume: 0.05, source: 'NaCl' },
    context: 'Blandan verður strax skýjuð.',
  },
  {
    formula: 'AgCl',
    difficulty: 'mid',
    cation: { concentration: 2.0e-6, volume: 0.05, source: 'AgNO₃' },
    anion: { concentration: 2.0e-6, volume: 0.05, source: 'NaCl' },
    context:
      'Sömu efni og í dæmi 1 en hundrað sinnum þynnri lausnir. Nú helst allt uppleyst, þótt AgCl sé torleyst.',
  },
  {
    formula: 'BaSO₄',
    difficulty: 'mid',
    // 1,0 × 10⁻³ M, not 10⁻⁴: at 10⁻⁴ the verdict was "precipitates" by Brown and
    // "does not" by the Icelandic book, whose Ksp for BaSO₄ is 209 times larger.
    cation: { concentration: 1.0e-3, volume: 0.1, source: 'BaCl₂' },
    anion: { concentration: 1.0e-3, volume: 0.1, source: 'Na₂SO₄' },
    context: 'Rúmmálin eru jöfn, svo styrkur beggja jóna helmingast við blöndunina.',
  },
  {
    formula: 'BaSO₄',
    difficulty: 'thung',
    // 4,0 × 10⁻³ M for the same reason as the problem above.
    cation: { concentration: 4.0e-3, volume: 0.025, source: 'BaCl₂' },
    anion: { concentration: 4.0e-3, volume: 0.075, source: 'Na₂SO₄' },
    context:
      'Rúmmálin eru ekki jöfn: [Ba²⁺] verður fjórðungur af því sem var en [SO₄²⁻] þrír fjórðu. Algeng villa er að helminga styrk beggja jóna.',
  },
  {
    formula: 'CaF₂',
    difficulty: 'thung',
    // Q is 5,5 times Ksp, in both books: the one mixing problem whose ratio is a
    // small number, since the two BaSO₄ problems had to move far over the line.
    cation: { concentration: 1.2e-3, volume: 0.05, source: 'CaCl₂' },
    anion: { concentration: 1.2e-3, volume: 0.05, source: 'NaF' },
    context: 'Hlutfallið er 1:2, svo [F⁻] fer í annað veldi í Q.',
  },
  {
    // The close call is AgBr, which both books give as 5,0 × 10⁻¹³. It was SrCO₃,
    // with Q 3 % under Brown's Ksp and 29 % over the Icelandic book's, so a
    // student checking their own book got the opposite verdict.
    formula: 'AgBr',
    difficulty: 'mid',
    cation: { concentration: 1.3e-6, volume: 0.05, source: 'AgNO₃' },
    anion: { concentration: 1.3e-6, volume: 0.05, source: 'NaBr' },
    context: 'Hér munar svo litlu að ekki er hægt að giska. Það verður að reikna.',
  },
];

/**
 * The second time through: other salts and amounts, and four of the six verdicts turned round, so
 * the answers of the first run are no help. Every verdict is the same in both books here too.
 */
const MIXING_AGAIN: MixingSource[] = [
  {
    formula: 'AgBr',
    difficulty: 'ledd',
    cation: { concentration: 2.0e-5, volume: 0.05, source: 'AgNO₃' },
    anion: { concentration: 2.0e-5, volume: 0.05, source: 'NaBr' },
    context: 'Blandan verður strax skýjuð.',
  },
  {
    formula: 'AgBr',
    difficulty: 'mid',
    cation: { concentration: 2.0e-7, volume: 0.05, source: 'AgNO₃' },
    anion: { concentration: 2.0e-7, volume: 0.05, source: 'NaBr' },
    context:
      'Sömu efni og í dæmi 1 en hundrað sinnum þynnri lausnir. Nú helst allt uppleyst, þótt AgBr sé torleyst.',
  },
  {
    formula: 'BaSO₄',
    difficulty: 'mid',
    cation: { concentration: 1.0e-5, volume: 0.1, source: 'BaCl₂' },
    anion: { concentration: 1.0e-5, volume: 0.1, source: 'Na₂SO₄' },
    context: 'Rúmmálin eru jöfn, svo styrkur beggja jóna helmingast við blöndunina.',
  },
  {
    formula: 'BaSO₄',
    difficulty: 'thung',
    cation: { concentration: 2.0e-3, volume: 0.08, source: 'BaCl₂' },
    anion: { concentration: 2.0e-3, volume: 0.02, source: 'Na₂SO₄' },
    context:
      'Rúmmálin eru ekki jöfn: [Ba²⁺] verður fjórir fimmtu af því sem var en [SO₄²⁻] aðeins fimmtungur. Algeng villa er að helminga styrk beggja jóna.',
  },
  {
    // Without the square Q would be over Ksp, so here the power decides the verdict.
    formula: 'CaF₂',
    difficulty: 'thung',
    cation: { concentration: 4.0e-4, volume: 0.05, source: 'CaCl₂' },
    anion: { concentration: 4.0e-4, volume: 0.05, source: 'NaF' },
    context: 'Hlutfallið er 1:2, svo [F⁻] fer í annað veldi í Q.',
  },
  {
    formula: 'AgCl',
    difficulty: 'mid',
    cation: { concentration: 3.0e-5, volume: 0.05, source: 'AgNO₃' },
    anion: { concentration: 3.0e-5, volume: 0.05, source: 'NaCl' },
    context: 'Hér munar svo litlu að ekki er hægt að giska. Það verður að reikna.',
  },
];

const mixingRun = (order: MixingSource[]): MixingProblem[] =>
  order.map((p) => {
    const salt = saltBy(p.formula);
    const result = mixAndCompare(salt, p.cation, p.anion);
    return {
      ...p,
      id: `${p.formula}-${p.cation.concentration}-${p.cation.volume}-${p.anion.volume}`,
      q: result.q,
      ksp: result.ksp,
      precipitates: result.precipitates,
      ratio: result.ratio,
      diluted: result.diluted,
    };
  });

/** What part 3 counts, the first time through and the next. */
export const MIXING_ROUNDS = [MIXING_ORDER, MIXING_AGAIN].map(mixingRun);
export const MIXING_PROBLEMS: MixingProblem[] = MIXING_ROUNDS[0];

/** Fractional precipitation: which comes down first? */
export interface FractionalProblem {
  id: string;
  sharedIon: 'cation' | 'anion';
  sharedIonName: string;
  difficulty: Difficulty;
  context: string;
  candidates: { formula: string; otherIonConcentration: number }[];
  /** Derived, in order. */
  order: { formula: string; threshold: number }[];
  /** True where the first to precipitate is NOT the one with the lower Ksp. */
  defeatsKspOrdering: boolean;
}

const FRACTIONAL_ORDER: Omit<FractionalProblem, 'order' | 'defeatsKspOrdering'>[] = [
  {
    id: 'mohr',
    sharedIon: 'cation',
    sharedIonName: 'Ag⁺',
    difficulty: 'thung',
    context:
      'Þetta er Mohr-títrun, sem mælir styrk klóríðs. Rautt Ag₂CrO₄ sést ekki fyrr en næstum allt Cl⁻ er fallið út, svo CrO₄²⁻ nýtist sem litvísir.',
    // Not the 0,010 M of each that Nærmynd's scene shows, so the numbers are still to be worked
    // out here; the chromate is as dilute as an indicator is.
    candidates: [
      { formula: 'AgCl', otherIonConcentration: 0.1 },
      { formula: 'Ag₂CrO₄', otherIonConcentration: 0.005 },
    ],
  },
  {
    id: 'kolefni',
    sharedIon: 'anion',
    sharedIonName: 'CO₃²⁻',
    difficulty: 'mid',
    context:
      'Hér er hlutfallið 1:1 í öllum söltunum og styrkur jónanna sá sami, svo röðin fylgir Ksp. Berðu það saman við dæmið á undan.',
    candidates: [
      { formula: 'CaCO₃', otherIonConcentration: 0.01 },
      { formula: 'SrCO₃', otherIonConcentration: 0.01 },
      { formula: 'FeCO₃', otherIonConcentration: 0.01 },
    ],
  },
];

export const FRACTIONAL_PROBLEMS: FractionalProblem[] = FRACTIONAL_ORDER.map((p) => {
  const order = precipitationOrder(
    p.sharedIon,
    p.candidates.map((c) => ({
      salt: saltBy(c.formula),
      otherIonConcentration: c.otherIonConcentration,
    }))
  );
  const byThreshold = order.map((o) => o.salt.ksp);
  const sortedByKsp = [...byThreshold].sort((a, b) => a - b);
  return {
    ...p,
    order: order.map((o) => ({ formula: o.salt.formula, threshold: o.threshold })),
    defeatsKspOrdering: byThreshold.some((k, i) => k !== sortedByKsp[i]),
  };
});

/** Every salt the problems actually reach, for a coverage test. */
export const USED_FORMULAS = new Set<string>([
  ...SOLUBILITY_ROUNDS.flat().map((p) => p.formula),
  ...COMMON_ION_PROBLEMS.map((p) => p.formula),
  ...MIXING_ROUNDS.flat().map((p) => p.formula),
  ...FRACTIONAL_PROBLEMS.flatMap((p) => p.candidates.map((c) => c.formula)),
]);

export const POOL_SIZE = SALTS.length;
