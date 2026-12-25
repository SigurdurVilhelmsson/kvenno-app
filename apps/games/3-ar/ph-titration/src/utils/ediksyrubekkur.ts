/**
 * The numbers behind Ediksýrutilraunin, the class lab "Títrun ediksýru með NaOH" as a lab
 * screen (Tilraun 4, EFNA3JL05).
 *
 * The worksheet: NaOH weighed for 250 mL of 0,10 M and its exact concentration worked out;
 * 25,00 mL of an unknown ediksýra titrated to the first pink of fenólftalín; then a second
 * 25,00 mL titrated with a pH meter in the glass, 1,0 mL at a time and 0,5 mL at a time
 * once within 5 mL of the first titration's end, to 5 mL past it; the curve drawn and read.
 *
 * What is typed in here is the worksheet's quantities and the three things the screen
 * invents: the acid on the shelf, what the group weighed and where the búretta stood.
 * Every pH is the game's own `calculateWeakStrongPH` with Ka from the shared table of
 * Appendix D, so the curve is the one the levels and Nærmynd draw. Each step is worked out
 * from the steps before it as the Mæliblað prints them, so a worked answer can be followed
 * on a calculator from the record alone.
 */
import { APPENDIX_D1_ACIDS, pKa as pKaOf } from '@shared/data/appendix-d';
import { parseFormula } from '@shared/utils';
import { rounded, tableMolarMass } from '@shared/utils/labNumbers';

import { indicators } from '../data/indicators';
import { calculateWeakStrongPH } from './ph-calculations';

export { rounded } from '@shared/utils/labNumbers';

/** The base in the búretta and the acid in the glass. */
export const BASE = 'NaOH';
export const ACID = 'CH₃COOH';

// --------------------------------------------------------------- the equation

export interface Term {
  formula: string;
  coefficient: number;
  phase: 's' | 'l' | 'g' | 'aq';
}

/**
 * The neutralisation with the salt in one piece, so that its atoms can be counted. The
 * worksheet writes the salt as its two ions.
 */
export const NEUTRALISATION: { left: Term[]; right: Term[] } = {
  left: [
    { formula: ACID, coefficient: 1, phase: 'aq' },
    { formula: BASE, coefficient: 1, phase: 'aq' },
  ],
  right: [
    { formula: 'CH₃COONa', coefficient: 1, phase: 'aq' },
    { formula: 'H₂O', coefficient: 1, phase: 'l' },
  ],
};

const termText = ({ coefficient, formula, phase }: Term): string =>
  `${coefficient === 1 ? '' : coefficient}${formula}(${phase})`;

/** The equation as it is written. */
export const equationText = (): string =>
  `${NEUTRALISATION.left.map(termText).join(' + ')} → ${NEUTRALISATION.right
    .map(termText)
    .join(' + ')}`;

/** Each element's atoms on one side of the equation. */
export function atomsOn(side: Term[]): Record<string, number> {
  const atoms: Record<string, number> = {};
  for (const each of side) {
    for (const { symbol, count } of parseFormula(each.formula)) {
      atoms[symbol] = (atoms[symbol] ?? 0) + count * each.coefficient;
    }
  }
  return atoms;
}

/** The mól of NaOH each mól of the acid takes, from the equation. */
export function basePerAcid(): number {
  const of = (formula: string): number => {
    const found = NEUTRALISATION.left.find((each) => each.formula === formula);
    if (!found) throw new Error(`${formula} is not in ${equationText()}`);
    return found.coefficient;
  };
  return of(BASE) / of(ACID);
}

// -------------------------------------------------------------- the worksheet

/** What the worksheet states. */
export const WORKSHEET = {
  /** The mæliflaska, in mL, and the concentration aimed at, in M. */
  flaskMl: 250,
  targetMolar: 0.1,
  /** The sample the belgpípetta measures, in mL. */
  sampleMl: 25,
  /** The búretta, in mL, and how closely it is read ("±0,05 mL"). */
  buretteMl: 50,
  readingMl: 0.05,
  /** The second titration: 1,0 mL at a time, 0,5 mL at a time near the end. */
  coarseStepMl: 1,
  fineStepMl: 0.5,
  /** "±5 mL frá fyrri títrun" and "5 mL fram yfir jafngildispunkt". */
  windowMl: 5,
  /** The litvísir, by its id in the game's list. */
  indicator: 'phenolphthalein',
} as const;

/** What the screen invents. None of it is on the worksheet. */
export const READINGS = {
  /** The acid on the shelf, in M. The group does not know it. */
  acidMolar: 0.087,
  /** What the group weighed on the plastbakki, in g. */
  weighedGrams: 1.02,
  /** Where the búretta stood before the first titration, in mL. */
  buretteStartMl: 0.5,
} as const;

/** The decimals each quantity is recorded with on the Mæliblað. */
export const DECIMALS = {
  grams: 2,
  molarMass: 2,
  targetMolar: 2,
  baseMolar: 3,
  ml: 2,
  stepMl: 1,
  acidMolar: 4,
  pH: 2,
  percent: 1,
} as const;

const ML_PER_L = 1000;

/** Ediksýra's sýrufasti, from Appendix D. */
export const KA: number = APPENDIX_D1_ACIDS.acetic.ka[0];
/** Its pKₐ as a table prints it. */
export const tablePKa = (): number => rounded(pKaOf(KA), DECIMALS.pH);

// ------------------------------------------------------------ the NaOH solution

/** NaOH's molar mass, in g/mól, as the class's table gives it. */
export const baseMolarMass = (): number => tableMolarMass(BASE);

/** The NaOH the flask is to hold, in mól and in g. */
export const neededMoles = (): number => (WORKSHEET.targetMolar * WORKSHEET.flaskMl) / ML_PER_L;
export const neededGramsRaw = (): number => neededMoles() * baseMolarMass();
export const neededGrams = (): number => rounded(neededGramsRaw(), DECIMALS.grams);

/** The NaOH the group weighed, in mól, and the solution's exact concentration, in M. */
export const weighedMoles = (): number => READINGS.weighedGrams / baseMolarMass();
export const baseMolarRaw = (): number => weighedMoles() / (WORKSHEET.flaskMl / ML_PER_L);
export const baseMolar = (): number => rounded(baseMolarRaw(), DECIMALS.baseMolar);

// ------------------------------------------------------------------- the glass

/** The pH in the glass after so much NaOH, by the game's own function. */
export const pHAt = (ml: number): number =>
  calculateWeakStrongPH(WORKSHEET.sampleMl, READINGS.acidMolar, KA, ml, baseMolar());

/** What the pH meter shows. */
export const reading = (ml: number): number => rounded(pHAt(ml), DECIMALS.pH);

/** Where the equivalence point truly is, in mL. The group never sees this number. */
export const trueEquivalenceMl = (): number =>
  (WORKSHEET.sampleMl * READINGS.acidMolar * basePerAcid()) / baseMolar();

// ------------------------------------------------------- titration with litvísir

/** The pH at which the litvísir first shows its colour. */
export function turningPH(): number {
  const indicator = indicators.find((each) => each.id === WORKSHEET.indicator);
  if (!indicator) throw new Error(`No litvísir ${WORKSHEET.indicator} in the game's list`);
  return indicator.pHRange[0];
}

/**
 * The NaOH run in when the colour first stays: the first reading of the búretta, counted
 * in the steps it can be read to, at which the glass has reached the litvísir's pH.
 */
export function endpointMl(): number {
  const steps = Math.round((WORKSHEET.buretteMl - READINGS.buretteStartMl) / WORKSHEET.readingMl);
  for (let step = 1; step <= steps; step++) {
    const ml = rounded(step * WORKSHEET.readingMl, DECIMALS.ml);
    if (pHAt(ml) >= turningPH()) return ml;
  }
  throw new Error('The búretta runs out before the litvísir turns');
}

/** The búretta's reading at the end, and the volume used as the two readings give it. */
export const buretteEndMl = (): number =>
  rounded(READINGS.buretteStartMl + endpointMl(), DECIMALS.ml);
export const usedMl = (): number => rounded(buretteEndMl() - READINGS.buretteStartMl, DECIMALS.ml);

/** The acid's concentration from a volume of NaOH, in M: mól of base is mól of acid. */
const acidFrom = (ml: number): number => (baseMolar() * ml) / basePerAcid() / WORKSHEET.sampleMl;

export const acidByIndicatorRaw = (): number => acidFrom(usedMl());
export const acidByIndicator = (): number => rounded(acidByIndicatorRaw(), DECIMALS.acidMolar);

// ----------------------------------------------------- titration with a pH meter

export interface MeterReading {
  ml: number;
  pH: number;
}

/**
 * The volumes the group stops at: the coarse step while the next stop is still more than
 * the window short of the first titration's end, then the fine step, until a stop is the
 * window past it.
 */
export function meterVolumes(): number[] {
  const { coarseStepMl, fineStepMl, windowMl } = WORKSHEET;
  const end = usedMl();
  const volumes = [0];
  let ml = 0;
  while (ml < end + windowMl) {
    const step = ml + coarseStepMl > end - windowMl ? fineStepMl : coarseStepMl;
    ml = rounded(ml + step, DECIMALS.stepMl);
    volumes.push(ml);
  }
  return volumes;
}

/** The table the group fills in: mL NaOH and pH. */
export const meterTable = (): MeterReading[] =>
  meterVolumes().map((ml) => ({ ml, pH: reading(ml) }));

/** The last stop before the fine steps begin, in mL. */
export function lastCoarseMl(): number {
  const volumes = meterVolumes();
  const first = volumes.findIndex(
    (ml, i) => i > 0 && rounded(ml - volumes[i - 1], DECIMALS.stepMl) === WORKSHEET.fineStepMl
  );
  if (first < 1) throw new Error('The table has no fine steps');
  return volumes[first - 1];
}

export interface Jump {
  from: MeterReading;
  to: MeterReading;
}

/** The two readings next to each other between which pH rises fastest per mL. */
export function steepest(): Jump {
  const table = meterTable();
  let best: Jump = { from: table[0], to: table[1] };
  let bestSlope = -Infinity;
  for (let i = 1; i < table.length; i++) {
    const slope = (table[i].pH - table[i - 1].pH) / (table[i].ml - table[i - 1].ml);
    if (slope > bestSlope) {
      bestSlope = slope;
      best = { from: table[i - 1], to: table[i] };
    }
  }
  return best;
}

/** The equivalence point read from the curve: the middle of the steepest stretch, in mL. */
export const equivalenceMlRaw = (): number => (steepest().from.ml + steepest().to.ml) / 2;
export const equivalenceMl = (): number => rounded(equivalenceMlRaw(), DECIMALS.ml);
/** The pH half-way up that stretch, to one decimal. */
export const jumpMiddlePH = (): number => rounded((steepest().from.pH + steepest().to.pH) / 2, 1);

export const acidByMeterRaw = (): number => acidFrom(equivalenceMl());
export const acidByMeter = (): number => rounded(acidByMeterRaw(), DECIMALS.acidMolar);

// ------------------------------------------------------------- the two methods

/**
 * How far apart the two methods are, in percent of the pH meter's value. The worksheet
 * does not say which of the two is divided by, so `deviationOverIndicator` is right too.
 */
const apart = (): number => Math.abs(acidByIndicator() - acidByMeter());
export const deviationRaw = (): number => (apart() / acidByMeter()) * 100;
export const deviationOverIndicator = (): number => (apart() / acidByIndicator()) * 100;
export const deviation = (): number => rounded(deviationRaw(), DECIMALS.percent);

// --------------------------------------------------------------------- the pKₐ

/** Half-way to the equivalence point, in mL, where [CH₃COOH] = [CH₃COO⁻]. */
export const halfMlRaw = (): number => equivalenceMl() / 2;
export const halfMl = (): number => rounded(halfMlRaw(), DECIMALS.stepMl);

/** The pH read off the curve there, which is the pKₐ. */
export const curvePKaRaw = (): number => pHAt(halfMlRaw());
export const curvePKa = (): number => rounded(curvePKaRaw(), DECIMALS.pH);

/** The table's readings on either side of that volume. */
export function aroundHalf(): Jump {
  const table = meterTable();
  const after = table.findIndex((each) => each.ml >= halfMlRaw());
  if (after < 1) throw new Error('The table does not reach half-way');
  return { from: table[after - 1], to: table[after] };
}

/** The sýrufasti that pKₐ gives. */
export const curveKa = (): number => 10 ** -curvePKa();

// ----------------------------------------------------------- the worked answers

/** The decimals a worked answer prints its mól with. */
export const MOLE_DECIMALS = 6;
/** The mól of NaOH in so many mL of the group's solution. */
export const baseMolesIn = (ml: number): number =>
  rounded((baseMolar() * ml) / ML_PER_L, MOLE_DECIMALS);

/** The decimals [H⁺] at the start is printed with: enough for the share to follow from it. */
export const HYDROGEN_DECIMALS = 5;
/** [H⁺] before any NaOH, in M, as the pH meter's reading gives it. */
export const startHydrogen = (): number => rounded(10 ** -reading(0), HYDROGEN_DECIMALS);
/** The share of the acid that has given off its H⁺ then, in percent. */
export const startShare = (): number => (startHydrogen() / acidByIndicator()) * 100;
/** The pH the sample would show if every molecule of the acid had given off its H⁺. */
export const allSplitPH = (): number => rounded(-Math.log10(acidByIndicator()), 1);

/** The volume the curve is drawn to once the jump has been passed by one fine step, in mL. */
export const pastJumpMl = (): number =>
  rounded(steepest().to.ml + WORKSHEET.fineStepMl, DECIMALS.stepMl);
