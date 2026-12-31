import type { HintCost } from '@shared/components';

import type { LewisDrawing } from '../utils/lewisLayout';

/**
 * Part 3's questions, each a choice: five on formal charge, which are counted, and three on
 * vokmyndir, which are Ítarefni. EFNA2EH05 only names vokmyndir, with the book's picture of
 * benzene, and EFNA3LÍ05 takes them up (Siggi, 2026-12-31). The options are shuffled when
 * asked; the right one is found by its own `correct` flag.
 */

export interface AtomCharge {
  symbol: string;
  valenceElectrons: number;
  lonePairElectrons: number;
  bondingElectrons: number;
  formalCharge: number;
}

export interface Level3Challenge {
  id: number;
  title: string;
  type: 'calculate_fc' | 'best_structure' | 'resonance';
  /** Left out of a question that is about no one molecule. */
  molecule?: string;
  description: string;
  /** The whole molecule, drawn as every structure in the game is. */
  drawing?: LewisDrawing;
  atoms?: AtomCharge[];
  structures?: {
    id: string;
    description: string;
    drawing: LewisDrawing;
    formalCharges: { atom: string; charge: number }[];
    isPreferred: boolean;
    explanation: string;
  }[];
  resonanceForms?: {
    id: string;
    structure: string;
    drawing: LewisDrawing;
    isValid: boolean;
  }[];
  question: string;
  correctAnswer: string | number;
  /**
   * Shuffled for each question. A wrong option says what is wrong with it and no more: it is
   * what a first wrong try is told, so it must not give the answer (`level3-data.test.ts`).
   */
  options: { id: string; text: string; correct: boolean; explanation?: string }[];
  hint: string;
  /**
   * Set where the hint leaves no chemistry to do: `sum` where it writes the formula out with
   * the numbers in, `answer` where it is the right option in other words. A right answer given
   * with such a hint open is said to be so and is not counted, as in part 1 (Siggi,
   * 2026-12-23: docs/REVIEW-QUEUE.md C3 and C35). A hint that names the rule to use, or
   * repeats what the screen already shows, leaves this unset and costs nothing.
   */
  hintSettles?: HintSettles;
  explanation: string;
}

export type HintSettles = 'sum' | 'answer';

/** Said beside a right answer that the open hint had settled. */
export const HINT_SETTLED: Record<HintSettles, string> = {
  sum: 'Vísbendingin sýndi útreikninginn, svo svarið telst ekki með.',
  answer: 'Vísbendingin gaf svarið, svo svarið telst ekki með.',
};

/**
 * What the hint button says before such a hint opens (`HintButton costs`): `Sýna
 * útreikninginn` or `Sýna svarið`, and under it that the answer will then not count.
 */
export const HINT_COSTS: Record<HintSettles, HintCost> = { sum: 'arithmetic', answer: 'answer' };

export const challenges: Level3Challenge[] = [
  {
    id: 1,
    title: 'Að reikna formlega hleðslu',
    type: 'calculate_fc',
    description:
      'Ótengdar rafeindir atóms eru í ótengdum pörum á því. Tengdar rafeindir eru í tengjum þess.',
    question: 'Hvernig er formleg hleðsla atóms reiknuð?',
    correctAnswer: 'fc_formula',
    options: [
      {
        id: 'fc_formula',
        text: 'Gildisrafeindir − (ótengdar + ½ × tengdar)',
        correct: true,
      },
      {
        id: 'wrong1',
        text: 'Gildisrafeindir − (ótengdar + tengdar)',
        correct: false,
        explanation:
          'Atómin tvö í tengi eiga rafeindir þess saman, svo hvort þeirra á ekki þær allar.',
      },
      {
        id: 'wrong2',
        text: 'Gildisrafeindir + ótengdar − tengdar',
        correct: false,
        explanation:
          'Ótengdar rafeindir tilheyra atóminu, svo þær eru dregnar frá en ekki lagðar við.',
      },
    ],
    hint: 'Rafeindum í tengi er skipt jafnt á milli atómanna tveggja.',
    explanation:
      'Frá gildisrafeindunum eru dregnar þær rafeindir sem atómið á í myndinni: allar ótengdar og helmingur þeirra tengdu.',
  },
  {
    id: 2,
    title: 'Formleg hleðsla súrefnis í vatni',
    type: 'calculate_fc',
    molecule: 'H₂O',
    description:
      'Í vatni hefur súrefni 2 ótengd pör (4 ótengdar rafeindir) og 2 tengi (4 tengdar rafeindir).',
    drawing: {
      central: { symbol: 'O', lonePairs: 2, formalCharge: 0 },
      outer: [
        { symbol: 'H', bond: 'single', lonePairs: 0 },
        { symbol: 'H', bond: 'single', lonePairs: 0 },
      ],
    },
    atoms: [
      {
        symbol: 'O',
        valenceElectrons: 6,
        lonePairElectrons: 4,
        bondingElectrons: 4,
        formalCharge: 0,
      },
    ],
    question: 'Hver er formleg hleðsla súrefnisins í H₂O?',
    correctAnswer: 0,
    options: [
      {
        id: '-1',
        text: '−1',
        correct: false,
        explanation:
          'Formleg hleðsla er neikvæð þegar atómið á fleiri rafeindir í myndinni en gildisrafeindir þess eru. Reiknaðu aftur með tölunum við myndina.',
      },
      {
        id: '0',
        text: '0',
        correct: true,
      },
      {
        id: '+1',
        text: '+1',
        correct: false,
        explanation:
          'Formleg hleðsla er jákvæð þegar atómið á færri rafeindir í myndinni en gildisrafeindir þess eru. Reiknaðu aftur með tölunum við myndina.',
      },
    ],
    hint: '6 gildisrafeindir − (4 ótengdar + ½ × 4 tengdar)',
    hintSettles: 'sum',
    explanation: 'O í H₂O: 6 − (4 + ½ × 4) = 0. Súrefnið hefur enga formlega hleðslu.',
  },
  {
    id: 3,
    title: 'Formleg hleðsla niturs í ammóníumjón',
    type: 'calculate_fc',
    molecule: 'NH₄⁺',
    description:
      'Í ammóníumjóninni er nitur tengt 4 vetnisatómum með eintengjum (8 tengdar rafeindir) og hefur engin ótengd pör.',
    drawing: {
      central: { symbol: 'N', lonePairs: 0, formalCharge: 1 },
      outer: [
        { symbol: 'H', bond: 'single', lonePairs: 0 },
        { symbol: 'H', bond: 'single', lonePairs: 0 },
        { symbol: 'H', bond: 'single', lonePairs: 0 },
        { symbol: 'H', bond: 'single', lonePairs: 0 },
      ],
      ionCharge: 1,
    },
    atoms: [
      {
        symbol: 'N',
        valenceElectrons: 5,
        lonePairElectrons: 0,
        bondingElectrons: 8,
        formalCharge: 1,
      },
    ],
    question: 'Hver er formleg hleðsla nitursins í NH₄⁺?',
    correctAnswer: 1,
    options: [
      {
        id: '0',
        text: '0',
        correct: false,
        explanation:
          'Formleg hleðsla er 0 þegar atómið á jafnmargar rafeindir í myndinni og gildisrafeindir þess eru. Nitur á aðeins helming tengdu rafeindanna.',
      },
      {
        id: '+1',
        text: '+1',
        correct: true,
      },
      {
        id: '-1',
        text: '−1',
        correct: false,
        explanation:
          'Formleg hleðsla er neikvæð þegar atómið á fleiri rafeindir í myndinni en gildisrafeindir þess eru. Nitur á aðeins helming tengdu rafeindanna.',
      },
    ],
    hint: 'Nitur hefur 5 gildisrafeindir og 8 tengdar rafeindir, en engin ótengd pör.',
    explanation:
      'N í NH₄⁺: 5 − (0 + ½ × 8) = +1. Formleg hleðsla H-atómanna er núll, svo summan er +1, eins og hleðsla jónarinnar.',
  },
  {
    id: 4,
    title: 'Besta Lewis-myndin',
    type: 'best_structure',
    molecule: 'CO',
    description:
      'Hér eru tvær Lewis-myndir fyrir kolmónoxíð, með formlegri hleðslu hvers atóms. Gættu bæði að áttuhvolfinu og formlegu hleðslunum.',
    structures: [
      {
        id: 'triple',
        description: 'C≡O (þrítengi)',
        drawing: {
          central: { symbol: 'C', lonePairs: 1, formalCharge: -1 },
          outer: [{ symbol: 'O', bond: 'triple', lonePairs: 1, formalCharge: 1 }],
        },
        formalCharges: [
          { atom: 'C', charge: -1 },
          { atom: 'O', charge: +1 },
        ],
        isPreferred: true,
        explanation:
          'Með þrítengi fá bæði atómin áttuhvolf, þótt formlegu hleðslurnar séu ekki núll.',
      },
      {
        id: 'double',
        description: 'C=O (tvítengi)',
        drawing: {
          central: { symbol: 'C', lonePairs: 1 },
          outer: [{ symbol: 'O', bond: 'double', lonePairs: 2 }],
        },
        formalCharges: [
          { atom: 'C', charge: 0 },
          { atom: 'O', charge: 0 },
        ],
        isPreferred: false,
        explanation: 'Kolefni hefur aðeins 6 rafeindir og nær ekki áttuhvolfi.',
      },
    ],
    question: 'Hvor myndin er æskilegri fyrir CO?',
    correctAnswer: 'triple',
    options: [
      {
        id: 'triple',
        text: 'C≡O með þrítengi',
        correct: true,
      },
      {
        id: 'double',
        text: 'C=O með tvítengi',
        correct: false,
        explanation:
          'C hefur þá aðeins 6 rafeindir í kringum sig, 4 í tvítenginu og 2 í ótengda parinu og nær ekki áttuhvolfi.',
      },
    ],
    hint: 'Áttuhvolfið gengur fyrir: formlegu hleðslurnar skera aðeins úr þegar hvert atóm hefur áttuhvolf.',
    explanation:
      'Með þrítengi hafa bæði atómin áttuhvolf. Það vegur þyngra en hitt, að formlegu hleðslurnar eru þá −1 á C og +1 á O. Með tvítengi hefur C aðeins 6 rafeindir í kringum sig.',
  },
  {
    id: 8,
    title: 'Að velja á milli mynda',
    type: 'best_structure',
    molecule: 'SCN⁻',
    description:
      'Þíósýanatjónina má teikna á nokkra vegu þannig að hvert atóm hafi áttuhvolf. Þá skera formlegu hleðslurnar úr.',
    question: 'Hvað einkennir bestu myndina?',
    correctAnswer: 'minimize',
    options: [
      {
        id: 'maximize',
        text: 'Formlegu hleðslurnar eru sem lengst frá núlli',
        correct: false,
        explanation: 'Mynd með stórar formlegar hleðslur lýsir jóninni verr.',
      },
      {
        id: 'minimize',
        text: 'Formlegu hleðslurnar eru sem næst núlli',
        correct: true,
      },
      {
        id: 'negative',
        text: 'Neikvæða formlega hleðslan er á C',
        correct: false,
        explanation:
          'Neikvæð formleg hleðsla á best heima á rafneikvæðasta atóminu, því sem dregur rafeindir fastast að sér. Það er ekki C.',
      },
    ],
    hint: 'Því minni sem formlegu hleðslurnar eru, því betri er myndin.',
    hintSettles: 'answer',
    explanation:
      'Fyrst er gáð að því að hvert atóm hafi áttuhvolf, þar sem það er hægt. Af myndunum sem standast það er sú best sem hefur formlegar hleðslur næst núlli. Neikvæð formleg hleðsla á svo helst að vera á rafneikvæðasta atóminu.',
  },
  {
    id: 5,
    title: 'Vokmyndir nítrítjónarinnar',
    type: 'resonance',
    molecule: 'NO₂⁻',
    description: 'Í nítrítjóninni er N miðatóm, tengt tveimur O-atómum.',
    resonanceForms: [
      {
        id: 'a',
        structure: 'O=N–O⁻',
        drawing: {
          central: { symbol: 'N', lonePairs: 1 },
          outer: [
            { symbol: 'O', bond: 'double', lonePairs: 2 },
            { symbol: 'O', bond: 'single', lonePairs: 3, formalCharge: -1 },
          ],
          ionCharge: -1,
        },
        isValid: true,
      },
      {
        id: 'b',
        structure: '⁻O–N=O',
        drawing: {
          central: { symbol: 'N', lonePairs: 1 },
          outer: [
            { symbol: 'O', bond: 'single', lonePairs: 3, formalCharge: -1 },
            { symbol: 'O', bond: 'double', lonePairs: 2 },
          ],
          ionCharge: -1,
        },
        isValid: true,
      },
    ],
    question: 'Hversu margar vokmyndir hefur NO₂⁻?',
    correctAnswer: '2',
    options: [
      {
        id: '1',
        text: '1 vokmynd',
        correct: false,
        explanation: 'Tvítengið þarf ekki að vera við sama O-atómið í öllum vokmyndunum.',
      },
      {
        id: '2',
        text: '2 vokmyndir',
        correct: true,
      },
      {
        id: '3',
        text: '3 vokmyndir',
        correct: false,
        explanation: 'Teldu O-atómin sem tvítengið getur verið við.',
      },
    ],
    hint: 'Tvítengið getur verið við hvort O-atómið sem er.',
    hintSettles: 'answer',
    explanation:
      'NO₂⁻ hefur tvær vokmyndir og er tvítengið við sitt súrefnisatómið í hvorri. Raunverulega jónin er vokblendingur beggja.',
  },
  {
    id: 6,
    title: 'Vokmyndir karbónatjónarinnar',
    type: 'resonance',
    molecule: 'CO₃²⁻',
    description: 'Í karbónatjóninni er C miðatóm, tengt þremur O-atómum.',
    resonanceForms: [
      {
        id: 'a',
        structure: 'O=C(–O⁻)₂',
        drawing: {
          central: { symbol: 'C', lonePairs: 0 },
          outer: [
            { symbol: 'O', bond: 'double', lonePairs: 2 },
            { symbol: 'O', bond: 'single', lonePairs: 3, formalCharge: -1 },
            { symbol: 'O', bond: 'single', lonePairs: 3, formalCharge: -1 },
          ],
          ionCharge: -2,
        },
        isValid: true,
      },
      {
        id: 'b',
        structure: '⁻O–C(=O)–O⁻',
        drawing: {
          central: { symbol: 'C', lonePairs: 0 },
          outer: [
            { symbol: 'O', bond: 'single', lonePairs: 3, formalCharge: -1 },
            { symbol: 'O', bond: 'double', lonePairs: 2 },
            { symbol: 'O', bond: 'single', lonePairs: 3, formalCharge: -1 },
          ],
          ionCharge: -2,
        },
        isValid: true,
      },
      {
        id: 'c',
        structure: '(⁻O)₂–C=O',
        drawing: {
          central: { symbol: 'C', lonePairs: 0 },
          outer: [
            { symbol: 'O', bond: 'single', lonePairs: 3, formalCharge: -1 },
            { symbol: 'O', bond: 'single', lonePairs: 3, formalCharge: -1 },
            { symbol: 'O', bond: 'double', lonePairs: 2 },
          ],
          ionCharge: -2,
        },
        isValid: true,
      },
    ],
    question: 'Hversu margar vokmyndir hefur CO₃²⁻?',
    correctAnswer: '3',
    options: [
      {
        id: '2',
        text: '2 vokmyndir',
        correct: false,
        explanation: 'Teldu O-atómin sem tvítengið getur verið við.',
      },
      {
        id: '3',
        text: '3 vokmyndir',
        correct: true,
      },
      {
        id: '4',
        text: '4 vokmyndir',
        correct: false,
        explanation: 'Teldu O-atómin sem tvítengið getur verið við.',
      },
    ],
    hint: 'Tvítengið getur verið við hvaða O-atóm sem er.',
    hintSettles: 'answer',
    explanation:
      'CO₃²⁻ hefur þrjár vokmyndir og er tvítengið við sitt súrefnisatómið í hverri. Í raunverulegu jóninni eru öll þrjú C–O-tengin jafnlöng, styttri en eintengi og lengri en tvítengi.',
  },
  {
    id: 7,
    title: 'Vokmyndir og raunverulega sameindin',
    type: 'resonance',
    molecule: 'O₃',
    description: 'Óson hefur tvær vokmyndir.',
    question: 'Hvaða fullyrðing er rétt um óson (O₃)?',
    correctAnswer: 'hybrid',
    options: [
      {
        id: 'flips',
        text: 'Sameindin sveiflast sífellt á milli vokmyndanna',
        correct: false,
        explanation: 'Sameindin breytist ekki: tengin tvö í ósoni eru alltaf jafnlöng.',
      },
      {
        id: 'hybrid',
        text: 'Sameindin er vokblendingur beggja vokmyndanna',
        correct: true,
      },
      {
        id: 'one',
        text: 'Aðeins önnur vokmyndin er rétt',
        correct: false,
        explanation: 'Vokmyndirnar eru jafngildar, svo hvorug lýsir sameindinni ein.',
      },
    ],
    hint: 'Engin ein Lewis-mynd nær að lýsa ósoni.',
    explanation:
      'Ósón er alltaf eins og bæði tengin eru jafnlöng. Sameindin er vokblendingur, meðaltal vokmyndanna tveggja.',
  },
];

/** The questions that count towards `N af M rétt`. */
export const LEVEL3_TAUGHT = challenges.filter((challenge) => challenge.type !== 'resonance');
/** The questions on vokmyndir: opened from the result, marked, and never counted. */
export const LEVEL3_EXTRAS = challenges.filter((challenge) => challenge.type === 'resonance');
