import type { ChoiceItem } from '@shared/components/Sections';

import { closed, ringCentres } from '../engine/sugar';
import type { BuildItem } from './hringur';
import type { ChainItem } from './kedja';
import { FRUCTOSE, GALACTOSE, GLUCOSE, XYLULOSE } from './sugars';
import { GENTIOBIOSE, TREHALOSE, type BondItem, type OpenItem } from './tvisykrur';

export const AEFING_TITLE = 'Lestu sykruna';

/** The ring whose hendnimiðjur are marked. Its CH₂OH can be marked too, and is wrong. */
export const MARKED_RING = closed(GLUCOSE, 'β');
export const RING_CENTRES = ringCentres(MARKED_RING);
export const CENTRES = {
  id: 'midjur',
  question: 'Merktu allar hendnimiðjur í þessum hring.',
  hint: 'Hendnimiðja ber fjóra ólíka hópa. Leiðirnar tvær um hringinn eru tveir þeirra. Eitt vetni er á hverju kolefni í hringnum, þótt það sé ekki teiknað.',
  why: 'Þær eru einni fleiri en í keðjunni. Í C=O ber kolefni 1 aðeins þrjá hópa en í hringnum ber það fjóra ólíka. Þess vegna eru α og β til.',
};
/** What is wrong with these marks, and not how many there should be. */
export function centresSlip(marked: readonly number[]): string {
  if (marked.some((carbon) => !RING_CENTRES.includes(carbon)))
    return 'Kolefnið í CH₂OH ber tvö vetni, svo að tveir hópanna á því eru eins.';
  return 'Þessi kolefni eru hendnimiðjur, en þær eru fleiri.';
}

/** The carbon in the chain that is attacked when it closes. */
export const ATTACKED = {
  id: 'rafsaekid',
  chain: FRUCTOSE.chain,
  name: 'frúktósi',
  question: 'Merktu kolefnið sem OH-hópur ræðst á þegar keðjan lokast í hring.',
  hint: 'OH-hópurinn er kjarnsækinn. Hann leitar í kolefni sem vantar rafeindir.',
  slip: 'Á þessu kolefni eru aðeins eintengi. Leitaðu að því sem er rafsæknast.',
  why: 'Súrefnið í C=O dregur til sín rafeindir svo að kolefni 2 er rafsækið. Eftir árásina er nýr OH-hópur á því.',
};

const GONE: ChoiceItem = {
  id: 'hverfur',
  prompt: 'Opin keðja af glúkósa lokast í hring. Hvaða virknihópur hverfur?',
  options: [
    {
      id: 'aldehyd',
      text: 'Aldehýð',
      why: 'Tvítengið í C=O rofnar og nýr OH-hópur kemur á kolefni 1. Aldehýðið kemur aftur ef hringurinn opnast.',
      correct: true,
    },
    {
      id: 'oh',
      text: 'OH-hóparnir',
      why: 'Einn þeirra lokar hringnum en nýr verður til í staðinn. Þeir eru jafnmargir eftir sem áður.',
    },
    {
      id: 'syra',
      text: 'Karboxýlsýra',
      why: 'Enginn COOH-hópur er í glúkósa, hvorki í keðjunni né hringnum.',
    },
  ],
  hint: 'Skrifaðu upp hópana í keðjunni og í hringnum og berðu listana saman.',
};

export type MixedItem =
  | { kind: 'centres'; id: string }
  | { kind: 'attacked'; id: string }
  | { kind: 'choice'; id: string; picture?: 'thettar'; choice: ChoiceItem }
  | ({ kind: 'class' } & ChainItem)
  | ({ kind: 'build' } & BuildItem)
  | ({ kind: 'bond' } & BondItem)
  | ({ kind: 'open' } & OpenItem);

export const MIXED_ITEMS: readonly MixedItem[] = [
  { kind: 'attacked', id: ATTACKED.id },
  { kind: 'choice', id: GONE.id, choice: GONE },
  { kind: 'centres', id: CENTRES.id },
  {
    kind: 'bond',
    id: 'gentiobiosi',
    sugar: GENTIOBIOSE,
    why: 'Tengið fer upp frá kolefni 1 og í CH₂-hópinn, sem er kolefni 6.',
  },
  {
    kind: 'class',
    id: 'xylulosi',
    name: 'xýlúlósi',
    chain: XYLULOSE,
    why: 'C=O er á kolefni 2, kolefnin eru fimm og OH á neðsta krossinum er til hægri.',
  },
  {
    kind: 'open',
    id: 'trehalosi',
    sugar: TREHALOSE,
    why: 'Tengið er á kolefni 1 í báðum hringjum. Trehalósi er í sveppum og er ekki afoxandi sykra.',
  },
  {
    kind: 'build',
    id: 'byggja-galaktosi',
    sugar: GALACTOSE,
    anomer: 'α',
    why: 'OH á kolefnum 3 og 4 er til vinstri í keðjunni og vísar því upp.',
  },
  {
    kind: 'choice',
    id: 'tengin',
    picture: 'thettar',
    choice: {
      id: 'tengin',
      prompt: 'Á myndinni er hluti af fjölsykru úr glúkósa. Hvaða tengi eru í henni?',
      options: [
        {
          id: 'baedi',
          text: 'α-1,4 og α-1,6',
          why: 'α-1,4-tengi eru í keðjunum sjálfum og α-1,6 þar sem greinarnar byrja.',
          correct: true,
        },
        { id: 'a14', text: 'Aðeins α-1,4', why: 'Með þeim einum verður til ein ógreinótt keðja.' },
        { id: 'b14', text: 'Aðeins β-1,4', why: 'Með þeim einum verður til ein bein keðja.' },
      ],
      hint: 'Hringur þar sem grein byrjar tengist þremur öðrum. Hvaða þrjú kolefni notar hann?',
    },
  },
];
