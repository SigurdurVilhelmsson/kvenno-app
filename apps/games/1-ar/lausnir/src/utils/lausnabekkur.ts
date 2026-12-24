/**
 * The numbers behind Lausnatilraunin, the class lab "Blöndun lausna og
 * fellingarhvarf" as a bench.
 *
 * The worksheet comes in two versions. Group A makes up 100 mL of 0,1 M CuCl₂
 * and dilutes it to 250 mL of 0,01 M; group B makes up 100 mL of 0,1 M
 * Fe(NO₃)₃ and dilutes it to 250 mL of 0,008 M. Those figures and the
 * formulas are all that is typed in here. Every mass, volume and ion
 * concentration the bench asks for is worked out from them, so an answer
 * cannot disagree with the question it belongs to.
 *
 * The jars on the school's shelf hold the salts with their crystal water,
 * CuCl₂·2H₂O and Fe(NO₃)₃·9H₂O (Siggi, 2026-12-23). So the salt is weighed as
 * the hydrate, with the hydrate's molar mass, while the solution it makes is
 * the worksheet's: a mól of the hydrate gives a mól of the salt.
 */
import { ATOMIC_MASSES, type ElementSymbol } from '@shared/data/elements';
import { formulaParts, parseFormula } from '@shared/utils';

export type SheetId = 'a' | 'b';

export interface Sheet {
  id: SheetId;
  /** The salt as the worksheet prints it and as it is in the solution. */
  formula: string;
  /** The salt as the jar holds it and the balance weighs it: with its crystal water. */
  weighed: string;
  /** Lausn 1: its volume in mL and its molarity. */
  stockMl: number;
  stockM: number;
  /** Lausn 2: its volume in mL and the molarity the worksheet asks for. */
  dilutedMl: number;
  dilutedM: number;
  /** The element that counts the salt's anions: one Cl per Cl⁻, one N per NO₃⁻. */
  anionElement: 'Cl' | 'N';
}

/** The two worksheets. The formulas are kept in this one place, and every number follows. */
export const SHEETS: Record<SheetId, Sheet> = {
  a: {
    id: 'a',
    formula: 'CuCl₂',
    weighed: 'CuCl₂·2H₂O',
    stockMl: 100,
    stockM: 0.1,
    dilutedMl: 250,
    dilutedM: 0.01,
    anionElement: 'Cl',
  },
  b: {
    id: 'b',
    formula: 'Fe(NO₃)₃',
    weighed: 'Fe(NO₃)₃·9H₂O',
    stockMl: 100,
    stockM: 0.1,
    dilutedMl: 250,
    dilutedM: 0.008,
    anionElement: 'N',
  },
};

export const SHEET_IDS: SheetId[] = ['a', 'b'];

/** Half-way values round up, as on paper; a float holds them a hair under. */
const NUDGE = 1 + 1e-12;
/** A value rounded to a number of decimals, half up. */
export const rounded = (value: number, decimals: number): number =>
  Number((value * NUDGE).toFixed(decimals));

/**
 * The decimals the class's periodic table gives an atomic mass to. The
 * Icelandic book's table prints the five heavier elements of these two salts
 * to two decimals (Cu 63,55, Cl 35,45, Fe 55,85, N 14,01, O 16,00), and a
 * group sums its molar mass from that table.
 */
export const MASS_DECIMALS = 2;
/** An element lighter than 10 g/mól has a third decimal: the book writes hydrogen 1,008. */
export const atomDecimals = (mass: number): number => (mass < 10 ? 3 : MASS_DECIMALS);
/** An atomic mass as the table prints it, in g/mól. */
export const printedMass = (symbol: ElementSymbol): number =>
  rounded(ATOMIC_MASSES[symbol], atomDecimals(ATOMIC_MASSES[symbol]));

export interface AtomCount {
  symbol: string;
  count: number;
  /** The atomic mass as the table prints it, in g/mól. */
  mass: number;
}

/** The atoms of a formula, each with the atomic mass the table prints. */
export function atomsOfFormula(formula: string): AtomCount[] {
  return parseFormula(formula).map(({ symbol, count }) => ({
    symbol,
    count,
    mass: printedMass(symbol),
  }));
}

/**
 * Molar mass in g/mól, summed from the atomic masses as the table prints
 * them. Fe(NO₃)₃ comes to 241,88 this way; the masses to three decimals give
 * 241,86. The bench takes the sum a student can make, so its worked answer
 * adds up, and its tolerance takes both.
 */
export function molarMassOfFormula(formula: string): number {
  const sum = atomsOfFormula(formula).reduce((total, atom) => total + atom.count * atom.mass, 0);
  return rounded(sum, MASS_DECIMALS);
}

/** The atoms of the salt as the worksheet writes it, without its crystal water. */
export const atomsOf = (id: SheetId): AtomCount[] => atomsOfFormula(SHEETS[id].formula);

/** One part of a hydrate's formula: the salt once, the water as often as the number before it says. */
export interface FormulaPart {
  /** As written: "CuCl₂", "H₂O". */
  formula: string;
  times: number;
  atoms: AtomCount[];
}

/** The parts of the salt as it is weighed: the salt, then its crystal water. */
export const partsOf = (id: SheetId): FormulaPart[] =>
  formulaParts(SHEETS[id].weighed).map(({ formula, times, atoms }) => ({
    formula,
    times,
    atoms: atoms.map(({ symbol, count }) => ({ symbol, count, mass: printedMass(symbol) })),
  }));

const partMass = (part: FormulaPart): number =>
  part.atoms.reduce((total, atom) => total + atom.count * atom.mass, 0);

/** The crystal water of the weighed salt: its part of the formula. */
export const waterOf = (id: SheetId): FormulaPart => {
  const [, water] = partsOf(id);
  if (!water) throw new Error(`${SHEETS[id].weighed} holds no crystal water`);
  return water;
};
/** The mass of one water molecule's worth, and of all the crystal water, per mól of salt. */
export const waterOnce = (id: SheetId): number => partMass(waterOf(id));
export const waterMass = (id: SheetId): number => waterOf(id).times * waterOnce(id);

/**
 * Molar mass of the salt as it is weighed, in g/mól, summed part by part from
 * the atomic masses as the table prints them: 170,48 for CuCl₂·2H₂O and 404,02
 * for Fe(NO₃)₃·9H₂O.
 */
export const molarMass = (id: SheetId): number =>
  rounded(
    partsOf(id).reduce((total, part) => total + part.times * partMass(part), 0),
    MASS_DECIMALS
  );
/** Molar mass of the salt without its crystal water: what a group gets that leaves the water out. */
export const dryMolarMass = (id: SheetId): number => molarMassOfFormula(SHEETS[id].formula);

/** Mól of salt in lausn 1: n = M × V, with the volume in litres. */
export function stockMoles(id: SheetId): number {
  const { stockM, stockMl } = SHEETS[id];
  return (stockM * stockMl) / 1000;
}

/** Grams of the salt, with its crystal water, to weigh out for lausn 1. */
export const gramsNeeded = (id: SheetId): number => stockMoles(id) * molarMass(id);
/** The grams a group weighs that works from the molar mass without the water. */
export const dryGrams = (id: SheetId): number => stockMoles(id) * dryMolarMass(id);

/** mL of lausn 1 that lausn 2 is made from: M₁ × V₁ = M₂ × V₂, solved for V₁. */
export function volumeTaken(id: SheetId): number {
  const { stockM, dilutedM, dilutedMl } = SHEETS[id];
  return (dilutedM * dilutedMl) / stockM;
}

/** Mól of salt carried over into lausn 2. */
export const dilutedMoles = (id: SheetId): number => (SHEETS[id].stockM * volumeTaken(id)) / 1000;

/** How many of the anion one formula unit of the salt gives. */
export function anionsPerUnit(id: SheetId): number {
  const { formula, anionElement } = SHEETS[id];
  const found = parseFormula(formula).find((atom) => atom.symbol === anionElement);
  if (!found) throw new Error(`${formula} holds no ${anionElement}`);
  return found.count;
}

/** The molarity of the anion in lausn 2. */
export const anionMolarity = (id: SheetId): number => SHEETS[id].dilutedM * anionsPerUnit(id);

/**
 * The salt's own part of the formula read wrongly, for the hint after a wrong
 * molar mass; the data adds the crystal water to each. `once` counts every
 * element a single time. For a formula with brackets the three others give the
 * number after the bracket to nothing, to the last element inside alone, or to
 * the first alone. Each is weighed by the same sum as the right formula; none
 * is typed in as a number.
 */
export interface Misreadings {
  once: number;
  brackets: number[];
}

export function misreadings(id: SheetId): Misreadings {
  const { formula } = SHEETS[id];
  const once = rounded(
    atomsOfFormula(formula).reduce((total, atom) => total + atom.mass, 0),
    MASS_DECIMALS
  );
  const group = formula.match(/^(.*)\((.+)\)([₀-₉]+)$/);
  if (!group) return { once, brackets: [] };
  const [, before, inside, times] = group;
  const elements = inside.match(/[A-Z][a-z]?[₀-₉]*/g) ?? [];
  const bare = (element: string) => element.replace(/[₀-₉]+$/, '');
  const own = (element: string) => parseFormula(element)[0].count;
  const outer = parseFormula(`H${times}`)[0].count;
  const subscript = (n: number) =>
    n === 1 ? '' : String(n).replace(/\d/g, (digit) => '₀₁₂₃₄₅₆₇₈₉'[Number(digit)]);
  const only = (target: number) =>
    before +
    elements
      .map((element, i) => bare(element) + subscript(own(element) * (i === target ? outer : 1)))
      .join('');
  return {
    once,
    brackets: [
      molarMassOfFormula(before + inside),
      molarMassOfFormula(only(elements.length - 1)),
      molarMassOfFormula(only(0)),
    ],
  };
}
