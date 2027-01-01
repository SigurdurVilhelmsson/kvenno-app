import { groupsAt, kindsAt } from '@shared/engine/chirality';
import { parseSmiles } from '@shared/engine/molecule';
import { listed } from '@shared/engine/moleculeWords';

export const HOPAR_TITLE = '1. Fjórir ólíkir hópar';

/** A molecule and the carbon the question is about. How many groups differ is worked out. */
export interface GroupItem {
  id: string;
  smiles: string;
  carbon: number;
  /** What to notice in this one, after the count. */
  note: string;
}

export const GROUP_ITEMS: readonly GroupItem[] = [
  {
    id: 'brombutan',
    smiles: 'CC(Br)CC',
    carbon: 1,
    note: 'Vetnið er ekki teiknað en það er samt einn af hópunum.',
  },
  {
    id: 'isopropyl',
    smiles: 'CC(O)C',
    carbon: 1,
    note: 'CH₃-hópurinn er báðum megin.',
  },
  {
    id: 'metylhexan',
    smiles: 'CCC(C)CCC',
    carbon: 2,
    note: 'Etýl og própýl byrja eins en própýl er einu kolefni lengra.',
  },
  {
    id: 'dimetylpentan',
    smiles: 'CCC(C)(C)CC',
    carbon: 2,
    note: 'Hér er ekkert vetni. Hóparnir eru eins tveir og tveir.',
  },
  {
    id: 'butandiol',
    smiles: 'OCC(O)CC',
    carbon: 2,
    note: 'OH er tengt beint við kolefnið og líka á endanum á öðrum hópi.',
  },
  {
    id: 'metylbutanol',
    smiles: 'CC(C)(O)CC',
    carbon: 1,
    note: 'Tveir CH₃-hópar eru á kolefninu.',
  },
  {
    id: 'metylhringhexan',
    smiles: 'CC1CCCCC1',
    carbon: 1,
    note: 'Leiðin um hringinn er eins í báðar áttir.',
  },
  {
    id: 'metylhringhexanon',
    smiles: 'CC1CCCCC1=O',
    carbon: 1,
    note: 'Öðrum megin í hringnum kemur C=O strax en hinum megin ekki fyrr en síðast.',
  },
];

/** The molecules of every other run: the same kinds of comparison, in another order. */
export const SECOND_GROUP_ITEMS: readonly GroupItem[] = [
  {
    id: 'pentanol',
    smiles: 'CCC(O)CC',
    carbon: 2,
    note: 'Etýlhópurinn er báðum megin.',
  },
  {
    id: 'klorpentan',
    smiles: 'CC(Cl)CCC',
    carbon: 1,
    note: 'Vetnið er ekki teiknað en það er samt einn af hópunum.',
  },
  {
    id: 'metyloktan',
    smiles: 'CCCC(C)CCCC',
    carbon: 3,
    note: 'Própýl og bútýl byrja eins en bútýl er einu kolefni lengra.',
  },
  {
    id: 'klormetylpentan',
    smiles: 'CC(C)(Cl)CCC',
    carbon: 1,
    note: 'Tveir CH₃-hópar eru á kolefninu.',
  },
  {
    id: 'diklorbutan',
    smiles: 'ClCC(Cl)CC',
    carbon: 2,
    note: 'Cl er tengt beint við kolefnið og líka á endanum á öðrum hópi.',
  },
  {
    id: 'diklorpropan',
    smiles: 'CC(Cl)(Cl)C',
    carbon: 1,
    note: 'Hér er ekkert vetni. Hóparnir eru eins tveir og tveir.',
  },
  {
    id: 'metylhringpentanon',
    smiles: 'CC1CCCC1=O',
    carbon: 1,
    note: 'Öðrum megin í hringnum kemur C=O strax en hinum megin ekki fyrr en síðast.',
  },
  {
    id: 'hringpentanol',
    smiles: 'OC1CCCC1',
    carbon: 1,
    note: 'Leiðin um hringinn er eins í báðar áttir.',
  },
];

/** Under the result of a section with a second set of molecules. */
export const OTHER_MOLECULES_NOTE = 'Ef þú æfir aftur færðu aðrar sameindir.';

export const GROUP_ROUNDS = [GROUP_ITEMS, SECOND_GROUP_ITEMS] as const;

export const GROUP_COUNTS = [2, 3, 4] as const;

export const GROUP_HINT =
  'Kolefni með fjögur eintengi ber alltaf fjóra hópa. Teldu vetnisatómin sem vantar og fylgdu svo hverjum hópi út á enda.';

export const rightCount = ({ smiles, carbon }: GroupItem) => kindsAt(parseSmiles(smiles), carbon);

/** What is wrong with a count, without saying which one is right. */
export const countSlip = (item: GroupItem, count: number): string =>
  count > rightCount(item)
    ? 'Fylgdu hverjum hópi út á enda. Eru einhverjir þeirra eins?'
    : 'Teldu vetnið með, þótt það sé ekki teiknað, og berðu hópana saman alveg út á enda.';

const COUNT_WORDS: Record<number, string> = {
  2: 'Aðeins tveir hópanna eru ólíkir, svo að kolefnið er ekki hendnimiðja.',
  3: 'Aðeins þrír hópanna eru ólíkir, svo að kolefnið er ekki hendnimiðja.',
  4: 'Hóparnir fjórir eru allir ólíkir. Þetta er hendnimiðja.',
};
export const countWhy = (item: GroupItem): string =>
  `${COUNT_WORDS[rightCount(item)]} ${item.note}`;

/** The groups in words, for the answer: `H, OH, CH₃ og CH₃`. */
export const groupsInWords = ({ smiles, carbon }: GroupItem): string =>
  listed(groupsAt(parseSmiles(smiles), carbon).map(({ text }) => text));
