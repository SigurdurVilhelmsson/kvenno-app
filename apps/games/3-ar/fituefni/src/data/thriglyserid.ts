import type { PredictionOption } from '@shared/components';
import type { ChoiceItem } from '@shared/components/Sections';

import { hydrogenFor, type Fat, type FattyAcid } from '../engine/fat';
import { degrees, LINOLEIC, OLEIC, PALMITIC, PALMITOLEIC, STEARIC, TRANS_OLEIC } from './acids';
import type { PickItem } from './fitusyrur';

export const THRIGLYSERID_TITLE = '2. Þríglýseríð';

export const WATER = {
  setup:
    'Glýseról hefur þrjá OH-hópa. Fitusýra tengist hverjum þeirra með estertengi, svo að úr verður ein stór sameind.',
  question: 'Hve margar vatnssameindir losna?',
  options: [
    { id: 'engin', label: 'Engin' },
    { id: 'ein', label: 'Ein' },
    { id: 'thrjar', label: 'Þrjár' },
  ] satisfies PredictionOption[],
  outcome: 'thrjar',
  explanation:
    'Ein vatnssameind losnar í hvert sinn sem estertengi verður til. Hér urðu til þrjú tengi og því losna þrjár vatnssameindir. Sameindin heitir þríglýseríð og er það sem við köllum fitu eða olíu.',
};

/** What a fat's three acids are, from the top of the drawing down. */
export interface Parts {
  top: string | null;
  middle: string | null;
  bottom: string | null;
}
export const NO_PARTS: Parts = { top: null, middle: null, bottom: null };
const NAMED: readonly FattyAcid[] = [PALMITIC, STEARIC, OLEIC, LINOLEIC];
const NAMES = NAMED.map(({ name }) => name);
export const PARTS_ROWS = [
  { key: 'top', name: 'Efst', options: NAMES },
  { key: 'middle', name: 'Í miðju', options: NAMES },
  { key: 'bottom', name: 'Neðst', options: NAMES },
] as const;
const PLACES = ['top', 'middle', 'bottom'] as const;

export const PARTS_QUESTION = 'Úr hvaða fitusýrum er þessi fita?';
export const PARTS_NOTE =
  'Palmitínsýra hefur 16 kolefni. Hinar hafa 18: sterínsýra er mettuð, olíusýra með eitt tvítengi og línólsýra með tvö.';
export const PARTS_HINT =
  'Kolefnið í C=O er fyrsta kolefni fitusýrunnar. Teldu tvítengi keðjunnar fyrst og síðan kolefnin ef ekkert tvítengi er.';

export const wrongParts = (fat: Fat, entry: Parts): number =>
  PLACES.filter((place, index) => entry[place] !== fat[index].name).length;
export function partsSlip(fat: Fat, entry: Parts): string {
  const wrong = wrongParts(fat, entry);
  const count =
    wrong === 1 ? 'Ein fitusýran' : wrong === 2 ? 'Tvær fitusýrur' : 'Engin fitusýranna';
  const verb = wrong === 1 ? 'passar ekki' : wrong === 2 ? 'passa ekki' : 'passar';
  return `${count} ${verb} við teikninguna. Teldu tvítengin á milli kolefna og mundu að kolefnið í C=O telst með í keðjunni.`;
}
export const partsInWords = (fat: Fat): string =>
  `${fat[0].name} efst, ${fat[1].name} í miðju og ${fat[2].name} neðst`;

export interface PartsItem {
  kind: 'parts';
  id: string;
  fat: Fat;
  why: string;
}

/** The bonds of one arm that can be marked, in the order they come from the glycerol. */
export const ARM_BONDS = ['stofn', 'ester', 'oxo', 'kedja'] as const;
export type ArmBond = (typeof ARM_BONDS)[number];
export const ARM_WORDS: Record<ArmBond, string> = {
  stofn: 'á milli kolefnis í glýseróli og súrefnis',
  ester: 'á milli súrefnis og kolefnisins í C=O',
  oxo: 'C=O',
  kedja: 'á milli kolefnisins í C=O og keðjunnar',
};
export interface MarkItem {
  kind: 'mark';
  id: string;
  question: string;
  hint: string;
  answer: string;
  why: string;
}
/** Marked bonds are written `row-bond`: `0-ester`. */
export const ESTER_BONDS = [0, 1, 2].map((row) => `${row}-ester`);
export const marksRight = (marked: readonly string[]): boolean =>
  marked.length === ESTER_BONDS.length && ESTER_BONDS.every((bond) => marked.includes(bond));
export function markSlip(marked: readonly string[]): string {
  if (marked.some((bond) => bond.endsWith('oxo')))
    return 'C=O var í fitusýrunni áður en hún tengdist glýserólinu.';
  if (marked.some((bond) => bond.endsWith('kedja')))
    return 'Keðjan var föst við C=O í fitusýrunni. Það tengi er ekki nýtt.';
  if (marked.some((bond) => bond.endsWith('stofn')))
    return 'Súrefnið var í OH-hópi glýserólsins og fast við kolefni þess allan tímann.';
  return 'Þetta er rétt tengi, en fleiri urðu til. Glýseról hafði þrjá OH-hópa.';
}

export interface AskFatItem {
  kind: 'choice';
  id: string;
  fat?: Fat;
  /** Two acids drawn side by side. */
  drawn?: readonly FattyAcid[];
  choice: ChoiceItem;
}

const HYDROGENATED: Fat = [LINOLEIC, STEARIC, OLEIC];
const TWICE: Fat = [OLEIC, LINOLEIC, LINOLEIC];

/** How many H₂ a fat takes up, with the two miscounts students make beside it. */
export const hydrogenItem = (id: string, fat: Fat, why: string): AskFatItem => {
  const right = hydrogenFor(fat);
  const chains = fat.filter(({ double }) => double.length > 0).length;
  const all = right + 3;
  const slips: Record<number, string> = {
    [chains]: 'Þetta er fjöldi keðja með tvítengi. Ein keðja getur haft fleiri en eitt.',
    [all]: 'Hér eru tvítengin í C=O talin með. Vetnið bætist aðeins á C=C.',
  };
  return {
    kind: 'choice',
    id,
    fat,
    choice: {
      id,
      prompt:
        'Fitan er hert þar til ekkert tvítengi er eftir á milli kolefna. Hve margar H₂-sameindir fara í hverja fitusameind?',
      hint: 'Ein H₂-sameind bætist við hvert C=C.',
      inOrder: true,
      options: [chains, right, all].map((count) => ({
        id: String(count),
        text: String(count),
        why: count === right ? why : slips[count],
        ...(count === right && { correct: true }),
      })),
    },
  };
};

const three = ({ name }: FattyAcid) => `Þrjár ${name.replace(/a$/, 'ur')}`;
const listed = (...acids: FattyAcid[]) => `${acids[0].name}, ${acids[1].name} og ${acids[2].name}`;

export const TRANS_PALMITOLEIC: FattyAcid = {
  ...PALMITOLEIC,
  id: 'trans-palmitol',
  name: 'trans-palmitólsýra',
  trans: true,
};

export const FAT_ITEMS: readonly (PartsItem | MarkItem | PickItem | AskFatItem)[] = [
  {
    kind: 'mark',
    id: 'estertengi',
    question: 'Merktu tengin sem urðu til þegar fitan myndaðist úr glýseróli og fitusýrum.',
    hint: 'Súrefnið sem er á milli kom með glýserólinu. OH-hópurinn á fitusýrunni fór í vatnið.',
    answer: 'tengin þrjú á milli súrefnis og kolefnisins í C=O',
    why: 'Súrefnið úr glýseróli tengdist kolefninu í C=O á hverri fitusýru. Þetta eru estertengin og það eru þau sem rofna þegar fita er melt eða gerð að sápu.',
  },
  {
    kind: 'parts',
    id: 'fyrri-fita',
    fat: [PALMITIC, LINOLEIC, OLEIC],
    why: 'Efsta keðjan er bein og með 16 kolefnum. Sú í miðju hefur tvö tvítengi og sú neðsta eitt. Fitusýrurnar þrjár í fitu eru oftast ekki eins.',
  },
  hydrogenItem(
    'vetni',
    HYDROGENATED,
    'Tvö tvítengi eru í línólsýru og eitt í olíusýru. Sterínsýran er mettuð fyrir og tekur ekkert vetni.'
  ),
  {
    kind: 'choice',
    id: 'fullhert',
    fat: TWICE,
    choice: {
      id: 'fullhert',
      prompt: 'Þessi olía er hert að fullu með vetni. Hvaða fitusýrur eru þá í henni?',
      hint: 'Vetnið breytir tvítengjum í eintengi. Hvað verður um fjölda kolefna?',
      options: [
        {
          id: 'sterin',
          text: three(STEARIC),
          why: `Allar keðjurnar hafa 18 kolefni og verða mettaðar, svo að þær verða að sterínsýru. Olían verður að harðri fitu.`,
          correct: true,
        },
        {
          id: 'palmitin',
          text: three(PALMITIC),
          why: 'Keðjan styttist ekki þegar vetni bætist við. Teldu kolefnin.',
        },
        {
          id: 'oliu',
          text: three(OLEIC),
          why: 'Í henni er enn eitt tvítengi í hverri keðju. Fitan var hert að fullu.',
        },
      ],
    },
  },
  {
    kind: 'pick',
    id: 'transfita',
    question: 'Hver þessara fitusýra er transfitusýra?',
    options: [
      { acid: PALMITIC, flip: true },
      { acid: TRANS_PALMITOLEIC },
      { acid: PALMITOLEIC, flip: true },
    ],
    answer: TRANS_PALMITOLEIC,
    hint: 'Skoðaðu hvorum megin við tvítengið keðjan heldur áfram.',
    slip: 'Transfitusýra hefur tvítengi og hlutar keðjunnar eru hvor sínum megin við það.',
    why: 'Keðjan kemur að tvítenginu öðrum megin og fer frá því hinum megin. Þess vegna er hún næstum bein, þótt hún sé ómettuð.',
  },
  {
    kind: 'choice',
    id: 'transbraedslumark',
    drawn: [TRANS_OLEIC],
    choice: {
      id: 'transbraedslumark',
      prompt: `Olíusýra bráðnar við {${degrees(OLEIC.melts!)}} og sterínsýra við {${degrees(STEARIC.melts!)}}. Hvar er bræðslumark trans-olíusýru?`,
      hint: 'Berðu lögun keðjunnar saman við hinar tvær.',
      inOrder: true,
      options: [
        {
          id: 'undir',
          text: `Undir ${degrees(OLEIC.melts!)}`,
          why: 'Cis-hverfan er beygð en trans-hverfan ekki. Hvor þeirra pakkast þéttar?',
        },
        {
          id: 'milli',
          text: `Á milli ${OLEIC.melts} og ${degrees(STEARIC.melts!)}`,
          why: `Það er um ${degrees(TRANS_OLEIC.melts!)}. Keðjan er næstum bein og pakkast vel, en tvítengið er stíft og hún fellur ekki alveg jafnþétt saman og mettuð keðja. Fita með transfitusýrum getur því verið föst við stofuhita.`,
          correct: true,
        },
        {
          id: 'yfir',
          text: `Yfir ${degrees(STEARIC.melts!)}`,
          why: 'Þá þyrfti hún að pakkast betur en alveg bein, mettuð keðja.',
        },
      ],
    },
  },
  {
    kind: 'choice',
    id: 'umbudir',
    choice: {
      id: 'umbudir',
      prompt:
        'Á einni kexpakkningu stendur „jurtafita, hert að hluta“. Á annarri stendur „fullhert jurtafita“. Í hvorri má búast við transfitu?',
      hint: 'Til að vera trans þarf tvítengi að vera eftir í keðjunni.',
      options: [
        {
          id: 'hluta',
          text: 'Þeirri sem er hert að hluta',
          why: 'Þar eru tvítengi eftir og sum þeirra hafa snúist úr cis í trans. Í fullhertri fitu er ekkert tvítengi eftir, svo að hún er mettuð en ekki transfita.',
          correct: true,
        },
        {
          id: 'full',
          text: 'Þeirri sem er fullhert',
          why: 'Hvað er orðið um tvítengin þegar fitan er fullhert?',
        },
        {
          id: 'badum',
          text: 'Báðum jafnt',
          why: 'Berðu saman hve mörg tvítengi eru eftir í hvorri fitu.',
        },
      ],
    },
  },
  {
    kind: 'choice',
    id: 'fljotandi',
    choice: {
      id: 'fljotandi',
      prompt: 'Þrjár fitur eru úr þessum fitusýrum. Hver þeirra er fljótandi við stofuhita?',
      hint: 'Teldu beygðu keðjurnar í hverri fitu.',
      options: [
        {
          id: 'olia',
          text: listed(OLEIC, LINOLEIC, LINOLEIC),
          why: 'Allar þrjár keðjurnar eru beygðar. Í kakósmjöri er oftast ein olíusýra á móti tveimur mettuðum sýrum, svo að það er fast við stofuhita en bráðnar í munni.',
          correct: true,
        },
        {
          id: 'hord',
          text: listed(STEARIC, PALMITIC, STEARIC),
          why: 'Hér eru allar keðjurnar mettaðar og beinar.',
        },
        {
          id: 'kako',
          text: listed(PALMITIC, OLEIC, STEARIC),
          why: 'Tvær af þremur keðjum eru beinar.',
        },
      ],
    },
  },
];
