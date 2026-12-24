import { parseSmiles, type Molecule } from '../utils/molecule';

/**
 * The molecules of the practices built on the class's naming booklet (Lífræn efnafræði —
 * Nafnakerfið, 2. bekkur), in the booklet's order of topics.
 *
 * A molecule is written here as its structure and nothing else. Its name, the chain or
 * ring the name is built on, the numbering and every hint are worked out from that by
 * `utils/iupac.ts` and `utils/nameSlots.ts`, so a name can never disagree with its drawing.
 * `naming-practice.test.ts` holds each one to a name written out by hand, to a drawing a
 * phone can show and a finger can press, and to the booklet's own numbering rule.
 *
 * Each practice runs from the plainest case to the ones its rule is for:
 *
 *  - two kinds of side group: first the alphabet, then two numberings that give the same
 *    numbers, then `dí-`, which the alphabet ignores;
 *  - rings: one side group and no number, then the lowest numbers round a ring, and last
 *    a ring that is itself a side group, because the chain has more carbons.
 *
 * The order is fixed, so a second run poses the same molecules.
 */

export type PracticeId = 'groups' | 'rings';

export interface Practice {
  id: PracticeId;
  /** The name on its menu card and its section bar. */
  title: string;
  /** The molecule its opening prediction is about. */
  predict: Molecule;
  /** The molecules to name, in order. */
  molecules: Molecule[];
}

const parsed = (lines: readonly string[]): Molecule[] => lines.map(parseSmiles);

export const GROUPS_PRACTICE: Practice = {
  id: 'groups',
  title: 'Ólíkir hliðarhópar',
  predict: parseSmiles('CC(C)CC(CC)CC'),
  molecules: parsed([
    'CCC(C)C(CC)CCC',
    'CC(C)CCC(CC)CC',
    'CCC(C)CC(CC)CC',
    'CC(C)(C)CC(CC)CC',
    'CC(C)CC(C)(CC)CC',
    'CCC(CC)(CC)CC(C)C',
  ]),
};

export const RINGS_PRACTICE: Practice = {
  id: 'rings',
  title: 'Hringir',
  predict: parseSmiles('CCC1CCCCC1'),
  molecules: parsed([
    'CC1CCCC1',
    'CC1CCCC1C',
    'CCC1CC(C)CCC1',
    'CC1CCC(CCC)CC1',
    'CC1CC(C)(C)CCC1',
    'CCCC(C1CCC1)CC',
  ]),
};

export const PRACTICES: Record<PracticeId, Practice> = {
  groups: GROUPS_PRACTICE,
  rings: RINGS_PRACTICE,
};
