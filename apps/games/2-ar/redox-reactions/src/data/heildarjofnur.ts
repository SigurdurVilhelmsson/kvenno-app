/**
 * The reactions of the two practices on whole equations, in súr and in basísk lausn. A reaction is
 * its two skeletons and a sentence on where it is met; every number comes from
 * `engine/heildarjafna.ts`. None is one of the exercises the course works from its book.
 */
import { solve, type Skeleton, type Solved } from '../engine/heildarjafna';

export type Medium = 'syra' | 'basi';

export interface Reaction {
  id: string;
  /** Where it is met, in one sentence. Braces keep a formula on one line. */
  about: string;
  oxidation: Skeleton;
  reduction: Skeleton;
  solved: Solved;
}

const reaction = (
  id: string,
  about: string,
  oxidation: [string, string],
  reduction: [string, string]
): Reaction => {
  const ox = { from: oxidation[0], to: oxidation[1] };
  const red = { from: reduction[0], to: reduction[1] };
  return { id, about, oxidation: ox, reduction: red, solved: solve(ox, red) };
};

/** The order: nothing to multiply on one side, then a number inside a half, then both at once. */
export const ACID_REACTIONS: readonly Reaction[] = [
  reaction(
    'kopar',
    'Kopar leysist upp í sterkri saltpéturssýru. Lausnin verður blá og brúnt gas, {NO₂}, stígur upp.',
    ['Cu', 'Cu²⁺'],
    ['NO₃⁻', 'NO₂']
  ),
  reaction(
    'klorgas',
    'Klórgas myndast þegar mangan(IV)oxíð og saltsýra hvarfast saman.',
    ['Cl⁻', 'Cl₂'],
    ['MnO₂', 'Mn²⁺']
  ),
  reaction(
    'permanganat',
    'Fjólublár litur permanganats hverfur þegar brennisteinsdíoxíð er leitt í lausnina.',
    ['SO₂', 'SO₄²⁻'],
    ['MnO₄⁻', 'Mn²⁺']
  ),
];

/** The order: OH⁻ ends on the right, then none is needed, then it ends on the left. */
export const BASE_REACTIONS: readonly Reaction[] = [
  reaction(
    'sulfit',
    'Súlfít í basískri permanganatlausn: fjólublái liturinn hverfur og brúnt botnfall, {MnO₂}, myndast.',
    ['SO₃²⁻', 'SO₄²⁻'],
    ['MnO₄⁻', 'MnO₂']
  ),
  reaction(
    'hnapparafhlada',
    'Hvarfið í hnapparafhlöðu úr sinki og silfuroxíði.',
    ['Zn', 'Zn(OH)₂'],
    ['Ag₂O', 'Ag']
  ),
  reaction(
    'nitrat',
    'Sink breytir nítrati í ammóníak í heitri, basískri lausn. Það finnst á lyktinni.',
    ['Zn', 'Zn(OH)₄²⁻'],
    ['NO₃⁻', 'NH₃']
  ),
];

/** The book's two worked examples (m68821), shown on the page before each practice. */
export const ACID_EXAMPLE = reaction('fyrirmynd-syra', '', ['Fe²⁺', 'Fe³⁺'], ['Cr₂O₇²⁻', 'Cr³⁺']);
export const BASE_EXAMPLE = reaction(
  'fyrirmynd-basi',
  '',
  ['Cr(OH)₃', 'CrO₄²⁻'],
  ['MnO₄⁻', 'MnO₂']
);
