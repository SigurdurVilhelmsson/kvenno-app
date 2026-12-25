import { reactionEntropy, type EnthalpyTerm } from '@shared/data/thermo';

/**
 * The sign of ΔS read off an equation, as the book reads it (ch. 16.2): count the moles of
 * gas first, and where there is no gas look at what becomes of the solid. The book says too
 * where the reading stops: with equal moles of gas before and after, the sign is hard to
 * predict, and a table has to settle it.
 *
 * Everything an item asks about is worked out here from its equation. An item stores neither
 * what changes nor the sign, so neither can disagree with the equation on the screen.
 */

/** What an equation shows to change. */
export type Change = 'gasUp' | 'gasDown' | 'gasEven' | 'solidGoes' | 'solidForms';

/** What the change says of ΔS. `unclear` is the book's `erfitt er að spá`. */
export type Sign = 'plus' | 'minus' | 'unclear';

export interface Equation {
  reactants: readonly EnthalpyTerm[];
  products: readonly EnthalpyTerm[];
}

const SIGN: Record<Change, Sign> = {
  gasUp: 'plus',
  gasDown: 'minus',
  gasEven: 'unclear',
  solidGoes: 'plus',
  solidForms: 'minus',
};

export const signOf = (change: Change): Sign => SIGN[change];

const moles = (side: readonly EnthalpyTerm[]): number =>
  side.reduce((sum, { coefficient }) => sum + coefficient, 0);

const gas = (side: readonly EnthalpyTerm[]) => side.filter(({ phase }) => phase === 'g');
const hasSolid = (side: readonly EnthalpyTerm[]) => side.some(({ phase }) => phase === 's');

/** Moles of gas before and after the arrow. */
export const gasMoles = ({ reactants, products }: Equation): [number, number] => [
  moles(gas(reactants)),
  moles(gas(products)),
];

/** Moles of everything before and after: what a student counts who does not look at the states. */
export const allMoles = ({ reactants, products }: Equation): [number, number] => [
  moles(reactants),
  moles(products),
];

export const compare = ([before, after]: [number, number]): 'gasUp' | 'gasDown' | 'gasEven' =>
  after > before ? 'gasUp' : after < before ? 'gasDown' : 'gasEven';

export const hasGas = (equation: Equation): boolean => gasMoles(equation).some((n) => n > 0);

export const solidInIt = ({ reactants, products }: Equation): boolean =>
  hasSolid(reactants) || hasSolid(products);

/** What changes, read from the states of matter alone. Throws where the book's rules are silent. */
export function changeOf(equation: Equation): Change {
  if (hasGas(equation)) return compare(gasMoles(equation));
  const before = hasSolid(equation.reactants);
  const after = hasSolid(equation.products);
  if (before === after) {
    throw new RangeError('No gas and no solid that melts, dissolves or forms: nothing to read.');
  }
  return before ? 'solidGoes' : 'solidForms';
}

/** ΔS° from the book's table, in J/(mol·K) for the reaction as written. */
export const tableEntropy = ({ reactants, products }: Equation): number =>
  reactionEntropy([...reactants], [...products]);

/** What went wrong with the change a student picked, as far as the equation can say. */
export type ChangeSlip =
  /** A count of gas, where nothing in the equation is a gas. */
  | 'noGas'
  /** The solid, where there is no solid and there is gas. */
  | 'noSolid'
  /** The solid, where there is gas to count first. */
  | 'solidFirst'
  /** The right rule read from right to left. */
  | 'backwards'
  /** Every mole counted, whatever its state. */
  | 'countedAll'
  /** Another miscount of the gas. */
  | 'miscount';

/** Null when the change is right. Never says which change is. */
export function changeSlip(equation: Equation, picked: Change): ChangeSlip | null {
  const right = changeOf(equation);
  if (picked === right) return null;
  const pickedSolid = picked === 'solidGoes' || picked === 'solidForms';
  if (!hasGas(equation)) return pickedSolid ? 'backwards' : 'noGas';
  if (pickedSolid) return solidInIt(equation) ? 'solidFirst' : 'noSolid';
  return compare(allMoles(equation)) === picked ? 'countedAll' : 'miscount';
}
