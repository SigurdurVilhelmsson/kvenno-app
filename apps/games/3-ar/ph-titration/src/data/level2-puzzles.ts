// Level 2: Interactive titration puzzles

import { formatDecimal } from '@shared/utils';

import type { IndicatorType, MonoproticTitration } from '../types';
import { calculatePH } from '../utils/ph-calculations';
import { indicators } from './indicators';
import { getTitrationById } from './titrations';

export interface Level2Puzzle {
  id: number;
  titrationId: number; // Reference to titrations.ts
  taskIs: string;
  /**
   * How far the endpoint, the burette reading where the student stopped, may
   * be from the equivalence volume, in mL. 0,2 since the endpoint became a
   * burette reading read to the drop (2026-11-14); the curve-marking slider it
   * replaced had 1,0 and then 0,5.
   */
  volumeTolerance: number;
  /** Derived by Level 1's rule, never listed by hand: see `acceptableIndicatorsFor`. */
  acceptableIndicators: IndicatorType[];
  hintIs: string;
  explanationIs: string;
}

/** A puzzle as written; its acceptable indicators are derived below. */
type Level2PuzzleData = Omit<Level2Puzzle, 'acceptableIndicators'>;

/**
 * The equivalence pH as the result screen prints it: the curve's own value at
 * the equivalence volume, to one decimal, which is also the precision every
 * indicator's range is written to. HF's curve reaches 7,97 there and the
 * marking readout and the result both say pH 8,0, so the rule is applied to
 * 8,0 — what the student sees — and not to 7,97, which no range here contains.
 */
export function printedEquivalencePH(titrationId: number): number {
  const titration = getTitrationById(titrationId);
  if (!titration) throw new Error(`no titration ${titrationId}`);
  return Math.round(calculatePH(titration, titration.equivalenceVolume) * 10) / 10;
}

/**
 * How close to the equivalence volume an indicator's whole colour change must
 * fall, in mL: about two drops. A drop from a burette is about 0,05 mL.
 */
export const ENDPOINT_WINDOW_ML = 0.1;

type TitrationRef = MonoproticTitration | number;

const resolve = (t: TitrationRef): MonoproticTitration => {
  const titration = typeof t === 'number' ? getTitrationById(t) : t;
  if (!titration) throw new Error(`no titration ${String(t)}`);
  return titration;
};

/** The volume at which the titration's pH reaches `target`, by bisection (pH is monotonic in volume). */
function volumeAtPH(titration: MonoproticTitration, target: number): number {
  const rising = calculatePH(titration, 60) > calculatePH(titration, 0);
  let lo = 0;
  let hi = 60;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (calculatePH(titration, mid) < target === rising) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Where an indicator changes colour on this titration's curve, in mL from the
 * equivalence volume: from where the pH enters its range to where it leaves.
 */
export function colourChangeWindow(t: TitrationRef, indicatorId: string): [number, number] {
  const titration = resolve(t);
  const indicator = indicators.find((i) => i.id === indicatorId);
  if (!indicator) throw new Error(`no indicator ${indicatorId}`);
  const [a, b] = indicator.pHRange.map(
    (pH) => volumeAtPH(titration, pH) - titration.equivalenceVolume
  );
  return [Math.min(a, b), Math.max(a, b)];
}

/**
 * Every indicator whose whole colour change falls within ENDPOINT_WINDOW_ML of
 * the equivalence volume on the curve: where the curve is that steep, the
 * endpoint is the equivalence point to a drop or two. That is the textbook's
 * rule (ch. 14, m68809): any of methyl red, bromothymol blue and
 * phenolphthalein for a strong acid with a strong base, phenolphthalein for a
 * weak acid. Siggi's ruling, 2026-11-14, replacing decision 113 (a), which
 * accepted an indicator only if its range contained the equivalence pH and so
 * marked phenolphthalein wrong for HCl + NaOH, which changes colour within
 * 0,05 mL of it. Before 113 (a) each puzzle listed its indicators by hand,
 * inconsistently. A titration no indicator suits throws here, on import,
 * rather than ship a puzzle nobody can answer.
 */
export function acceptableIndicatorsFor(t: TitrationRef): IndicatorType[] {
  const suited = indicators
    .filter((i) => {
      const [from, to] = colourChangeWindow(t, i.id);
      return from >= -ENDPOINT_WINDOW_ML && to <= ENDPOINT_WINDOW_ML;
    })
    .map((i) => i.id);
  if (suited.length === 0) {
    throw new Error(`titration ${resolve(t).id}: no indicator changes colour at equivalence`);
  }
  return suited;
}

/**
 * The sample's concentration varies around the stored one by this factor,
 * either way, so a classmate's answer does not carry over and the titration
 * finds something the student did not know (2026-11-14). It stays narrow
 * enough that the accepted indicators do not change (level2-puzzles.test.ts).
 */
export const CONCENTRATION_SPREAD = 0.2;

/** Equivalence volumes are kept between these, mL, so the 60 mL burette always reaches them. */
const EQUIVALENCE_RANGE: [number, number] = [10, 50];

/** Rounds to three significant figures, as a concentration on a bottle is written. */
const threeFigures = (x: number) => Number(x.toPrecision(3));

/** A sample of this titration's analyte at another concentration. */
export function sampleOf(base: TitrationRef, molarity: number): MonoproticTitration {
  const t = resolve(base);
  return {
    ...t,
    analyte: { ...t.analyte, molarity },
    // Every titration here reacts 1:1.
    equivalenceVolume: (molarity * t.analyte.volume) / t.titrant.molarity,
  };
}

/** The concentration range a sample of this titration is drawn from, M. */
export function concentrationRange(base: TitrationRef): [number, number] {
  const t = resolve(base);
  const perMl = t.titrant.molarity / t.analyte.volume; // M of sample per mL at equivalence
  return [
    Math.max(t.analyte.molarity * (1 - CONCENTRATION_SPREAD), EQUIVALENCE_RANGE[0] * perMl),
    Math.min(t.analyte.molarity * (1 + CONCENTRATION_SPREAD), EQUIVALENCE_RANGE[1] * perMl),
  ];
}

/** A concentration drawn from `concentrationRange`, to three significant figures. */
export function randomMolarity(base: TitrationRef, rand: () => number = Math.random): number {
  const [lo, hi] = concentrationRange(base);
  return threeFigures(lo + rand() * (hi - lo));
}

/** The concentration the student's own endpoint gives (1:1): what their answer is graded against. */
export function molarityFromEndpoint(sample: MonoproticTitration, endpointMl: number): number {
  return (sample.titrant.molarity * endpointMl) / sample.analyte.volume;
}

/** Relative tolerance on the student's concentration, against their own endpoint. */
export const CONCENTRATION_TOLERANCE = 0.02;

const PUZZLES: Level2PuzzleData[] = [
  {
    id: 1,
    titrationId: 1, // HCl + NaOH (strong-strong)
    taskIs:
      'Títraðu 25,0 mL af saltsýru (HCl) af óþekktum styrk með 0,100 M NaOH. Veldu litvísi, finndu endapunktinn og reiknaðu styrk sýrunnar.',
    volumeTolerance: 0.2,
    hintIs:
      'Þegar sterk sýra er títruð með sterkum basa er jafngildispunkturinn við pH 7 og ferillinn nær lóðréttur þar. Veldu litvísi sem skiptir um lit einhvers staðar á lóðrétta kaflanum.',
    explanationIs:
      'HCl og NaOH gefa NaCl og H₂O. Saltið NaCl er hlutlaust, svo jafngildispunkturinn er við pH 7. Ferillinn fer nær lóðrétt frá pH 4 upp í 10, svo metýlrautt, brómþýmólblátt, fenólftalín og þýmólblátt skipta öll um lit innan við 0,1 mL frá jafngildispunktinum.',
  },
  {
    id: 2,
    titrationId: 5, // CH₃COOH + NaOH (weak-strong)
    taskIs:
      'Títraðu 25,0 mL af ediksýru (CH₃COOH) af óþekktum styrk með 0,100 M NaOH. Athugaðu að jafngildispunkturinn er ekki við pH 7.',
    volumeTolerance: 0.2,
    hintIs:
      'Þegar veik sýra hefur öll hvarfast við sterkan basa er samoka basi hennar eftir í flöskunni. Því er pH hærra en 7 í jafngildispunktinum.',
    explanationIs:
      'CH₃COOH og NaOH gefa CH₃COONa og H₂O. Asetatjónin (CH₃COO⁻) er veikur basi, svo lausnin er basísk í jafngildispunktinum, um pH 8,7. Fenólftalín (pH 8,3–10,0) og þýmólblátt (pH 8,0–9,6) eru góðir litvísar.',
  },
  {
    id: 3,
    titrationId: 2, // HNO₃ + KOH
    taskIs: 'Títraðu 30,0 mL af saltpéturssýru (HNO₃) af óþekktum styrk með 0,100 M KOH.',
    volumeTolerance: 0.2,
    hintIs: 'Hér er sterk sýra títruð með sterkum basa, eins og þegar saltsýra er títruð með NaOH.',
    explanationIs:
      'HNO₃ og KOH gefa KNO₃ og H₂O. Eins og í allri títrun sterkrar sýru með sterkum basa er jafngildispunkturinn við pH 7 og ferillinn nær lóðréttur þar. Metýlrautt, brómþýmólblátt, fenólftalín og þýmólblátt skipta öll um lit innan við 0,1 mL frá jafngildispunktinum.',
  },
  {
    id: 4,
    titrationId: 9, // NH₃ + HCl (weak base + strong acid)
    taskIs:
      'Títraðu 25,0 mL af ammóníaki (NH₃) af óþekktum styrk með 0,100 M HCl. Hér er veikur basi títraður með sterkri sýru.',
    volumeTolerance: 0.2,
    hintIs:
      'Þegar veikur basi hefur allur hvarfast við sterka sýru er samoka sýra hans eftir í flöskunni. Því er pH lægra en 7 í jafngildispunktinum.',
    explanationIs:
      'NH₃ og HCl gefa NH₄Cl. Ammóníumjónin (NH₄⁺) er veik sýra, svo lausnin er súr í jafngildispunktinum, um pH 5,3. Metýlrautt (pH 4,4–6,2) er góður litvísir.',
  },
  {
    id: 5,
    titrationId: 6, // HF + NaOH
    taskIs: 'Títraðu 30,0 mL af flússýru (HF) af óþekktum styrk með 0,100 M NaOH. HF er veik sýra.',
    volumeTolerance: 0.2,
    hintIs:
      'HF er veik sýra, þótt HCl, HBr og HI séu sterkar. Jafngildispunkturinn er því yfir pH 7.',
    explanationIs:
      'HF og NaOH gefa NaF og H₂O. Flúoríðjónin (F⁻) er samoka basi HF og veikur basi, svo lausnin er basísk í jafngildispunktinum, um pH 8,0. Ferillinn er brattur þar, svo brómþýmólblátt, fenólftalín og þýmólblátt skipta öll um lit innan við 0,1 mL frá jafngildispunktinum.',
  },
  {
    id: 6,
    titrationId: 7, // HCOOH + KOH (formic acid)
    taskIs: 'Títraðu 20,0 mL af maurasýru (HCOOH) af óþekktum styrk með 0,100 M KOH.',
    volumeTolerance: 0.2,
    hintIs: 'Maurasýra er veik sýra eins og ediksýra, svo jafngildispunkturinn er yfir pH 7.',
    explanationIs:
      'HCOOH og KOH gefa HCOOK og H₂O. Formíatjónin (HCOO⁻) er veikur basi, svo lausnin er basísk í jafngildispunktinum, um pH 8,3. Fenólftalín (pH 8,3–10,0) og þýmólblátt (pH 8,0–9,6) eru góðir litvísar.',
  },
];

export const LEVEL2_PUZZLES: Level2Puzzle[] = PUZZLES.map((puzzle) => ({
  ...puzzle,
  acceptableIndicators: acceptableIndicatorsFor(puzzle.titrationId),
}));

/** A molarity to three significant figures, with a decimal comma: 0,0960 M. */
export function formatMolarity(m: number): string {
  if (!(m > 0)) return formatDecimal(m, 3);
  const decimals = Math.max(0, 2 - Math.floor(Math.log10(m)));
  return formatDecimal(Number(m.toPrecision(3)), decimals);
}
