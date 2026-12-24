import type { HintCost } from '@shared/components';

import type { LewisDrawing } from '../utils/lewisLayout';

/**
 * Stig 3's eight questions on formal charge and resonance, each a choice. The options are
 * shuffled when asked; the right one is found by its own `correct` flag.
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
  molecule: string;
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
   * with such a hint open is said to be so and is not counted, as in Stig 1 (Siggi,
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
    title: 'Formleg hleðsla — formúlan',
    type: 'calculate_fc',
    molecule: 'Formleg hleðsla',
    description: 'Formleg hleðsla segir til um hvernig rafeindum er dreift á atóm í Lewis-formúlu.',
    question: 'Hvaða formúla er notuð til að reikna formlega hleðslu?',
    correctAnswer: 'fc_formula',
    options: [
      {
        id: 'fc_formula',
        text: 'FC = Gildisraf. − (óbundnar + ½ bundnar)',
        correct: true,
      },
      {
        id: 'wrong1',
        text: 'FC = Gildisraf. − (óbundnar + bundnar)',
        correct: false,
        explanation: 'Bundnar rafeindir eru sameiginlegar, þannig að þú deilir með 2.',
      },
      {
        id: 'wrong2',
        text: 'FC = Gildisraf. + óbundnar − bundnar',
        correct: false,
        explanation:
          'Óbundnar rafeindir tilheyra atóminu, svo þær eru dregnar frá en ekki lagðar við.',
      },
    ],
    hint: 'Bundnar rafeindir eru sameiginlegar á milli atóma',
    explanation:
      'FC = V − (L + ½B) þar sem V = gildisrafeindir, L = óbundnar rafeindir, B = bundnar rafeindir.',
  },
  {
    id: 2,
    title: 'Reikna formlega hleðslu: Súrefni í vatni',
    type: 'calculate_fc',
    molecule: 'H₂O',
    description:
      'Í vatni hefur súrefni 2 stök pör (4 óbundnar rafeindir) og 2 tengi (4 bundnar rafeindir).',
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
          'Neikvæð formleg hleðsla myndi þýða fleiri rafeindir en gildisrafeindir. Reiknaðu FC = V − (L + ½B) með tölunum við myndina.',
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
        explanation: 'Jákvæð formleg hleðsla myndi þýða of fáar rafeindir.',
      },
    ],
    hint: 'FC = 6 − (4 óbundnar + ½ × 4 bundnar)',
    hintSettles: 'sum',
    explanation:
      'O í H₂O: FC = 6 − (4 + 2) = 0. Súrefnið hefur enga formlega hleðslu, sem er æskilegt.',
  },
  {
    id: 3,
    title: 'Reikna formlega hleðslu: Nitur í ammóníum',
    type: 'calculate_fc',
    molecule: 'NH₄⁺',
    description:
      'Í ammóníumjóninni er nitur tengt 4 vetnisatómum með eintengjum og hefur engin stök pör.',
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
        explanation: 'Nitur deilir 8 rafeindum en á aðeins 5 gildisrafeindir.',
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
        explanation: 'Neikvæð formleg hleðsla myndi þýða fleiri rafeindir en gildisrafeindir.',
      },
    ],
    hint: 'Nitur hefur 5 gildisrafeindir en deilir 8 í tengjum',
    explanation: 'N í NH₄⁺: FC = 5 − (0 + 4) = +1. Þetta samræmist við +1 hleðslu jónarinnar.',
  },
  {
    id: 4,
    title: 'Besta Lewis-formúlan',
    type: 'best_structure',
    molecule: 'CO',
    description:
      'Kolmónoxíð getur teiknast á mismunandi vegu. Formleg hleðsla hjálpar okkur að velja bestu formúluna.',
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
          'Með þrítengi fá bæði atómin áttund, þó formlegu hleðslurnar (C⁻ og O⁺) séu ekki núll — áttureglan vegur þyngra.',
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
        explanation: 'Kolefni hefur aðeins 6 rafeindir og nær ekki áttund.',
      },
    ],
    question: 'Hver er æskilegasta formúlan fyrir CO?',
    correctAnswer: 'triple',
    options: [
      {
        id: 'triple',
        text: ':C≡O: með þrítengi',
        correct: true,
      },
      {
        id: 'double',
        text: 'C=O með tvítengi',
        correct: false,
        explanation: 'Kolefni fengi aðeins 6 rafeindir og næði ekki áttund.',
      },
    ],
    hint: 'Áttureglan vegur þyngra en að hafa formlegar hleðslur sem lægstar',
    explanation:
      'Í CO er þrítengi æskilegast þó það gefi formlegu hleðslurnar C⁻ og O⁺, vegna þess að þá fá bæði atómin áttund.',
  },
  {
    id: 5,
    title: 'Vokmyndir I',
    type: 'resonance',
    molecule: 'NO₂⁻',
    description: 'Í nítrítjóninni er N miðatóm, tengt tveimur O-atómum.',
    resonanceForms: [
      {
        id: 'a',
        structure: 'O=N-O⁻',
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
        structure: '⁻O-N=O',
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
        text: '1 formúla',
        correct: false,
        explanation: 'Tvítengið þarf ekki að vera við sama O-atómið í öllum formúlunum.',
      },
      {
        id: '2',
        text: '2 formúlur',
        correct: true,
      },
      {
        id: '3',
        text: '3 formúlur',
        correct: false,
        explanation: 'Teldu O-atómin sem tvítengið getur verið við.',
      },
    ],
    hint: 'Tvítengið getur verið við hvort O-atómið sem er',
    hintSettles: 'answer',
    explanation:
      'NO₂⁻ hefur tvær vokmyndir, með tvítengið við sitt hvort súrefnisatómið. Raunverulega jónin er vokblendingur beggja.',
  },
  {
    id: 6,
    title: 'Vokmyndir II',
    type: 'resonance',
    molecule: 'CO₃²⁻',
    description: 'Karbónatjónin er klassískt dæmi um vok.',
    resonanceForms: [
      {
        id: 'a',
        structure: 'O=C(-O⁻)₂',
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
        structure: '⁻O-C(=O)-O⁻',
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
        structure: '(⁻O)₂-C=O',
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
        text: '2 formúlur',
        correct: false,
        explanation: 'Teldu O-atómin sem tvítengið getur verið við.',
      },
      {
        id: '3',
        text: '3 formúlur',
        correct: true,
      },
      {
        id: '4',
        text: '4 formúlur',
        correct: false,
        explanation: 'Teldu O-atómin sem tvítengið getur verið við.',
      },
    ],
    hint: 'Tvítengið getur verið við hvaða O-atóm sem er',
    hintSettles: 'answer',
    explanation:
      'CO₃²⁻ hefur þrjár vokmyndir. Öll þrjú C-O tengin eru jafnlöng, á milli lengdar eintengis og tvítengis.',
  },
  {
    id: 7,
    title: 'Raunverulega sameindin',
    type: 'resonance',
    molecule: 'O₃',
    description: 'Ósón hefur tvær vokmyndir.',
    question: 'Hvaða fullyrðing er rétt um ósón (O₃)?',
    correctAnswer: 'hybrid',
    options: [
      {
        id: 'flips',
        text: 'Sameindin skiptir sífellt á milli formúlanna',
        correct: false,
        explanation: 'Sameindin breytist ekki: tengin tvö í ósóni eru alltaf jafnlöng.',
      },
      {
        id: 'hybrid',
        text: 'Sameindin er vokblendingur allra formúlanna',
        correct: true,
      },
      {
        id: 'one',
        text: 'Aðeins ein formúla er rétt',
        correct: false,
        explanation: 'Báðar formúlurnar eru jafngildar, svo hvorug lýsir sameindinni ein.',
      },
    ],
    hint: 'Vokmyndir sýna takmarkanir Lewis-formúla',
    explanation:
      'Vokmyndir eru ekki mismunandi form sameindarinnar. Raunverulega sameindin er einn vokblendingur, meðaltal allra vokmyndanna.',
  },
  {
    id: 8,
    title: 'Formleg hleðsla og stöðugleiki',
    type: 'best_structure',
    molecule: 'SCN⁻',
    description: 'Þíósýanatjónin getur teiknast á nokkra vegu.',
    question: 'Hvaða regla gildir um bestu Lewis-formúluna?',
    correctAnswer: 'minimize',
    options: [
      {
        id: 'maximize',
        text: 'Hámarka formlegar hleðslur',
        correct: false,
        explanation: 'Háar formlegar hleðslur gera sameindir óstöðugri.',
      },
      {
        id: 'minimize',
        text: 'Lágmarka formlegar hleðslur (helst 0)',
        correct: true,
      },
      {
        id: 'negative',
        text: 'Setja neikvæða hleðslu á C',
        correct: false,
        explanation: 'Neikvæð hleðsla ætti að vera á rafneikvæðasta atóminu.',
      },
    ],
    hint: 'Stöðugri formúlur hafa lægri formlegar hleðslur',
    hintSettles: 'answer',
    explanation:
      'Besta Lewis-formúlan hefur: (1) áttund á hverju atómi þar sem það er hægt, (2) sem lægstar formlegar hleðslur, (3) neikvæða hleðslu á rafneikvæðasta atóminu.',
  },
];
