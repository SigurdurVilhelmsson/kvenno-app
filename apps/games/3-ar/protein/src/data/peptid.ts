import type { PredictionOption } from '@shared/components';
import type { ChoiceItem, NumberItem } from '@shared/components/Sections';
import { fixed } from '@shared/utils/labRun';

import { peptideMass, WATER_MASS, type Amino } from '../engine/amino';
import { ALA, capital, GLY, LYS, PHE, SER, THR, TYR, VAL, written } from './aminos';
import { signed } from './hledsla';

export const PEPTID_TITLE = '3. Peptíð';

export const TWO = {
  setup:
    'Þegar tvær amínósýrur tengjast fara OH úr karboxýlhópi annarrar og H úr amínhópi hinnar og mynda vatn. Eitt alanín og eitt serín eru tengd saman í tvípeptíð.',
  question: 'Hve mörg ólík tvípeptíð geta orðið til?',
  options: [
    { id: '1', label: 'Eitt' },
    { id: '2', label: 'Tvö' },
    { id: '4', label: 'Fjögur' },
  ] satisfies PredictionOption[],
  outcome: '2',
  explanation:
    'Báðar amínósýrurnar hafa amínhóp og karboxýlhóp. Annaðhvort tengist karboxýlhópur alaníns amínhópi seríns eða öfugt. Þetta eru tvö ólík efni, svo að röðin skiptir máli.',
};

/** The bonds made as a peptide is made, marked on its drawing. */
export interface MarkItem {
  kind: 'mark';
  id: string;
  peptide: readonly Amino[];
  question: string;
  hint: string;
  answer: string;
  why: string;
}
export const peptideBonds = (peptide: readonly Amino[]): string[] =>
  peptide.slice(1).map((_, index) => `peptid${index}`);

export const marksRight = (peptide: readonly Amino[], marked: readonly string[]): boolean => {
  const right = peptideBonds(peptide);
  return marked.length === right.length && right.every((bond) => marked.includes(bond));
};
export function markSlip(marked: readonly string[]): string {
  if (marked.some((bond) => bond.startsWith('oxo')))
    return 'C=O var í karboxýlhópnum áður en amínósýrurnar tengdust. Hvaða tengi varð til?';
  if (marked.some((bond) => bond.startsWith('n-a') || bond.startsWith('a-c')))
    return 'Eitt af tengjunum sem þú merktir er inni í amínósýru. Það var þar fyrir.';
  return 'Það sem þú merktir er rétt, en fleiri peptíðtengi eru á teikningunni.';
}

/** A drawn peptide is read from its amine end. */
export interface ReadItem {
  kind: 'read';
  id: string;
  peptide: readonly Amino[];
  /** Drawn with the amine end on the right. */
  turned?: boolean;
  /** What each place could hold. */
  offered: readonly (readonly Amino[])[];
  why: string;
}
export const READ_QUESTION = 'Lestu peptíðið frá amínendanum.';
export const READ_HINT =
  'Finndu fyrst NH₃⁺ á endanum. Þar er fyrsta amínósýran. Hver hliðarkeðja er á kolefninu við hliðina á N.';
export const PLACES = ['fyrsta', 'onnur', 'thridja'] as const;
export type Place = (typeof PLACES)[number];
export const PLACE_WORDS: Record<Place, string> = {
  fyrsta: 'Fyrsta',
  onnur: 'Önnur',
  thridja: 'Þriðja',
};
export type Reading = Record<Place, string | null>;
export const NO_READING: Reading = { fyrsta: null, onnur: null, thridja: null };
export const readingRight = ({ peptide }: ReadItem, entry: Reading): boolean =>
  PLACES.every((place, index) => entry[place] === peptide[index].short);
export function readingSlip({ peptide }: ReadItem, entry: Reading): string {
  const backwards = PLACES.every(
    (place, index) => entry[place] === peptide[peptide.length - 1 - index].short
  );
  if (backwards) return 'Þú last frá sýruendanum. Finndu NH₃⁺ og byrjaðu þar.';
  const wrong = PLACES.filter((place, index) => entry[place] !== peptide[index].short);
  return wrong.length > 1
    ? 'Fleiri en ein amínósýra passar ekki. Gáðu fyrst á hvorum endanum NH₃⁺ er.'
    : `${PLACE_WORDS[wrong[0]]} amínósýran passar ekki. Berðu hliðarkeðjuna saman við listann.`;
}

/** One peptide is picked out of drawings. */
export interface PickPeptideItem {
  kind: 'peptide';
  id: string;
  question: string;
  hint: string;
  options: readonly { id: string; peptide: readonly Amino[]; turned?: boolean; slip?: string }[];
  why: string;
}

export interface MassItem {
  kind: 'number';
  id: string;
  /** The free amino acids whose molar masses stand in the table. */
  aminos: readonly Amino[];
  number: NumberItem;
}

/** The molar mass of a peptide, from those of its amino acids and what leaves as they bond. */
export function massItem(peptide: readonly Amino[], why: string): MassItem {
  const id = `mass-${peptide.map(({ id: each }) => each).join('-')}`;
  const masses = peptide.map(({ mass }) => mass);
  const sum = masses.reduce((total, mass) => total + mass, 0);
  const right = peptideMass(masses);
  const bonds = peptide.length - 1;
  const slips = [
    {
      value: sum,
      text: 'Þetta er summa mólmassanna. Hvaða sameind losnar þegar peptíðtengi verður til?',
    },
    {
      value: sum - (bonds + 1) * WATER_MASS,
      text: 'Teldu peptíðtengin. Ein vatnssameind losnar fyrir hvert þeirra.',
    },
    {
      value: sum + bonds * WATER_MASS,
      text: 'Losnar vatn eða bætist það við þegar tengið verður til?',
    },
    ...(bonds > 1
      ? [
          {
            value: sum - WATER_MASS,
            text: 'Hér eru fleiri en eitt peptíðtengi. Hve margar vatnssameindir losna?',
          },
        ]
      : []),
  ];
  return {
    kind: 'number',
    id,
    aminos: peptide,
    number: {
      id,
      prompt: `Hver er mólmassi peptíðsins {${written(peptide)}}?`,
      label: 'Mólmassi',
      unit: 'g/mól',
      target: {
        raw: right,
        printed: fixed(right, 0),
        accepts: (value) => Math.abs(value - right) <= 1,
        coarse: 'Skrifaðu svarið í heilum grömmum á mól.',
        slips,
        general: 'Leggðu saman mólmassa amínósýranna og dragðu frá það sem losnar.',
      },
      hint: `Vatn losnar þegar peptíðtengi verður til. Mólmassi vatns er {${WATER_MASS} g/mól}.`,
      why,
    },
  };
}

export interface AskPeptideItem {
  kind: 'choice';
  id: string;
  drawn?: readonly Amino[];
  choice: ChoiceItem;
}

const INSULIN = { a: 21, b: 30 };
const WHOLE = INSULIN.a + INSULIN.b;

export const PEPTID_ITEMS: readonly (
  MarkItem | ReadItem | PickPeptideItem | MassItem | AskPeptideItem
)[] = [
  {
    kind: 'mark',
    id: 'merkja',
    peptide: [ALA, PHE, SER],
    question: 'Merktu öll peptíðtengin í þessu þrípeptíði.',
    hint: 'Peptíðtengi er á milli C í C=O og N í næstu amínósýru. Það er amíðtengi.',
    answer: 'tengin tvö á milli C í C=O og N',
    why: 'Peptíðtengi er amíðtengi. Tengin eru einu færri en amínósýrurnar, svo að hér eru þau tvö.',
  },
  {
    kind: 'read',
    id: 'lesa',
    peptide: [VAL, SER, TYR],
    offered: [
      [ALA, VAL, TYR],
      [SER, THR, PHE],
      [PHE, VAL, TYR],
    ],
    why: 'NH₃⁺ er til vinstri á teikningunni, svo að lesið er frá vinstri til hægri.',
  },
  {
    kind: 'peptide',
    id: 'finna',
    question: `Hver teikninganna er af {${written([SER, ALA])}}?`,
    hint: 'Fyrsta amínósýran í nafninu er sú sem hefur frjálsan amínhóp.',
    options: [
      { id: 'rett', peptide: [SER, ALA] },
      {
        id: 'ofugt',
        peptide: [ALA, SER],
        slip: 'Hér er alanín með frjálsa amínhópinn. Hvor þeirra á að hafa hann?',
      },
      {
        id: 'snuid',
        peptide: [ALA, SER],
        turned: true,
        slip: 'Serín er til vinstri, en skoðaðu á hvorum endanum NH₃⁺ er.',
      },
    ],
    why: 'Serín er með frjálsa amínhópinn og er því nefnt fyrst. Hinar tvær teikningarnar eru báðar af Ala–Ser og önnur þeirra er teiknuð öfugt.',
  },
  massItem(
    [GLY, PHE],
    'Eitt peptíðtengi verður til og ein vatnssameind losnar: 75 + 165 − 18 = 222.'
  ),
  {
    kind: 'choice',
    id: 'insulin',
    choice: {
      id: 'insulin',
      prompt: `Insúlín er úr tveimur keðjum. Í annarri er {${INSULIN.a} amínósýra} og í hinni {${INSULIN.b}}. Hve mörg peptíðtengi eru í insúlíni?`,
      hint: 'Teldu tengin í hvorri keðju fyrir sig. Hve mörg eru þau í keðju úr þremur amínósýrum?',
      inOrder: true,
      options: [
        {
          id: 'rett',
          text: String(WHOLE - 2),
          why: `Í hvorri keðju eru tengin einu færri en amínósýrurnar: ${INSULIN.a - 1} + ${INSULIN.b - 1} = ${WHOLE - 2}. Keðjunum er haldið saman með brennisteinsbrúm en ekki peptíðtengjum.`,
          correct: true,
        },
        {
          id: 'ein',
          text: String(WHOLE - 1),
          why: 'Þetta væri rétt ef insúlín væri ein löng keðja. Hvað breytist þegar keðjurnar eru tvær?',
        },
        {
          id: 'allar',
          text: String(WHOLE),
          why: 'Þetta er fjöldi amínósýranna. Er tengi á eftir þeirri síðustu í keðju?',
        },
      ],
    },
  },
  {
    kind: 'choice',
    id: 'vatnsrof',
    choice: {
      id: 'vatnsrof',
      prompt: `Við meltingu rofna peptíðtengi með vatni. Hve margar vatnssameindir þarf til að breyta einni sameind af {${written([GLY, VAL, LYS])}} í stakar amínósýrur?`,
      hint: 'Hvert peptíðtengi sem rofnar þarf jafnmikið vatn og losnaði þegar það varð til.',
      inOrder: true,
      options: [
        {
          id: '1',
          text: 'Eina',
          why: 'Ein vatnssameind rýfur eitt peptíðtengi. Hve mörg eru þau í þrípeptíði?',
        },
        {
          id: '2',
          text: 'Tvær',
          why: 'Peptíðtengin eru tvö og hvort þeirra þarf eina vatnssameind. Þetta kallast vatnsrof. OH fer á karboxýlhópinn og H á amínhópinn.',
          correct: true,
        },
        {
          id: '3',
          text: 'Þrjár',
          why: 'Amínósýrurnar eru þrjár, en vatnið fer í tengin. Hve mörg eru þau?',
        },
      ],
    },
  },
  {
    kind: 'choice',
    id: 'hledsla-peptids',
    drawn: [ALA, LYS, GLY],
    choice: {
      id: 'hledsla-peptids',
      prompt: `Hver er heildarhleðsla þessa peptíðs við pH 7?`,
      hint: 'Teldu plúsana og mínusana. N og C=O inni í keðjunni bera enga hleðslu.',
      inOrder: true,
      options: [
        {
          id: 'minus',
          text: signed(-1),
          why: 'Hve margir mínusar eru á teikningunni og hve margir plúsar?',
        },
        { id: '0', text: signed(0), why: 'Endarnir vega hvor á móti öðrum. Er fleira hlaðið?' },
        {
          id: '1',
          text: signed(1),
          why: 'Endarnir bera +1 og −1 og vega hvor á móti öðrum. Hliðarkeðja lýsíns ber +1 og ræður því heildarhleðslunni.',
          correct: true,
        },
        { id: '2', text: signed(2), why: 'Plúsarnir eru tveir. Er enginn mínus á móti þeim?' },
      ],
    },
  },
  {
    kind: 'choice',
    id: 'radir',
    choice: {
      id: 'radir',
      prompt:
        'Þrípeptíð er gert úr einu alaníni, einu glýsíni og einu seríni. Hve mörg ólík þrípeptíð koma til greina?',
      hint: 'Hve margar geta verið fyrstar? Hve margar eru þá eftir í annað sætið?',
      inOrder: true,
      options: [
        {
          id: '3',
          text: '3',
          why: 'Þrjár geta verið fyrstar. Má svo ekki raða hinum tveimur á fleiri en einn veg?',
        },
        {
          id: '6',
          text: '6',
          why: 'Þrjár geta verið fyrstar, tvær koma þá til greina næst og ein er eftir: 3 · 2 · 1 = 6. Í próteini með hundrað amínósýrum eru raðirnar óhemju margar.',
          correct: true,
        },
        {
          id: '27',
          text: '27',
          why: 'Þetta væri rétt ef nota mætti hverja amínósýru oftar en einu sinni.',
        },
      ],
    },
  },
];

/** The key a student reads side chains by: a name and what it looks like. */
export const keyNames = ({ offered }: ReadItem): Amino[] =>
  [...new Set(offered.flat())].sort((a, b) => a.short.localeCompare(b.short));
export const fullName = (amino: Amino): string => `${amino.short}: ${capital(amino.name)}`;
