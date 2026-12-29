import { molarMassOf } from '@shared/utils';

import type { YieldProblem } from '../data/yieldProblems';
import type { CorrectAnswer, Reaction } from '../types';

/**
 * What a first wrong answer is told (`docs/game-ux-standard.md`): the mistake
 * its number makes, where the number is one a known mistake makes, and the
 * method otherwise. No sentence here holds a number, so none can give the
 * answer, and a test holds both that and that each named mistake really makes
 * the number it is said of.
 */

/** A number a known mistake makes, and what to say of it. */
export interface Slip {
  value: number;
  text: string;
}

// ── part 1: which reactant runs out first ────────────────────────────────────

/** Said only to a student who picked the reactant there is less of. */
export const FEWER_IS_NOT_LIMITING =
  'Efnið sem minna er af klárast ekki alltaf fyrst. Stuðlarnir skipta líka máli.';

/** The mistake behind a wrong pick in part 1, where the pick shows one. */
export function pickSlip(
  reaction: Reaction,
  r1Count: number,
  r2Count: number,
  picked: string
): string | undefined {
  const pickedFirst = picked === reaction.reactant1.formula;
  const pickedCount = pickedFirst ? r1Count : r2Count;
  const otherCount = pickedFirst ? r2Count : r1Count;
  return pickedCount < otherCount ? FEWER_IS_NOT_LIMITING : undefined;
}

// ── part 2: counting times and particles ─────────────────────────────────────

export type CountQuestion = 'times' | 'products';

export const TIMES_METHOD =
  'Deildu fjölda einda af hvoru hvarfefni með stuðli þess. Lægri talan segir hve oft hvarfið getur gerst.';
export const PRODUCTS_METHOD = 'Margfaldaðu fjölda skipta með stuðli myndefnisins.';

export const LARGER_QUOTIENT =
  'Þú tókst hærri töluna. Hvarfið stöðvast þegar annað hvarfefnið klárast, svo lægri talan ræður.';
export const RAW_COUNT =
  'Þetta er fjöldi einda, ekki fjöldi skipta. Deildu fjölda einda með stuðli hvarfefnisins.';
export const NOT_MULTIPLIED = 'Þetta er fjöldi skipta. Margfaldaðu hann með stuðli myndefnisins.';
export const REACTANT_COEFFICIENT =
  'Margfaldaðu fjölda skipta með stuðli myndefnisins, ekki hvarfefnisins.';

/** The answer to a part 2 question. */
export function countAnswer(
  type: CountQuestion,
  reaction: Reaction,
  answer: CorrectAnswer
): number {
  return type === 'times'
    ? answer.timesReactionRuns
    : answer.productsFormed[reaction.products[0].formula];
}

/** The numbers the known mistakes make on a part 2 question, the likeliest first. */
export function countSlips(
  type: CountQuestion,
  reaction: Reaction,
  r1Count: number,
  r2Count: number,
  answer: CorrectAnswer
): Slip[] {
  const larger = Math.max(answer.timesFromR1, answer.timesFromR2);
  if (type === 'times') {
    // A count is the number of times already where the coefficient is 1.
    const counts = [
      { count: r1Count, coeff: reaction.reactant1.coeff },
      { count: r2Count, coeff: reaction.reactant2.coeff },
    ].filter((r) => r.coeff !== 1);
    return [
      { value: larger, text: LARGER_QUOTIENT },
      ...counts.map((r) => ({ value: r.count, text: RAW_COUNT })),
    ];
  }
  // The question gives the number of times, so what is left to go wrong is the factor.
  return [
    { value: answer.timesReactionRuns, text: NOT_MULTIPLIED },
    { value: answer.timesReactionRuns * reaction.reactant1.coeff, text: REACTANT_COEFFICIENT },
    { value: answer.timesReactionRuns * reaction.reactant2.coeff, text: REACTANT_COEFFICIENT },
  ];
}

/** What a wrong first answer to a part 2 question is told. */
export function countSlip(
  type: CountQuestion,
  reaction: Reaction,
  r1Count: number,
  r2Count: number,
  answer: CorrectAnswer,
  given: number
): string {
  const right = countAnswer(type, reaction, answer);
  const slip = countSlips(type, reaction, r1Count, r2Count, answer).find(
    (s) => s.value !== right && s.value === given
  );
  return slip?.text ?? (type === 'times' ? TIMES_METHOD : PRODUCTS_METHOD);
}

// ── part 3: grams and per cent ───────────────────────────────────────────────

/** Within two per cent of the mass, which is wider than any rounding a student does. */
export const MASS_TOLERANCE = 0.02;
/** One percentage point. The answers run from 40 to 100, so this cannot accept a bare 0. */
export const PERCENT_TOLERANCE = 1;

export const isRightMass = (given: number, mass: number) =>
  Number.isFinite(given) && Math.abs(given - mass) / mass <= MASS_TOLERANCE;
export const isRightPercent = (given: number, percent: number) =>
  Number.isFinite(given) && Math.abs(given - percent) <= PERCENT_TOLERANCE;

/**
 * What a wrong pick of the limiting reactant says, keyed to the reactant the
 * student picked (decision 56 (a)). It used to say only that a heavier
 * reactant can run out last, which speaks to a student who picked the heavier
 * mass, never to one who picked the lighter, and "pick the smaller number" is
 * the commoner guess. A heavier pick with fewer moles is the student who
 * compared moles and forgot the coefficient, which is `vatn`'s lesson.
 */
export function limitingPickSlip(problem: YieldProblem, picked: string | null): string {
  const { reaction, result, gramsR1, gramsR2 } = problem;
  const pickedFirst = picked === reaction.reactant1.formula;
  const pickedGrams = pickedFirst ? gramsR1 : gramsR2;
  const otherGrams = pickedFirst ? gramsR2 : gramsR1;
  const pickedMoles = pickedFirst ? result.molesR1 : result.molesR2;
  const otherMoles = pickedFirst ? result.molesR2 : result.molesR1;
  if (pickedGrams < otherGrams) {
    return 'Þú valdir hvarfefnið sem minna er af í grömmum, en það klárast ekki alltaf fyrst. Berðu saman mólfjölda deilt með stuðli.';
  }
  if (pickedMoles < otherMoles) {
    return 'Mólfjöldinn einn og sér segir ekki hvað klárast fyrst. Deildu mólfjölda hvors hvarfefnis með stuðli þess í jöfnunni.';
  }
  return 'Berðu saman mólfjölda deilt með stuðli, ekki grömmin. Hvarfefnið sem meira er af í grömmum klárast ekki alltaf fyrst.';
}

export const THEORETICAL_METHOD =
  'Breyttu massa takmarkandi hvarfefnisins í mól, notaðu stuðlana í jöfnunni til að finna mól myndefnis og margfaldaðu með mólmassa þess.';
export const MASS_FROM_EXCESS =
  'Þú reiknaðir út frá hvarfefninu sem verður eftir. Fræðilegar heimtur ráðast af takmarkandi hvarfefninu.';
export const NO_MOLE_RATIO =
  'Hlutfall stuðlanna vantar. Notaðu stuðlana í jöfnunni til að fara úr mólum hvarfefnis í mól myndefnis.';
export const MOLES_NOT_GRAMS =
  'Þetta er fjöldi móla af myndefninu. Margfaldaðu með mólmassa þess til að fá grömm.';
export const SUM_OF_MASSES =
  'Þú lagðir saman massa hvarfefnanna. Hluti af öðru þeirra verður eftir, svo minna myndast.';

/**
 * The masses the known mistakes make of a problem's theoretical yield, the
 * likeliest first. A mistake that comes to the right mass in this problem is
 * left out: where the two coefficients are equal, leaving their ratio out
 * changes nothing, and there is nothing to tell the student.
 */
export function theoreticalSlips(problem: YieldProblem): Slip[] {
  const { reaction, result, productFormula } = problem;
  const product = reaction.products.find((p) => p.formula === productFormula);
  if (!product) throw new Error(`${productFormula} er ekki myndefni í ${reaction.equation}`);
  const productMass = molarMassOf(productFormula);
  const firstLimits = result.limitingFormula === reaction.reactant1.formula;
  const limitingMoles = firstLimits ? result.molesR1 : result.molesR2;
  const limitingExtent = firstLimits ? result.extentR1 : result.extentR2;
  const excessExtent = firstLimits ? result.extentR2 : result.extentR1;
  return [
    { value: excessExtent * product.coeff * productMass, text: MASS_FROM_EXCESS },
    { value: limitingMoles * productMass, text: NO_MOLE_RATIO },
    { value: limitingExtent * product.coeff, text: MOLES_NOT_GRAMS },
    { value: problem.gramsR1 + problem.gramsR2, text: SUM_OF_MASSES },
  ].filter((slip) => !isRightMass(slip.value, result.theoreticalGrams));
}

/** What a wrong first answer to the theoretical yield is told. */
export function theoreticalSlip(problem: YieldProblem, given: number): string {
  const slip = theoreticalSlips(problem).find((s) => isRightMass(given, s.value));
  return slip?.text ?? THEORETICAL_METHOD;
}

export const PERCENT_METHOD = 'Deildu raunheimtum með fræðilegum heimtum og margfaldaðu með 100.';
export const PERCENT_INVERTED =
  'Þú snerir deilingunni við. Deildu raunheimtum með fræðilegum heimtum og margfaldaðu með 100.';
export const PERCENT_AS_FRACTION =
  'Þetta er hlutfallið sem tugabrot. Margfaldaðu með 100 til að fá prósentur.';
export const PERCENT_OVER_100 =
  'Raunheimtur eru alltaf minni en fræðilegar heimtur í þessum dæmum, svo svarið er undir 100 %. Deildu raunheimtum með fræðilegum heimtum og margfaldaðu með 100.';

/** How close a fraction must be to the yield as a fraction to be read as one. */
const FRACTION_TOLERANCE = 0.01;

/** What a wrong first answer to the percent yield is told. */
export function percentSlip(problem: YieldProblem, given: number): string {
  const { actualGrams, theoreticalGrams, percent } = problem.result;
  const inverted = (theoreticalGrams / actualGrams) * 100;
  if (!isRightPercent(inverted, percent) && isRightPercent(given, inverted)) {
    return PERCENT_INVERTED;
  }
  if (Math.abs(given - percent / 100) <= FRACTION_TOLERANCE) return PERCENT_AS_FRACTION;
  if (given > 100 + PERCENT_TOLERANCE) return PERCENT_OVER_100;
  return PERCENT_METHOD;
}
