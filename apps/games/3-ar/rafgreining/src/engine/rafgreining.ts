import { ATOMIC_MASSES } from '@shared/data/elements';
import { FARADAY } from '@shared/engine/cell';

/**
 * Electrolysis in numbers: `Q = I · t = n · F` (the book, ch. 17, m68827). Every mass, time and
 * current in the game comes from here, with the molar masses to the two decimals printed beside
 * the tasks, so a key is always the number a student gets from what is on screen.
 */

/** The metals the game deposits, with the electrons one ion takes. */
const ELECTRONS = { Ag: 1, Cu: 2, Ni: 2, Cr: 3, Al: 3, Au: 3 } as const;
export type Metal = keyof typeof ELECTRONS;

export const electronsPerIon = (metal: Metal): number => ELECTRONS[metal];

/** g/mól with two decimals, as the student is given it. */
export const molarMass = (metal: Metal): number => Math.round(ATOMIC_MASSES[metal] * 100) / 100;

/** Q in coulombs. */
export const charge = (amps: number, seconds: number): number => amps * seconds;

export const molesOfElectrons = (coulombs: number): number => coulombs / FARADAY;

/** What a charge deposits, in moles and in grams. */
export const molesDeposited = (metal: Metal, coulombs: number): number =>
  molesOfElectrons(coulombs) / electronsPerIon(metal);
export const gramsDeposited = (metal: Metal, coulombs: number): number =>
  molesDeposited(metal, coulombs) * molarMass(metal);

/** The charge it takes to deposit so many grams. */
export const chargeFor = (metal: Metal, grams: number): number =>
  (grams / molarMass(metal)) * electronsPerIon(metal) * FARADAY;

/** Litres in a mole of gas at 0 °C and 1 atm, as `1-ar/molmassi` teaches it. */
export const MOLAR_VOLUME = 22.4;

/** Joules in a kilowatt-hour. */
export const KWH = 3.6e6;
/** Energy in kWh for a charge at a voltage: a coulomb through a volt is a joule. */
export const energyKwh = (coulombs: number, volt: number): number => (coulombs * volt) / KWH;

/** Whether a typed number is this one, give or take ordinary rounding on the way. */
export const near = (typed: number, value: number, percent = 2): boolean =>
  Math.abs(typed - value) <= (Math.abs(value) * percent) / 100;
