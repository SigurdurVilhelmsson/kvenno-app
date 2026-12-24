/**
 * The numbers behind Blöðrutilraunin, the class lab "Tilraun 3: Hlutleysing sýru með
 * gasmyndun" as a bench (EFNA3JL05).
 *
 * The worksheet: 100 mL of borðedik (4 % ediksýra) in a 500 mL bottle, about 0,05 mól of
 * matarsódi in a balloon over its neck, the balloon measured round once the bubbles stop,
 * the day's air pressure from Veðurstofan, and PV = nRT for the CO₂.
 *
 * What is typed in here is the worksheet's quantities and the readings the bench invents:
 * the balloon's circumference, the day's pressure, the room's temperature (the worksheet has
 * no line for it) and how finely each tool reads. Everything else is worked out, each step
 * from the steps before it as the Mæliblað prints them, so a worked answer can be followed
 * on a calculator from the record alone.
 *
 * Only the balloon's volume counts as CO₂ (Siggi, 2026-12-23). The air above the vinegar
 * was in the bottle before the reaction and is there after it, so at the same pressure and
 * temperature the balloon grows by the volume of the gas that was added.
 */
import { ATOMIC_MASSES, type ElementSymbol } from '@shared/data/elements';
import { molarMassOf, parseFormula } from '@shared/utils';

import { R } from '../types';
import { KPA_PER_ATM, kelvin } from './blondur';

/** Matarsódi and the acid of borðedik. The formulas are kept here, and every mass follows. */
export const SODA = 'NaHCO₃';
export const ACID = 'CH₃COOH';

/** What the worksheet states. */
export const WORKSHEET = {
  /** Borðedik poured into the bottle, in mL. */
  vinegarMl: 100,
  /** Borðedik is 4 % ediksýra: taken as 4 g in each 100 mL. */
  acidGramsPer100Ml: 4,
  bottleMl: 500,
  /** The gas above the vinegar before the reaction, in mL, as the worksheet gives it. */
  airMl: 450,
  /** Matarsódi to weigh, in mól. */
  sodaMol: 0.05,
} as const;

/** What the bench reads off its tools. None of it is on the worksheet. */
export const READINGS = {
  /** Round the balloon where it is widest, in cm. */
  circumferenceCm: 39.0,
  /** The day's air pressure on Veðurstofan's site, in hPa. */
  pressureHpa: 1003,
  /** The thermometer on the classroom wall, in °C. */
  celsius: 21,
} as const;

/** How finely each tool reads, for the question on where the uncertainty is largest. */
export const STEP = {
  balanceG: 0.01,
  tapeCm: 0.5,
  pressureHpa: 1,
} as const;

/** hPa per atm, from the book's 101,325 kPa. */
export const HPA_PER_ATM = KPA_PER_ATM * 10;

/** Half-way values round up, as on paper; a float holds them a hair under. */
const NUDGE = 1 + 1e-12;
/** A value rounded to a number of decimals, half up. */
export const rounded = (value: number, decimals: number): number =>
  Number((value * NUDGE).toFixed(decimals));

/** The decimals each quantity is recorded with on the Mæliblað. */
export const DECIMALS = {
  molarMass: 2,
  grams: 2,
  moles: 4,
  acidMoles: 3,
  atm: 3,
  litres: 2,
  radius: 2,
  percent: 1,
} as const;

// ------------------------------------------------------------- the molar mass

/** An atomic mass as the class's table prints it: two decimals, three under 10 g/mól. */
export const atomDecimals = (mass: number): number => (mass < 10 ? 3 : 2);

export interface AtomCount {
  symbol: ElementSymbol;
  count: number;
  /** The atomic mass as the table prints it. */
  mass: number;
}

/** The atoms of a formula, each with its count and its mass from the table. */
export function atomsOf(formula: string): AtomCount[] {
  return parseFormula(formula).map(({ symbol, count }) => {
    const mass = ATOMIC_MASSES[symbol];
    return { symbol, count, mass: rounded(mass, atomDecimals(mass)) };
  });
}

/** Matarsódi's molar mass, in g/mól, as recorded. */
export const sodaMolarMass = (): number => rounded(molarMassOf(SODA), DECIMALS.molarMass);

/** The grams of matarsódi the worksheet's mól come to, before rounding to the balance. */
export const sodaGramsRaw = (): number => WORKSHEET.sodaMol * molarMassOf(SODA);

/** The grams the balance shows. */
export const sodaGrams = (): number => rounded(sodaGramsRaw(), DECIMALS.grams);

/** The mól of matarsódi weighed out. */
export const sodaMoles = (): number => rounded(sodaGrams() / sodaMolarMass(), DECIMALS.moles);

/** The grams and the mól of ediksýra in the vinegar poured. */
export const acidGrams = (): number => (WORKSHEET.acidGramsPer100Ml * WORKSHEET.vinegarMl) / 100;
export const acidMoles = (): number => rounded(acidGrams() / molarMassOf(ACID), DECIMALS.acidMoles);

/**
 * The reaction is one to one, CH₃COOH + HCO₃⁻ → CH₃COO⁻ + H₂O + CO₂, so the reactant with
 * fewer mól runs out first and its mól are the most CO₂ that can form.
 */
export const limiting = (): 'soda' | 'acid' => (sodaMoles() <= acidMoles() ? 'soda' : 'acid');
export const mostMoles = (): number => Math.min(sodaMoles(), acidMoles());

// ------------------------------------------------------------------- the gas

/** The day's pressure in atm, before rounding and as recorded. */
export const pressureAtmRaw = (): number => READINGS.pressureHpa / HPA_PER_ATM;
export const pressureAtm = (): number => rounded(pressureAtmRaw(), DECIMALS.atm);

/** The room's temperature in K, by the game's own K = °C + 273. */
export const roomKelvin = (): number => kelvin(READINGS.celsius);

/** V = nRT/P, in L. */
export const litresOf = (moles: number, temp: number, pressure: number): number =>
  (moles * R * temp) / pressure;
/** n = PV/(RT), in mól. */
export const molesOf = (pressure: number, litres: number, temp: number): number =>
  (pressure * litres) / (R * temp);

/** The volume the most CO₂ possible would take in the room, in L. */
export const mostLitresRaw = (): number => litresOf(mostMoles(), roomKelvin(), pressureAtm());
export const mostLitres = (): number => rounded(mostLitresRaw(), DECIMALS.litres);

/** A circle's radius from its circumference. */
export const radiusOf = (circumference: number): number => circumference / (2 * Math.PI);
/** A sphere's volume in L from its radius in cm: 4πr³/3, and 1000 cm³ to the litre. */
export const sphereLitres = (radiusCm: number): number => (4 * Math.PI * radiusCm ** 3) / 3000;

/** The balloon's radius in cm and its volume in L, taking it for a sphere. */
export const radiusCmRaw = (): number => radiusOf(READINGS.circumferenceCm);
export const radiusCm = (): number => rounded(radiusCmRaw(), DECIMALS.radius);
export const balloonLitresRaw = (): number => sphereLitres(radiusCm());
export const balloonLitres = (): number => rounded(balloonLitresRaw(), DECIMALS.litres);
/** The same volume in cm³, for the worked answer. */
export const balloonCm3 = (): number => rounded(balloonLitresRaw() * 1000, 0);

/** The CO₂ in the balloon, in mól: the gas the reaction added. */
export const co2MolesRaw = (): number => molesOf(pressureAtm(), balloonLitres(), roomKelvin());
export const co2Moles = (): number => rounded(co2MolesRaw(), DECIMALS.moles);

/** Prósentuheimtur: the CO₂ measured as a share of the most that could form. */
export const yieldPercentRaw = (): number => (100 * co2Moles()) / mostMoles();
export const yieldPercent = (): number => rounded(yieldPercentRaw(), DECIMALS.percent);

/** How much bigger the predicted sphere's radius is than the balloon's: the cube root of the volumes. */
export const predictedRadiusRatio = (): number => Math.cbrt(mostLitres() / balloonLitres());

// ----------------------------------------------------------- the uncertainty

/** Each tool's step as a share of its reading, in percent. */
export const relativeStep = {
  balance: (): number => (100 * STEP.balanceG) / sodaGrams(),
  tape: (): number => (100 * STEP.tapeCm) / READINGS.circumferenceCm,
  pressure: (): number => (100 * STEP.pressureHpa) / READINGS.pressureHpa,
};
/** The radius is cubed in the volume, so the tape's share counts three times. */
export const volumeStep = (): number => 3 * relativeStep.tape();
