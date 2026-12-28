import { formatDecimal, molarMassOf } from '@shared/utils';

import type { Reaction } from '../types';

/**
 * Part 3's calculation as it is printed: every line gives its printed result on a calculator,
 * worked from the numbers printed on the lines above (`worked-lines.test.ts`).
 *
 * The screen used to work with unrounded numbers and print them to two or three decimals, so
 * `9,00 g ÷ 2,02 g/mól` was said to be 4,464 mól where a calculator gives 4,455. Here each
 * result is rounded to four significant figures and carried on in that form.
 */

const FIGURES = 4;

/** To four significant figures. Nudged, so that a half in the last place rounds up as by hand. */
export const toFour = (value: number): number => Number((value * (1 + 1e-12)).toPrecision(FIGURES));

/** A number carried to four significant figures, its trailing zeros kept: `0,9920`. */
export function fourText(value: number): string {
  const rounded = toFour(value);
  const magnitude = Math.floor(Math.log10(Math.abs(rounded)));
  return formatDecimal(rounded, Math.max(0, FIGURES - 1 - magnitude));
}

/** The molar mass the table prints and the calculation uses. */
export const printedMolarMass = (formula: string): number => toFour(molarMassOf(formula));

export interface WorkedReactant {
  formula: string;
  grams: number;
  molarMass: number;
  moles: number;
  coeff: number;
  /** Moles over the coefficient: the lower of the two says which reactant runs out. */
  quotient: number;
}

export interface WorkedYield {
  reactants: [WorkedReactant, WorkedReactant];
  limiting: WorkedReactant;
  product: { formula: string; coeff: number; molarMass: number; moles: number };
  theoreticalGrams: number;
  actualGrams: number;
  percent: number;
}

export interface YieldGivens {
  reaction: Reaction;
  gramsR1: number;
  gramsR2: number;
  actualGrams: number;
  productFormula: string;
}

export function workYield(given: YieldGivens): WorkedYield {
  const { reaction, gramsR1, gramsR2, actualGrams, productFormula } = given;
  const work = ({ formula, coeff }: Reaction['reactant1'], grams: number): WorkedReactant => {
    const molarMass = printedMolarMass(formula);
    const moles = toFour(grams / molarMass);
    return { formula, grams, molarMass, moles, coeff, quotient: toFour(moles / coeff) };
  };
  const first = work(reaction.reactant1, gramsR1);
  const second = work(reaction.reactant2, gramsR2);
  const limiting = first.quotient < second.quotient ? first : second;

  const coeff = reaction.products.find((p) => p.formula === productFormula)?.coeff;
  if (!coeff) throw new RangeError(`${reaction.id} has no product ${productFormula}`);
  const molarMass = printedMolarMass(productFormula);
  const moles = toFour(limiting.quotient * coeff);
  const theoreticalGrams = toFour(moles * molarMass);

  return {
    reactants: [first, second],
    limiting,
    product: { formula: productFormula, coeff, molarMass, moles },
    theoreticalGrams,
    actualGrams,
    percent: (actualGrams / theoreticalGrams) * 100,
  };
}
