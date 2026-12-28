import type { PredictionOption } from '@shared/components';

import type { Scene, SceneAtom } from '../engine/push';

export const LEIDIR_TITLE = 'SN1 og SN2';

/**
 * CH₃Br with one to three of its hydrogens as CH₃ groups. The groups come from the left, then
 * above, then below, so that what is there stays where it is.
 */
export function bromide(groups: 0 | 1 | 2 | 3): Scene {
  const places: { id: string; x: number; y: number; angle: number; side: 'left' | 'right' }[] = [
    { id: 'a', x: 50, y: 80, angle: 180, side: 'left' },
    { id: 'b', x: 120, y: 24, angle: 270, side: 'right' },
    { id: 'c', x: 120, y: 136, angle: 90, side: 'right' },
  ];
  const methyls = places.slice(0, groups);
  const centre: SceneAtom = {
    id: 'C',
    element: 'C',
    x: 120,
    y: 80,
    pairs: 0,
    hydrogens: 3 - groups,
    drawn: places.slice(groups).map(({ angle }) => angle),
  };
  return {
    atoms: [
      centre,
      ...methyls.map(({ id, x, y, side }): SceneAtom => ({
        id,
        element: 'C',
        x,
        y,
        pairs: 0,
        hydrogens: 3,
        side,
      })),
      { id: 'Br', element: 'Br', x: 194, y: 80, pairs: 3, hydrogens: 0 },
    ],
    bonds: [
      ...methyls.map(({ id }) => ({ a: 'C', b: id, order: 1 })),
      { a: 'C', b: 'Br', order: 1 },
    ],
  };
}

export type Path = 'sn2' | 'sn1';

export interface Rates {
  groups: 0 | 1 | 2 | 3;
  formula: string;
  degree: string;
  /** Reactivity beside the others in the same column. `null` is below what was measured, < 1. */
  sn2: number | null;
  sn1: number | null;
}

/**
 * Relative reactivity of the four, each path on a scale of its own: with Cl⁻ in one step (sn2)
 * and in water with no strong nucleophile (sn1). OpenStax, Organic Chemistry, sections 11.3 and
 * 11.5, the figures under "Characteristics of the SN2/SN1 reaction".
 */
export const RATES: readonly Rates[] = [
  { groups: 0, formula: 'CH₃Br', degree: 'metýl', sn2: 2_000_000, sn1: null },
  { groups: 1, formula: 'CH₃CH₂Br', degree: '1°', sn2: 40_000, sn1: 1 },
  { groups: 2, formula: '(CH₃)₂CHBr', degree: '2°', sn2: 500, sn1: 12 },
  { groups: 3, formula: '(CH₃)₃CBr', degree: '3°', sn2: null, sn1: 1_200_000 },
];

export interface PathPrediction {
  id: string;
  setup: string;
  question: string;
  options: PredictionOption[];
  outcome: string;
  explanation: string;
}

const TWO: PredictionOption[] = [
  { id: 'metyl', label: 'CH₃Br' },
  { id: 'tert', label: '(CH₃)₃CBr' },
  { id: 'eins', label: 'Þau hvarfast álíka hratt' },
];

export const PREDICTIONS: readonly PathPrediction[] = [
  {
    id: 'beint',
    setup:
      'Klóríðjón ræðst á kolefnið um leið og brómið fer. Hún þarf að komast að kolefninu frá hliðinni sem snýr frá brómi.',
    question: 'Hvort efnið hvarfast hraðar á þennan hátt?',
    options: TWO,
    outcome: 'metyl',
    explanation:
      'CH₃Br hvarfast meira en milljón sinnum hraðar. CH₃-hóparnir þrír taka svo mikið pláss að jónin kemst varla að kolefninu.',
  },
  {
    id: 'fyrst',
    setup:
      'Nú er aðeins vatn til staðar og það gefur par treglega. Tengið á milli C og Br þarf að rofna fyrst, af sjálfu sér. Eftir verður kolefni með plúshleðslu.',
    question: 'Hvort efnið hvarfast hraðar á þennan hátt?',
    options: TWO,
    outcome: 'tert',
    explanation:
      '(CH₃)₃CBr hvarfast meira en milljón sinnum hraðar. Kolefnin þrjú í kring láta plúshlaðna kolefnið fá hluta af rafeindum sínum, svo katjónin er stöðugri og myndast frekar.',
  },
];

export const SEARCH_PAGE = {
  heading: 'Hvað gerist þegar CH₃-hópum fjölgar?',
  body: 'Bættu {CH₃-hópum} á kolefnið með brómi og fylgstu með hraðanum á báðum leiðum.',
  scale:
    'Súlurnar eru á lograkvarða. Hver leið hefur sinn kvarða, svo berðu saman tölur í sama dálki.',
  found:
    'Leiðirnar tvær ganga hvor í sína áttina. Þegar hópunum fjölgar þrengist um kolefnið og beina leiðin lokast, en katjónin verður stöðugri og hin leiðin opnast. Leiðin í einu skrefi heitir SN2 og leiðin um katjón heitir SN1.',
};

export interface ChoiceItem {
  id: string;
  prompt: string;
  /** A molecule drawn under the prompt. */
  smiles?: string;
  options: readonly { id: string; text: string; why: string; correct?: boolean }[];
  /** Kept in the order written: sizes, and answers that stand on a scale. */
  inOrder?: boolean;
  hint: string;
}

export const PATH_ITEMS: readonly ChoiceItem[] = [
  {
    id: 'stig',
    prompt: 'Hvers konar kolefni ber brómið í 2-brómbútan?',
    smiles: 'CCC(C)Br',
    inOrder: true,
    options: [
      { id: '1', text: '1°', why: '1° kolefni er tengt við eitt annað kolefni. Teldu aftur.' },
      {
        id: '2',
        text: '2°',
        correct: true,
        why: 'Tvö kolefni eru tengd við kolefnið með brómi, svo það er 2°. Þar geta báðar leiðir komið til greina.',
      },
      { id: '3', text: '3°', why: '3° kolefni er tengt við þrjú önnur kolefni. Teldu aftur.' },
    ],
    hint: 'Finndu kolefnið sem brómið er á og teldu kolefnin sem eru tengd beint við það.',
  },
  {
    id: 'brommetan',
    prompt: 'Brómmetan er sett í NaOH-lausn. Hvora leiðina fer hvarfið og hvers vegna?',
    options: [
      {
        id: 'plass',
        text: 'SN2, því nóg pláss er fyrir OH⁻',
        correct: true,
        why: 'Við kolefnið eru aðeins þrjú lítil vetni. OH⁻ kemst auðveldlega að og brómið fer í sama skrefi.',
      },
      {
        id: 'sn2-katjon',
        text: 'SN2, því katjónin er stöðug',
        why: 'Í SN2 myndast engin katjón, svo stöðugleiki hennar er ekki ástæðan.',
      },
      {
        id: 'sn1-katjon',
        text: 'SN1, því katjónin er stöðug',
        why: 'Metýlkatjón er óstöðugust allra. Ekkert annað kolefni er við hliðina til að deila hleðslunni.',
      },
      {
        id: 'sn1-oh',
        text: 'SN1, því OH⁻ er sterkt kjarnsækið efni',
        why: 'Í SN1 kemur kjarnsækna efnið ekki við sögu í hæga skrefinu, svo styrkleiki þess er ekki ástæðan.',
      },
    ],
    hint: 'Teldu CH₃-hópana við kolefnið sem ber brómið. Hvað segir fjöldi þeirra um pláss og um katjónina?',
  },
  {
    id: 'tert',
    prompt: '2-bróm-2-metýlprópan er sett í vatn. Hvora leiðina fer hvarfið og hvers vegna?',
    smiles: 'CC(C)(C)Br',
    options: [
      {
        id: 'sn1-katjon',
        text: 'SN1, því katjónin er stöðug',
        correct: true,
        why: 'Kolefnið með brómi er 3°. Katjónin sem verður eftir er stöðug, og of þröngt er um kolefnið fyrir beina árás.',
      },
      {
        id: 'sn1-vatn',
        text: 'SN1, því vatn er sterkt kjarnsækið efni',
        why: 'Vatn gefur par treglega. Í SN1 ræður það heldur engu um hraðann.',
      },
      {
        id: 'sn2-plass',
        text: 'SN2, því nóg pláss er fyrir vatnið',
        why: 'Þrír CH₃-hópar eru við kolefnið, svo plássið er lítið.',
      },
      {
        id: 'sn2-katjon',
        text: 'SN2, því katjónin er stöðug',
        why: 'Í SN2 myndast engin katjón, svo stöðugleiki hennar er ekki ástæðan.',
      },
    ],
    hint: 'Teldu CH₃-hópana við kolefnið sem ber brómið. Hvað segir fjöldi þeirra um pláss og um katjónina?',
  },
  {
    id: 'hradi-sn2',
    prompt:
      '1-brómprópan hvarfast við OH⁻ eftir SN2. Hvað verður um hraðann ef styrkur OH⁻ er tvöfaldaður?',
    inOrder: true,
    options: [
      {
        id: 'halfur',
        text: 'Hann helmingast',
        why: 'Með fleiri OH⁻ í lausninni fjölgar árekstrum, svo hraðinn minnkar ekki.',
      },
      {
        id: 'eins',
        text: 'Hann breytist ekki',
        why: 'Það á við ef OH⁻ er ekki í hæga skrefinu. Hve mörg eru skrefin í SN2?',
      },
      {
        id: 'tvofaldur',
        text: 'Hann tvöfaldast',
        correct: true,
        why: 'Skrefið er eitt og bæði efnin eru í því, svo {hraði = k[R–Br][OH⁻]}. Tvöfaldur styrkur OH⁻ tvöfaldar hraðann.',
      },
      {
        id: 'fjorfaldur',
        text: 'Hann fjórfaldast',
        why: 'Það yrði ef styrkur beggja efnanna væri tvöfaldaður.',
      },
    ],
    hint: 'Hraðinn ræðst af styrk þeirra efna sem eru í hæga skrefinu. Hver eru þau?',
  },
  {
    id: 'hradi-sn1',
    prompt:
      '2-bróm-2-metýlprópan hvarfast eftir SN1. Hvað verður um hraðann ef styrkur OH⁻ er tvöfaldaður?',
    inOrder: true,
    options: [
      {
        id: 'halfur',
        text: 'Hann helmingast',
        why: 'OH⁻ hægir ekki á hvarfinu. Í hvaða skrefi kemur það við sögu?',
      },
      {
        id: 'eins',
        text: 'Hann breytist ekki',
        correct: true,
        why: 'Í hæga skrefinu rofnar C–Br og OH⁻ er þar ekki, svo {hraði = k[R–Br]}. OH⁻ kemur í hraða skrefinu á eftir.',
      },
      {
        id: 'tvofaldur',
        text: 'Hann tvöfaldast',
        why: 'Það á við ef OH⁻ er í hæga skrefinu. Hvað gerist í hæga skrefinu í SN1?',
      },
      {
        id: 'fjorfaldur',
        text: 'Hann fjórfaldast',
        why: 'Það á við ef hraðinn fer eftir styrk OH⁻ í öðru veldi. Hvað gerist í hæga skrefinu í SN1?',
      },
    ],
    hint: 'Hraðinn ræðst af styrk þeirra efna sem eru í hæga skrefinu. Hver eru þau?',
  },
  {
    id: 'milliefni',
    prompt: 'Hvert er milliefnið þegar (CH₃)₃CBr hvarfast við vatn eftir SN1?',
    options: [
      {
        id: 'katjon',
        text: '(CH₃)₃C⁺',
        correct: true,
        why: 'Brómið fer með báðar rafeindirnar úr tenginu og eftir verður katjón. Hún lifir stutt, þar til vatn gefur henni par.',
      },
      {
        id: 'anjon',
        text: '(CH₃)₃C⁻',
        why: 'Það myndi krefjast þess að kolefnið héldi parinu úr tenginu. Bróm er rafneikvæðara en kolefni.',
      },
      {
        id: 'fimm',
        text: 'Kolefni með fimm tengi',
        why: 'Ekkert efni hefur kolefni með fimm fullgerð tengi. Í SN1 rofnar gamla tengið áður en það nýja myndast.',
      },
      {
        id: 'alkohol',
        text: '(CH₃)₃COH',
        why: 'Þetta er myndefnið. Milliefni myndast í einu skrefi og eyðist í því næsta.',
      },
    ],
    hint: 'Teiknaðu örina fyrir fyrra skrefið: parið í C–Br fer til brómsins. Hvað er þá eftir?',
  },
  {
    id: 'stodug',
    prompt: 'Hver þessara katjóna er stöðugust?',
    options: [
      {
        id: 'metyl',
        text: 'CH₃⁺',
        why: 'Hér er ekkert kolefni við hliðina á því plúshlaðna til að deila hleðslunni.',
      },
      {
        id: 'etyl',
        text: 'CH₃CH₂⁺',
        why: 'Hér er aðeins eitt kolefni við hliðina á því plúshlaðna til að deila hleðslunni.',
      },
      {
        id: 'isopropyl',
        text: '(CH₃)₂CH⁺',
        why: 'Hér eru tvö kolefni við hliðina á því plúshlaðna. Hefur einhver önnur fleiri?',
      },
      {
        id: 'tert',
        text: '(CH₃)₃C⁺',
        correct: true,
        why: 'Þrjú kolefni eru við hliðina á því plúshlaðna og deila hleðslunni með því. Röðin er 3° > 2° > 1° > metýl.',
      },
    ],
    hint: 'Kolefni við hliðina á plúshlaðna kolefninu gefa því hluta af rafeindum sínum.',
  },
  {
    id: 'hradast',
    prompt: 'Hvert þessara efna hvarfast hraðast við OH⁻ eftir SN2?',
    options: [
      {
        id: 'fyrsta',
        text: '1-brómbútan',
        correct: true,
        why: 'Kolefnið með brómi er 1°. Þar er mest pláss fyrir OH⁻ af efnunum þremur.',
      },
      {
        id: 'annad',
        text: '2-brómbútan',
        why: 'Hér er kolefnið með brómi 2°. Tvö kolefni þrengja að því.',
      },
      {
        id: 'thridja',
        text: '2-bróm-2-metýlprópan',
        why: 'Hér er kolefnið með brómi 3°. Þrír hópar loka leiðinni að því.',
      },
    ],
    hint: 'Teldu kolefnin við kolefnið sem ber brómið í hverju efni. Fyrir beina árás skiptir plássið mestu.',
  },
  {
    id: 'hradalogmal',
    prompt: 'Hvert er hraðalögmálið þegar R–Br hvarfast við OH⁻ eftir SN1?',
    options: [
      {
        id: 'rbr',
        text: 'hraði = k[R–Br]',
        correct: true,
        why: 'Hæga skrefið er R–Br → R⁺ + Br⁻ og þar er R–Br eitt á ferð. Talan 1 í SN1 vísar til þess.',
      },
      {
        id: 'baedi',
        text: 'hraði = k[R–Br][OH⁻]',
        why: 'Hér eru bæði efnin í hæga skrefinu. Hvað gerist í hæga skrefinu í SN1?',
      },
      {
        id: 'oh',
        text: 'hraði = k[OH⁻]',
        why: 'Hér skiptir styrkur R–Br engu. Ekkert hvarfast þó fyrr en C–Br rofnar.',
      },
    ],
    hint: 'Skrifaðu hæga skrefið. Aðeins hvarfefnin í því eru í hraðalögmálinu.',
  },
];
