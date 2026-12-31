import type { TieredHints } from '@shared/types';

/**
 * Part 1's eight questions: valence electrons of an atom, the total in a molecule or an
 * ion, and the octet rule. Seven are a typed count and one is a choice.
 *
 * `element`, `elements`, `charge` and `has` say what the question is about in numbers, so the
 * reason under a first wrong try can be worked out from the answer given (`utils/slips.ts`)
 * and the answer itself can be checked against them (`level1-data.test.ts`).
 */

export type ChallengeType = 'count_valence' | 'total_electrons' | 'octet_rule' | 'electron_need';

export interface ElementCount {
  symbol: string;
  count: number;
  valence: number;
  /** Sætistala: every electron of the neutral atom. */
  atomicNumber: number;
}

export interface ChoiceOptionData {
  id: string;
  text: string;
  correct: boolean;
  /**
   * On a wrong option: what is wrong with it and no more. It is what a first wrong try is
   * told, so it must not give the answer (`level1-data.test.ts`).
   */
  explanation?: string;
}

export interface Level1Challenge {
  id: number;
  title: string;
  type: ChallengeType;
  question: string;
  molecule?: string;
  /** A question about one atom: its group and its atomic number. */
  element?: { symbol: string; group: number; atomicNumber: number };
  /** A question about a molecule or an ion: what it is made of. */
  elements?: ElementCount[];
  charge?: number;
  /** A question about what an atom lacks: the valence electrons it has. */
  has?: number;
  correctAnswer: number;
  options?: ChoiceOptionData[];
  hints: TieredHints;
  /**
   * The first hint tier that states the answer: 4 (the worked solution) unless an earlier
   * tier already does. A right answer after it is not counted (REVIEW-QUEUE C3, extended
   * to this level 2026-11-15).
   */
  revealsAt?: 3 | 4;
  explanation: string;
}

/** Said beside a right answer that a hint had already given. */
export const HINT_GAVE_ANSWER: Record<3 | 4, string> = {
  3: 'Vísbendingin gaf svarið, svo svarið telst ekki með.',
  4: 'Síðasta vísbendingin gaf svarið, svo svarið telst ekki með.',
};

export const challenges: Level1Challenge[] = [
  {
    id: 1,
    title: 'Gildisrafeindir í flokki',
    type: 'count_valence',
    question: 'Hversu margar gildisrafeindir hefur kolefni (C)?',
    element: { symbol: 'C', group: 14, atomicNumber: 6 },
    correctAnswer: 4,
    hints: {
      topic: 'Gildisrafeindir tengjast flokksnúmeri frumefnisins í lotukerfinu.',
      strategy: 'Finndu kolefni (C) í lotukerfinu og athugaðu í hvaða flokki það er.',
      method:
        'Kolefni er í flokki 14. Í flokkum 13–18 (nema hjá He) eru gildisrafeindirnar flokksnúmerið mínus 10.',
      solution: 'C er í flokki 14: 14 − 10 = 4 gildisrafeindir.',
    },
    explanation:
      'C er í flokki 14, svo gildisrafeindirnar eru 14 − 10 = 4. Í flokkum 13–18 eru gildisrafeindirnar flokksnúmerið mínus 10.',
  },
  {
    id: 2,
    title: 'Halógenar',
    type: 'count_valence',
    question: 'Hversu margar gildisrafeindir hefur klór (Cl)?',
    element: { symbol: 'Cl', group: 17, atomicNumber: 17 },
    correctAnswer: 7,
    hints: {
      topic: 'Halógenar eru í flokki 17 í lotukerfinu.',
      strategy: 'Finndu klór og athugaðu hvaða flokki það tilheyrir.',
      method: 'Klór er halógen í flokki 17. Gildisrafeindir = 17 − 10 = 7.',
      solution: 'Cl hefur 7 gildisrafeindir og þarf því 1 rafeind í viðbót til að ná áttuhvolfi.',
    },
    revealsAt: 3,
    explanation:
      'Cl er í flokki 17, svo gildisrafeindirnar eru 17 − 10 = 7. Halógenar þurfa 1 rafeind í viðbót til að ná áttuhvolfi.',
  },
  {
    id: 3,
    title: 'Heildarfjöldi í sameind',
    type: 'total_electrons',
    question: 'Hversu margar gildisrafeindir eru alls í H₂O?',
    molecule: 'H₂O',
    elements: [
      { symbol: 'H', count: 2, valence: 1, atomicNumber: 1 },
      { symbol: 'O', count: 1, valence: 6, atomicNumber: 8 },
    ],
    correctAnswer: 8,
    hints: {
      topic: 'Heildarfjöldinn er summa gildisrafeinda allra atómanna í sameindinni.',
      strategy:
        'Margfaldaðu gildisrafeindir hvers frumefnis með fjölda atóma þess og leggðu saman.',
      method: 'Í H₂O eru 2 H-atóm með 1 gildisrafeind hvort og 1 O-atóm með 6.',
      solution: '2 × 1 + 1 × 6 = 2 + 6 = 8 gildisrafeindir.',
    },
    explanation:
      'H₂O: 2 × 1 + 1 × 6 = 8 gildisrafeindir. Þær þarf að telja áður en Lewis-mynd er teiknuð.',
  },
  {
    id: 4,
    title: 'Ammóníak',
    type: 'total_electrons',
    question: 'Hversu margar gildisrafeindir eru alls í NH₃?',
    molecule: 'NH₃',
    elements: [
      { symbol: 'N', count: 1, valence: 5, atomicNumber: 7 },
      { symbol: 'H', count: 3, valence: 1, atomicNumber: 1 },
    ],
    correctAnswer: 8,
    hints: {
      topic: 'Nitur (N) er í flokki 15, vetni (H) í flokki 1.',
      strategy:
        'Margfaldaðu gildisrafeindir hvers frumefnis með fjölda atóma þess og leggðu saman.',
      method: 'Í NH₃ er 1 N-atóm með 5 gildisrafeindir og 3 H-atóm með 1 hvert.',
      solution: '1 × 5 + 3 × 1 = 5 + 3 = 8 gildisrafeindir.',
    },
    explanation: 'NH₃: 1 × 5 + 3 × 1 = 8 gildisrafeindir. Nitur hefur 5 og hvert vetnisatóm 1.',
  },
  {
    id: 5,
    title: 'Koldíoxíð',
    type: 'total_electrons',
    question: 'Hversu margar gildisrafeindir eru alls í CO₂?',
    molecule: 'CO₂',
    elements: [
      { symbol: 'C', count: 1, valence: 4, atomicNumber: 6 },
      { symbol: 'O', count: 2, valence: 6, atomicNumber: 8 },
    ],
    correctAnswer: 16,
    hints: {
      topic: 'Kolefni (C) hefur 4 gildisrafeindir, súrefni (O) hefur 6.',
      strategy:
        'Margfaldaðu gildisrafeindir hvers frumefnis með fjölda atóma þess og leggðu saman.',
      method: 'Í CO₂ er 1 C-atóm með 4 gildisrafeindir og 2 O-atóm með 6 hvort.',
      solution: '1 × 4 + 2 × 6 = 4 + 12 = 16 gildisrafeindir.',
    },
    explanation:
      'CO₂: 1 × 4 + 2 × 6 = 16 gildisrafeindir. Það eru 8 rafeindapör, sem skiptast í tengi og ótengd pör.',
  },
  {
    id: 6,
    title: 'Jónir og hleðsla',
    type: 'total_electrons',
    question: 'Hversu margar gildisrafeindir eru alls í OH⁻?',
    molecule: 'OH⁻',
    elements: [
      { symbol: 'O', count: 1, valence: 6, atomicNumber: 8 },
      { symbol: 'H', count: 1, valence: 1, atomicNumber: 1 },
    ],
    charge: -1,
    correctAnswer: 8,
    hints: {
      topic: 'Hleðsla jónar hefur áhrif á heildarfjölda gildisrafeinda.',
      strategy: 'Neikvæð jón hefur fengið rafeindir, jákvæð jón hefur misst rafeindir.',
      method:
        'O hefur 6 gildisrafeindir og H hefur 1. Jónin OH⁻ hefur einni rafeind fleiri en atómin tvö samanlagt.',
      solution: '6 + 1 + 1 = 8 gildisrafeindir.',
    },
    explanation:
      'OH⁻: 6 + 1 + 1 = 8 gildisrafeindir. Síðasta rafeindin er sú sem jónin hefur fengið og gefur henni hleðsluna −1.',
  },
  {
    id: 7,
    title: 'Áttureglan',
    type: 'octet_rule',
    question:
      'Hversu margar rafeindir hefur súrefni á ysta hvolfi þegar það hefur myndað tengi og uppfyllir átturegluna?',
    correctAnswer: 8,
    options: [
      {
        id: 'two',
        text: '2 rafeindir',
        correct: false,
        explanation:
          'Tvær rafeindir fylla ysta hvolf vetnis (H) og helíums (He), en ekki súrefnis.',
      },
      {
        id: 'six',
        text: '6 rafeindir',
        correct: false,
        explanation:
          'Stakt súrefnisatóm hefur 6 gildisrafeindir. Spurt er um fjöldann þegar það hefur myndað tengi.',
      },
      {
        id: 'eight',
        text: '8 rafeindir',
        correct: true,
      },
      {
        id: 'eighteen',
        text: '18 rafeindir',
        correct: false,
        explanation:
          '18 rafeindir fylla s-, p- og d-undirhvolf saman (2 + 6 + 10); áttureglan telur aðeins s og p.',
      },
    ],
    hints: {
      topic:
        'Áttureglan segir hve margar rafeindir eru í kringum flest atóm sem hafa myndað tengi.',
      strategy: 'Hugsaðu um eðalgösin: þau eru stöðug vegna þess að ysta hvolf þeirra er fullt.',
      method:
        'Flest atóm mynda tengi þannig að þau hafi 8 rafeindir á ysta hvolfi, eins og eðalgösin.',
      solution: 'Súrefni hefur þá 8 rafeindir á ysta hvolfi.',
    },
    revealsAt: 3,
    explanation:
      'Áttureglan: flest atóm mynda tengi þannig að þau hafi 8 rafeindir á ysta hvolfi, eins og eðalgösin.',
  },
  {
    id: 8,
    title: 'Rafeindir sem vantar',
    type: 'electron_need',
    question:
      'Klór hefur 7 gildisrafeindir. Hversu margar rafeindir vantar til að það uppfylli átturegluna?',
    has: 7,
    correctAnswer: 1,
    hints: {
      topic: 'Áttureglan miðar við 8 rafeindir á ysta hvolfi.',
      strategy: 'Berðu 8 saman við gildisrafeindirnar sem atómið hefur.',
      method: 'Rafeindir sem vantar = 8 − gildisrafeindir',
      solution: '8 − 7 = 1 rafeind. Þess vegna myndar Cl yfirleitt eitt tengi.',
    },
    explanation:
      'Klór þarf 8 − 7 = 1 rafeind í viðbót til að uppfylla átturegluna. Þess vegna myndar Cl yfirleitt eitt tengi.',
  },
];
