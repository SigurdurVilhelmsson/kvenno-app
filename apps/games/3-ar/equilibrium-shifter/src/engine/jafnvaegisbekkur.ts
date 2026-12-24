/**
 * Jafnvægistilraunin: the numbers of the class's demonstration "Jafnvægi í efnahvörfum"
 * (Tilraun 2 of EFNA3JL05), where the teacher shifts Fe³⁺(aq) + SCN⁻(aq) ⇌ FeSCN²⁺(aq) in
 * five tilraunaglös.
 *
 * The worksheet opens on three sums: the grams of salt for 100 mL of each solution. Every
 * number here is worked out from the worksheet's quantities and the class's table of atomic
 * masses, and none is stored. The iron salt on the school's shelf is a hydrate (Siggi,
 * 2026-12-23), which the worksheet itself tells the class to read off the jar.
 *
 * What the glasses look like is not worked out: no constant the platform may ship gives
 * the colour of a glass (the solubility of AgSCN has no row in Appendix D, and the book
 * gives no ΔH for the reaction). The screen shows each glass as the class sees it, in four
 * fixed shades. Which way each change goes is asked of the game's own function for this
 * very system, so the lab and Æfingahamur cannot answer differently about one flask.
 */
import { formulaParts } from '@shared/utils';
import { rounded, tableMolarMass } from '@shared/utils/labNumbers';

import { equilibria } from '../data/equilibria';
import type { Equilibrium, Stress } from '../types';
import { calculateShift } from '../utils/le-chatelier';

/** The worksheet's quantities. */
export const WORKSHEET = {
  /** Each solution is made up to this volume, in mL. */
  volumeMl: 100,
  thiocyanateMolar: 0.002,
  ironMolar: 0.2,
  silverMolar: 0.1,
  /** Drops of the iron solution that go into the KSCN solution. */
  ironDrops: 5,
  /** Drops of the silver solution that go into the kept glass and into glass 4. */
  silverDrops: 10,
  /** Glass 5 stands in water at least this hot, in °C. */
  bathCelsius: 50,
  glasses: 5,
} as const;

/** The salts as the worksheet writes them, and the iron salt as its jar does. */
export const SALT = {
  thiocyanate: 'KSCN',
  iron: 'Fe(NO₃)₃',
  ironWeighed: 'Fe(NO₃)₃·9H₂O',
  silver: 'AgNO₃',
  water: 'H₂O',
} as const;

/** The equilibrium, and what the silver ion does to one of its species. */
export const EQUATION = {
  equilibrium: 'Fe³⁺(aq) + SCN⁻(aq) ⇌ FeSCN²⁺(aq)',
  forward: 'Fe³⁺(aq) + SCN⁻(aq) → FeSCN²⁺(aq)',
  precipitate: 'Ag⁺(aq) + SCN⁻(aq) → AgSCN(s)',
  dissolving: 'KSCN(s) → K⁺(aq) + SCN⁻(aq)',
  quotient: '[FeSCN²⁺] / ([Fe³⁺][SCN⁻])',
} as const;

/** How many decimals each printed value has. */
export const DECIMALS = {
  thiocyanateMolar: 3,
  ironMolar: 1,
  silverMolar: 1,
  litres: 3,
  thiocyanateMoles: 4,
  ironMoles: 2,
  silverMoles: 2,
  /** 0,019 g: two significant figures, as the worksheet's sum comes out. */
  thiocyanateGrams: 3,
  ironGrams: 2,
  silverGrams: 2,
} as const;

const ML_PER_L = 1000;

export const litres = (): number => WORKSHEET.volumeMl / ML_PER_L;

/** The molar masses, from the class's table. */
export const molarMass = {
  thiocyanate: (): number => tableMolarMass(SALT.thiocyanate),
  iron: (): number => tableMolarMass(SALT.ironWeighed),
  ironDry: (): number => tableMolarMass(SALT.iron),
  water: (): number => tableMolarMass(SALT.water),
  silver: (): number => tableMolarMass(SALT.silver),
} as const;

/** The mól of salt in 100 mL of each solution. */
export const thiocyanateMoles = (): number =>
  rounded(WORKSHEET.thiocyanateMolar * litres(), DECIMALS.thiocyanateMoles);
export const ironMoles = (): number => rounded(WORKSHEET.ironMolar * litres(), DECIMALS.ironMoles);
export const silverMoles = (): number =>
  rounded(WORKSHEET.silverMolar * litres(), DECIMALS.silverMoles);

/** The grams of salt to weigh for each, before and after rounding for the Mæliblað. */
export const thiocyanateGramsRaw = (): number => thiocyanateMoles() * molarMass.thiocyanate();
export const thiocyanateGrams = (): number =>
  rounded(thiocyanateGramsRaw(), DECIMALS.thiocyanateGrams);
export const ironGramsRaw = (): number => ironMoles() * molarMass.iron();
export const ironGrams = (): number => rounded(ironGramsRaw(), DECIMALS.ironGrams);
export const silverGrams = (): number =>
  rounded(silverMoles() * molarMass.silver(), DECIMALS.silverGrams);

/** The iron salt's mass worked out without its crystal water: a slip the screen names. */
export const ironGramsDry = (): number => ironMoles() * molarMass.ironDry();

/** The waters in one formula unit of the iron salt as it is weighed, read from its formula. */
export const WATERS =
  formulaParts(SALT.ironWeighed).find((part) => part.formula === SALT.water)?.times ?? 0;

// ------------------------------------------------------------- the five glasses

/** How a glass looks: colourless, paler than the reference, the reference, darker. */
export type Shade = 'litlaus' | 'fol' | 'ljos' | 'vidmid' | 'dokk';

/** What is done to a glass. Glass 1 is the reference and nothing is done to it. */
export type Change = 'none' | 'more-thiocyanate' | 'more-iron' | 'silver' | 'heat';

/** Which way the equilibrium goes: toward FeSCN²⁺, away from it, or nowhere. */
export type Shift = 'right' | 'left' | 'none';

export interface Glass {
  number: number;
  change: Change;
  shift: Shift;
  /** How the glass looks once the change has been made. */
  after: Shade;
  /** Whether a white precipitate lies in it afterwards. */
  precipitate: boolean;
}

/** The game's own entry for the equilibrium in the glasses. */
export function system(): Equilibrium {
  const found = equilibria.find((entry) => entry.equation === EQUATION.equilibrium);
  if (!found) throw new Error(`The game has no system ${EQUATION.equilibrium}`);
  return found;
}

/**
 * Each change as the game's stress on that system. The silver salt takes SCN⁻ out of the
 * solution as AgSCN(s), which to the equilibrium is a reactant removed.
 */
export const STRESS: Record<Change, Stress | null> = {
  none: null,
  'more-thiocyanate': { type: 'add-reactant', target: 'SCN⁻' },
  'more-iron': { type: 'add-reactant', target: 'Fe³⁺' },
  silver: { type: 'remove-reactant', target: 'SCN⁻' },
  heat: { type: 'increase-temp', target: null },
};

/** Which way a change shifts the equilibrium, by the game's own function. */
export function shiftOf(change: Change): Shift {
  const stress = STRESS[change];
  return stress ? calculateShift(system(), stress).direction : 'none';
}

/** More FeSCN²⁺ is a darker red and less a paler one; with the silver salt almost none is left. */
const shadeAfter = (change: Change): Shade => {
  if (change === 'silver') return 'fol';
  if (shiftOf(change) === 'right') return 'dokk';
  if (shiftOf(change) === 'left') return 'ljos';
  return 'vidmid';
};

const CHANGES: Change[] = ['none', 'more-thiocyanate', 'more-iron', 'silver', 'heat'];

/** The five glasses, in the worksheet's order. */
export const GLASSES: Glass[] = CHANGES.map((change, i) => ({
  number: i + 1,
  change,
  shift: shiftOf(change),
  after: shadeAfter(change),
  precipitate: change === 'silver',
}));

/**
 * Whether the forward reaction gives off heat, read from the glass as the class reads it:
 * heating shifts the equilibrium in the direction that takes heat in, so a glass that
 * pales when heated has a forward reaction that gives heat off.
 */
export const forwardIsExothermic = (): boolean => shiftOf('heat') === 'left';
