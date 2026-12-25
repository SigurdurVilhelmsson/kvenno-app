/**
 * The numbers behind Magnesíumtilraunin, the class lab "Tilraun 1 - Upprifjun með
 * athugunum" as a lab screen (EFNA3JL05).
 *
 * The worksheet: about 2 cm of magnesium ribbon burnt in a gas flame and the ash put on a
 * watch glass with water; then 5,0 mL of 2,0 M saltsýra in a test tube, a measured piece
 * of about 2 cm of the ribbon in it (each cm weighs 0,016 g), the gas collected and
 * tested with a match; and 500 mL of 2,0 M acid to be made from 12,0 M.
 *
 * What is typed in here is the worksheet's quantities, the one reading the screen invents
 * (the length of the piece) and the reactions. Everything else is worked out, each step
 * from the steps before it as the Mæliblað prints them, so a worked answer can be followed
 * on a calculator from the record alone. The ratio of acid to metal is read from the
 * equation's coefficients, and a test holds every equation balanced and in lowest whole
 * numbers.
 */
import { molarMassOf, parseFormula } from '@shared/utils';
import { rounded } from '@shared/utils/labNumbers';

export { atomsOf, rounded, type AtomCount } from '@shared/utils/labNumbers';

/** The metal, its oxide, the acid and the salt. Every mass follows from the formulas. */
export const METAL = 'Mg';
export const OXIDE = 'MgO';
export const ACID = 'HCl';
export const SALT = 'MgCl₂';

// ------------------------------------------------------------- the equations

export type Phase = 's' | 'l' | 'g' | 'aq';

export interface Term {
  formula: string;
  coefficient: number;
  phase: Phase;
  /** An ion's charge; left out for a neutral substance. */
  charge?: number;
}

export interface Reaction {
  left: Term[];
  right: Term[];
}

const term = (coefficient: number, formula: string, phase: Phase, charge?: number): Term => ({
  formula,
  coefficient,
  phase,
  ...(charge === undefined ? {} : { charge }),
});

/** Magnesium burning in air. */
export const BURNING: Reaction = {
  left: [term(2, METAL, 's'), term(1, 'O₂', 'g')],
  right: [term(2, OXIDE, 's')],
};
/** Magnesium in saltsýra. */
export const IN_ACID: Reaction = {
  left: [term(1, METAL, 's'), term(2, ACID, 'aq')],
  right: [term(1, SALT, 'aq'), term(1, 'H₂', 'g')],
};
/** The same reaction without its meðjón, Cl⁻. */
export const IN_ACID_NET: Reaction = {
  left: [term(1, METAL, 's'), term(2, 'H', 'aq', 1)],
  right: [term(1, METAL, 'aq', 2), term(1, 'H₂', 'g')],
};
/** The collected hydrogen burning at the match. */
export const HYDROGEN_BURNING: Reaction = {
  left: [term(2, 'H₂', 'g'), term(1, 'O₂', 'g')],
  right: [term(2, 'H₂O', 'g')],
};

export const REACTIONS = { BURNING, IN_ACID, IN_ACID_NET, HYDROGEN_BURNING } as const;

const SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** A charge as it is written after a formula: ⁺, ²⁺, ⁻, ²⁻. */
export function chargeText(charge: number | undefined): string {
  if (!charge) return '';
  const size = Math.abs(charge);
  const digits = size === 1 ? '' : [...String(size)].map((n) => SUPERSCRIPT_DIGITS[+n]).join('');
  return `${digits}${charge > 0 ? '⁺' : '⁻'}`;
}

const termText = ({ coefficient, formula, phase, charge }: Term): string =>
  `${coefficient === 1 ? '' : coefficient}${formula}${chargeText(charge)}(${phase})`;

/** An equation as it is written, with a coefficient of one left out. */
export const written = ({ left, right }: Reaction): string =>
  `${left.map(termText).join(' + ')} → ${right.map(termText).join(' + ')}`;

/** The same equation with other coefficients, left side first. */
export function withCoefficients(reaction: Reaction, coefficients: number[]): Reaction {
  const count = reaction.left.length + reaction.right.length;
  if (coefficients.length !== count) {
    throw new Error(`${written(reaction)} takes ${count} coefficients`);
  }
  const put = (terms: Term[], from: number): Term[] =>
    terms.map((each, i) => ({ ...each, coefficient: coefficients[from + i] }));
  return { left: put(reaction.left, 0), right: put(reaction.right, reaction.left.length) };
}

export interface ElementTally {
  symbol: string;
  left: number;
  right: number;
}

function atomsOn(side: Term[]): Map<string, number> {
  const atoms = new Map<string, number>();
  for (const each of side) {
    for (const { symbol, count } of parseFormula(each.formula)) {
      atoms.set(symbol, (atoms.get(symbol) ?? 0) + count * each.coefficient);
    }
  }
  return atoms;
}

/** Each element's atoms on either side, in the order the equation names them. */
export function tally(reaction: Reaction): ElementTally[] {
  const left = atomsOn(reaction.left);
  const right = atomsOn(reaction.right);
  const symbols = [...new Set([...left.keys(), ...right.keys()])];
  return symbols.map((symbol) => ({
    symbol,
    left: left.get(symbol) ?? 0,
    right: right.get(symbol) ?? 0,
  }));
}

const chargeOn = (side: Term[]): number =>
  side.reduce((sum, each) => sum + (each.charge ?? 0) * each.coefficient, 0);

/** Whether atoms and charge are the same on both sides. */
export const isBalanced = (reaction: Reaction): boolean =>
  tally(reaction).every(({ left, right }) => left === right) &&
  chargeOn(reaction.left) === chargeOn(reaction.right);

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** Whether the coefficients are the lowest whole numbers. */
export const isReduced = (reaction: Reaction): boolean =>
  [...reaction.left, ...reaction.right].map((each) => each.coefficient).reduce(gcd) === 1;

/** A substance's coefficient in an equation. */
export function coefficientOf(reaction: Reaction, formula: string): number {
  const found = [...reaction.left, ...reaction.right].find((each) => each.formula === formula);
  if (!found) throw new Error(`${formula} is not in ${written(reaction)}`);
  return found.coefficient;
}

// -------------------------------------------------------------- the worksheet

/** What the worksheet states. */
export const WORKSHEET = {
  /** The ribbon burnt in the flame, in cm ("u.þ.b. 2 cm"). */
  burntCm: 2,
  /** The saltsýra's concentration, in M, and the volume measured into the test tube, in mL. */
  acidMolar: 2.0,
  acidMl: 5.0,
  /** What each cm of the ribbon weighs, in g. */
  gramsPerCm: 0.016,
  /** Undiluted saltsýra, in M, and the 2,0 M acid to be made from it, in mL. */
  stockMolar: 12.0,
  dilutedMl: 500,
} as const;

/** What the group reads off its ruler. It is not on the worksheet. */
export const READINGS = {
  /** The piece cut for the acid ("ca 2 cm, mælið lengd hans"), in cm. */
  stripCm: 2.1,
} as const;

/** The decimals each quantity is recorded with on the Mæliblað. */
export const DECIMALS = {
  ml: 1,
  molar: 1,
  gramsPerCm: 3,
  molarMass: 2,
  acidMoles: 3,
  mostMoles: 4,
  mostGrams: 3,
  cm: 1,
  stripGrams: 4,
  stripMoles: 5,
  ionMolar: 2,
  stockMl: 0,
} as const;

const ML_PER_L = 1000;

// ----------------------------------------------------- how much the acid takes

/** Magnesium's molar mass, in g/mól, as the class's table prints it. */
export const metalMolarMass = (): number => rounded(molarMassOf(METAL), DECIMALS.molarMass);

/** The acid in the test tube, in L and in mól. */
export const acidLitres = (): number => WORKSHEET.acidMl / ML_PER_L;
export const acidMoles = (): number =>
  rounded(WORKSHEET.acidMolar * acidLitres(), DECIMALS.acidMoles);

/** The mól of HCl each mól of Mg takes, from the equation. */
export const acidPerMetal = (): number =>
  coefficientOf(IN_ACID, ACID) / coefficientOf(IN_ACID, METAL);

/** The most magnesium the acid can dissolve, in mól and in g. */
export const mostMolesRaw = (): number => acidMoles() / acidPerMetal();
export const mostMoles = (): number => rounded(mostMolesRaw(), DECIMALS.mostMoles);
export const mostGramsRaw = (): number => mostMoles() * metalMolarMass();
export const mostGrams = (): number => rounded(mostGramsRaw(), DECIMALS.mostGrams);

/** The longest piece of ribbon that much magnesium is, in cm. */
export const longestCmRaw = (): number => mostGrams() / WORKSHEET.gramsPerCm;
export const longestCm = (): number => rounded(longestCmRaw(), DECIMALS.cm);

// ------------------------------------------------------------ the group's piece

/** The piece the group put in the acid, in g and in mól. */
export const stripGramsRaw = (): number => READINGS.stripCm * WORKSHEET.gramsPerCm;
export const stripGrams = (): number => rounded(stripGramsRaw(), DECIMALS.stripGrams);
export const stripMolesRaw = (): number => stripGrams() / metalMolarMass();
export const stripMoles = (): number => rounded(stripMolesRaw(), DECIMALS.stripMoles);

/** Whether the acid can dissolve all of the piece. */
export const stripDissolves = (): boolean => stripMoles() <= mostMoles();

/** The Mg²⁺ ions each Mg atom becomes, from the equation without its meðjón. */
export function ionsPerMetal(): number {
  const metal = IN_ACID_NET.left.find((each) => each.formula === METAL && !each.charge);
  const ion = IN_ACID_NET.right.find((each) => each.formula === METAL && each.charge);
  if (!metal || !ion) throw new Error(`${written(IN_ACID_NET)} has no ${METAL} ion`);
  return ion.coefficient / metal.coefficient;
}
/**
 * [Mg²⁺] in the test tube, in M. The volume is taken as the acid's: the piece adds next to
 * nothing to it.
 */
export const ionMolarRaw = (): number => (stripMoles() * ionsPerMetal()) / acidLitres();
export const ionMolar = (): number => rounded(ionMolarRaw(), DECIMALS.ionMolar);

/** The HCl the piece used up, in mól. */
export const acidUsed = (): number => rounded(stripMoles() * acidPerMetal(), DECIMALS.stripMoles);

// --------------------------------------------------------------- the dilution

/** The undiluted acid that holds the HCl of the diluted acid, in mL: M₁V₁ = M₂V₂. */
export const stockMlRaw = (): number =>
  (WORKSHEET.acidMolar * WORKSHEET.dilutedMl) / WORKSHEET.stockMolar;
export const stockMl = (): number => rounded(stockMlRaw(), DECIMALS.stockMl);
