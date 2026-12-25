import {
  amountsAtExtent,
  reactionQuotient,
  solveExtent,
  type Amounts,
} from '@shared/engine/equilibrium';

import { reactionBy } from '../data/reactions';

/**
 * The flasks of Kanna: what is put in each, what it holds at equilibrium, and what a way of
 * putting the concentrations together comes to there.
 *
 * Only the starting mixtures are written down. Every equilibrium concentration is solved from
 * the constant the book gives (`data/reactions.ts`), so no flask can disagree with it, and
 * `kanna.test.ts` holds that one offered combination, and only one, is the same in all flasks.
 */

export interface Flask {
  id: number;
  start: Amounts;
  end: Amounts;
}

const flasksOf = (reactionId: string, starts: Amounts[]): Flask[] => {
  const reaction = reactionBy(reactionId);
  if (!reaction.constant) throw new Error(`Kanna needs a constant for ${reactionId}`);
  const k = reaction.constant.value;
  return starts.map((start, index) => ({
    id: index + 1,
    start,
    end: amountsAtExtent(reaction, start, solveExtent(reaction, start, k)),
  }));
};

// ---------------------------------------------------------------- 2NO₂ ⇌ N₂O₄

export const NITROGEN = reactionBy('no2-n2o4');
export const K_NITROGEN = NITROGEN.constant!.value;

/**
 * The two flasks of the first prediction. The same atoms of N and O are in both, once as NO₂
 * alone and once as N₂O₄ alone, so both end alike. The first is the book's own worked example.
 */
export const OPENING: Flask[] = flasksOf('no2-n2o4', [
  { 'NO₂': 0.1, 'N₂O₄': 0 },
  { 'NO₂': 0, 'N₂O₄': 0.05 },
]);

/**
 * The five flasks of the search. They hold different amounts, so no two end alike, and the
 * numbers are chosen so that the four decimals on screen give the constant back when a student
 * works it out on paper.
 */
export const FLASKS: Flask[] = flasksOf('no2-n2o4', [
  { 'NO₂': 0.1, 'N₂O₄': 0 },
  { 'NO₂': 0, 'N₂O₄': 0.1 },
  { 'NO₂': 0.1, 'N₂O₄': 0.1 },
  { 'NO₂': 0.3, 'N₂O₄': 0.1 },
  { 'NO₂': 0.03, 'N₂O₄': 0.02 },
]);

export type CombinationId = 'hlutfall' | 'margfeldi' | 'tvofalt' | 'veldi' | 'myndefni';

export interface Combination<Id extends string = CombinationId> {
  id: Id;
  label: string;
  of: (amounts: Amounts) => number;
}

/**
 * What the student can try. The doubled one is the slip the search is for: the 2 of the equation
 * read as a multiplier. The upside-down fraction is left out, since it is constant too.
 */
export const COMBINATIONS: Combination[] = [
  { id: 'hlutfall', label: '[N₂O₄] / [NO₂]', of: (a) => a['N₂O₄'] / a['NO₂'] },
  { id: 'margfeldi', label: '[N₂O₄]·[NO₂]', of: (a) => a['N₂O₄'] * a['NO₂'] },
  { id: 'tvofalt', label: '[N₂O₄] / (2·[NO₂])', of: (a) => a['N₂O₄'] / (2 * a['NO₂']) },
  { id: 'veldi', label: '[N₂O₄] / [NO₂]²', of: (a) => reactionQuotient(NITROGEN, a) },
  { id: 'myndefni', label: '[N₂O₄]² / [NO₂]', of: (a) => a['N₂O₄'] ** 2 / a['NO₂'] },
];

export const combinationBy = (id: CombinationId): Combination => {
  const found = COMBINATIONS.find((combination) => combination.id === id);
  if (!found) throw new Error(`no combination ${id}`);
  return found;
};

/** What a combination comes to in each of the five flasks, in their order. */
export const valuesOf = (id: CombinationId): number[] =>
  FLASKS.map((flask) => combinationBy(id).of(flask.end));

/** How many times larger the largest of the values is than the smallest. */
export const spreadOf = (values: number[]): number => Math.max(...values) / Math.min(...values);

/** Whether the values are one number, up to the last bit of the solver. */
export const isConstant = (values: number[]): boolean => spreadOf(values) < 1 + 1e-6;

// ---------------------------------------------------------------- H₂ + I₂ ⇌ 2HI

export const IODIDE = reactionBy('vetnisjodid');
export const K_IODIDE = IODIDE.constant!.value;

export const IODIDE_FLASKS: Flask[] = flasksOf('vetnisjodid', [
  { 'H₂': 0.1, 'I₂': 0.1, HI: 0 },
  { 'H₂': 0.05, 'I₂': 0.1, HI: 0.1 },
  { 'H₂': 0.02, 'I₂': 0.05, HI: 0.2 },
]);

export type IodideId = 'einfalt' | 'tvofalt' | 'summa' | 'veldi';

/** The four fractions of the last prediction, one of them the constant. */
export const IODIDE_COMBINATIONS: Combination<IodideId>[] = [
  { id: 'einfalt', label: '[HI] / ([H₂]·[I₂])', of: (a) => a.HI / (a['H₂'] * a['I₂']) },
  { id: 'veldi', label: '[HI]² / ([H₂]·[I₂])', of: (a) => reactionQuotient(IODIDE, a) },
  { id: 'tvofalt', label: '2·[HI] / ([H₂]·[I₂])', of: (a) => (2 * a.HI) / (a['H₂'] * a['I₂']) },
  { id: 'summa', label: '[HI]² / ([H₂] + [I₂])', of: (a) => a.HI ** 2 / (a['H₂'] + a['I₂']) },
];
