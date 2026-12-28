import { parseSmiles, type Molecule } from '@shared/engine/molecule';

/**
 * The molecules of the practices built on the class's naming booklet (Lífræn efnafræði —
 * Nafnakerfið, 2. bekkur), in the booklet's order of topics.
 *
 * A molecule is written here as its structure and nothing else. Its name, the chain or
 * ring the name is built on, the numbering and every hint are worked out from that by
 * `@shared/engine/iupac.ts` and `utils/nameSlots.ts`, so a name can never disagree with its drawing.
 * `naming-practice.test.ts` holds each one to a name written out by hand, to a drawing a
 * phone can show and a finger can press, and to the booklet's own numbering rule.
 *
 * Each practice runs from the plainest case to the ones its rule is for:
 *
 *  - two kinds of side group: first the alphabet, then two numberings that give the same
 *    numbers, then `dí-`, which the alphabet ignores;
 *  - rings: one side group and no number, then the lowest numbers round a ring, and last
 *    a ring that is itself a side group, because the chain has more carbons;
 *  - double and triple bonds: a chain as long as the right one that leaves the double bond
 *    out, a bond numbered the same from both ends so that the side group decides, a triple
 *    bond, two double bonds, a double and a triple bond, and last a ring, where the double
 *    bond is counted across;
 *  - benzene: one side group and no number, two alike, two different, a tie the alphabet
 *    settles, and last two chains that have more carbons than the ring, which is then the
 *    side group `fenýl`;
 *  - alcohols, aldehydes and ketones: an OH group and its number, an OH group that takes
 *    the low number from a side group, two OH groups, an aldehyde, which takes no number,
 *    a ketone on a ring, and last a ketone with an OH group, which gives way and is named
 *    as a side group;
 *  - acids and esters: an acid, whose own carbon is number 1, an acid with a side group,
 *    an ester in its two parts, an ester with a side group, and last an acid with an OH
 *    group and one with a second C=O, each named as a side group.
 *
 * Two more are for the third-year elective EFNA3LÍ05, which works through the same booklet
 * and goes on to the pages the second year leaves out:
 *
 *  - halogens and branched side groups: a halogen alone, a halogen and a metýl whose numbers
 *    tie so that the alphabet settles it, two halogens on a chain whose double bond is
 *    numbered first, then `ísóprópýl` and `tert-bútýl` on a ring, and last a chain whose
 *    side group has a carbon that is easily taken for its end;
 *  - ethers, amines and amides: an ether on a chain, where the number is needed, and on a
 *    ring, where it is not, an amine and its number, a carbon group on the nitrogen, which
 *    takes `N`, an amide, which takes no number, and last both kinds of side group at once.
 *
 * An oxygen is written in brackets where it stands off the chain, since the drawing
 * follows the order a structure is written in.
 *
 * In the practice on double and triple bonds every chain the name is built on is also one
 * of the molecule's longest chains. The booklet builds the name on the chain that holds
 * the double bond, and IUPAC's 2013 recommendations on the longest chain whatever it
 * holds; the molecules are picked so that the two never part.
 *
 * The order is fixed, so a second run poses the same molecules.
 */

export type PracticeId =
  'groups' | 'rings' | 'bonds' | 'benzene' | 'alcohols' | 'acids' | 'halogens' | 'amines';

export interface Practice {
  id: PracticeId;
  /** The name on its menu card and its section bar. */
  title: string;
  /** The molecule its opening prediction is about. */
  predict: Molecule;
  /** The molecules of the predictions that stand further in, where something new begins. */
  further?: Molecule[];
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

export const BONDS_PRACTICE: Practice = {
  id: 'bonds',
  title: 'Tvítengi og þrítengi',
  predict: parseSmiles('CC(C)CC=C'),
  molecules: parsed([
    'C=CC(CC)CC',
    'CC(C)C=CCC',
    'CC#CC(C)(C)C',
    'C=CC(C)C=CC',
    'C=CC#CCC',
    'CC1C=CCCC1',
  ]),
};

export const BENZENE_PRACTICE: Practice = {
  id: 'benzene',
  title: 'Bensen',
  predict: parseSmiles('Cc1ccccc1'),
  molecules: parsed([
    'CCc1ccccc1',
    'Cc1ccc(C)cc1',
    'CCc1cccc(C)c1',
    'CCCCc1cccc(CC)c1',
    'CCCC(c1ccccc1)CCC',
    'CC(C)CC(c1ccccc1)CCC',
  ]),
};

export const ALCOHOLS_PRACTICE: Practice = {
  id: 'alcohols',
  title: 'Alkóhól, aldehýð og ketón',
  predict: parseSmiles('CC(C)CC(O)C'),
  molecules: parsed(['CCC(O)C', 'CC(C)CCO', 'OCC(O)CC', 'CCC(C)C=O', 'CC1CCCC1=O', 'CC(O)CC(=O)C']),
};

export const ACIDS_PRACTICE: Practice = {
  id: 'acids',
  title: 'Karboxýlsýrur og esterar',
  predict: parseSmiles('CCC(=O)OC'),
  molecules: parsed([
    'CCCC(=O)O',
    'CC(C)CC(=O)O',
    'CC(=O)OCC',
    'CC(C)C(=O)OCC',
    'CC(O)CC(=O)O',
    'CC(=O)CCC(=O)O',
  ]),
};

export const HALOGENS_PRACTICE: Practice = {
  id: 'halogens',
  title: 'Halógenar og greinóttir hliðarhópar',
  predict: parseSmiles('CC(C)CC(Cl)CC'),
  // Three carbons held by the end one and by the middle one, and four held by the middle one.
  further: parsed(['CCCC1CCC1', 'CC(C)C1CCC1', 'CC(C)(C)C1CCC1']),
  molecules: parsed([
    'CC(Cl)CC',
    'CC(Br)CC(C)C',
    'C=CCC(F)F',
    'CC1CCC(C(C)C)CC1',
    'CC(C)(C)C1CCC(Cl)CC1',
    'CCCC(C(C)C)CCC',
  ]),
};

export const AMINES_PRACTICE: Practice = {
  id: 'amines',
  title: 'Eterar, amín og amíð',
  predict: parseSmiles('CCCOCC'),
  // A carbon group on the nitrogen; then a C=O beside the nitrogen's carbon and one on it.
  further: parsed(['CCNC', 'CC(=O)CN', 'CCC(=O)N']),
  molecules: parsed(['CCCOC', 'CCOC1CCCC1', 'CC(N)CC', 'CCCNC', 'CCCC(=O)N', 'CC(C)CC(=O)NC']),
};

export const PRACTICES: Record<PracticeId, Practice> = {
  groups: GROUPS_PRACTICE,
  rings: RINGS_PRACTICE,
  bonds: BONDS_PRACTICE,
  benzene: BENZENE_PRACTICE,
  alcohols: ALCOHOLS_PRACTICE,
  acids: ACIDS_PRACTICE,
  halogens: HALOGENS_PRACTICE,
  amines: AMINES_PRACTICE,
};
