import type { TieredHints } from '@shared/types';

/**
 * Stig 1's eight questions: valence electrons of an atom, the total in a molecule or an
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
        'Kolefni er í flokki 14 (IV A). Fyrir frumefni í flokkum 13–18 (nema He): gildisrafeindir = flokksnúmer − 10.',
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
      method: 'Klór er halógen í flokki 17 (VII A). Gildisrafeindir = 17 − 10 = 7.',
      solution: 'Cl hefur 7 gildisrafeindir og þarf því 1 rafeind til að ná áttureglunni.',
    },
    revealsAt: 3,
    explanation:
      'Cl er í flokki 17 (VII A), sem þýðir 7 gildisrafeindir. Halógenar þurfa 1 rafeind til að ná áttureglunni.',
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
      topic: 'Heildarfjöldi gildisrafeinda er summa allra atóma í sameindinni.',
      strategy: 'Leggðu saman gildisrafeindir hvers atóms: fjöldi × gildisrafeindir.',
      method: 'H₂O: 2×H + 1×O = 2×(1) + 1×(6)',
      solution: '2(1) + 1(6) = 2 + 6 = 8 gildisrafeindir.',
    },
    explanation:
      'H₂O: 2(1) + 1(6) = 2 + 6 = 8 gildisrafeindir. Þetta er lykilskref áður en þú teiknar Lewis-formúlu.',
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
      strategy: 'Margfaldaðu fjölda hvers atóms með gildisrafeindafjölda þess.',
      method: 'NH₃: 1×N + 3×H = 1×(5) + 3×(1)',
      solution: '1(5) + 3(1) = 5 + 3 = 8 gildisrafeindir.',
    },
    explanation: 'NH₃: 1(5) + 3(1) = 5 + 3 = 8 gildisrafeindir. Nitur hefur 5 og hvert vetni 1.',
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
      strategy: 'Leggðu saman: fjöldi hvers atóms × gildisrafeindir þess.',
      method: 'CO₂: 1×C + 2×O = 1×(4) + 2×(6)',
      solution: '1(4) + 2(6) = 4 + 12 = 16 gildisrafeindir (8 rafeindapör).',
    },
    explanation:
      'CO₂: 1(4) + 2(6) = 4 + 12 = 16 gildisrafeindir. Þetta eru 8 rafeindapör til að skipta á milli atóma.',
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
      strategy: 'Neikvæð hleðsla bætir við rafeindum, jákvæð dregur frá.',
      method: 'OH⁻: O + H + hleðsla = 6 + 1 + 1 (vegna −1)',
      solution: '6 + 1 + 1 = 8 gildisrafeindir. Neikvæð hleðsla = fleiri rafeindir.',
    },
    explanation:
      'OH⁻: 6 + 1 + 1 (vegna −1 hleðslu) = 8 gildisrafeindir. Neikvæð hleðsla = fleiri rafeindir.',
  },
  {
    id: 7,
    title: 'Áttureglan',
    type: 'octet_rule',
    question: 'Hversu margar rafeindir vill súrefni hafa í ysta hvolfi sínu?',
    correctAnswer: 8,
    options: [
      {
        id: 'two',
        text: '2 rafeindir',
        correct: false,
        explanation: 'Þetta á við um vetni (H) og helíum (He).',
      },
      {
        id: 'six',
        text: '6 rafeindir',
        correct: false,
        explanation: 'Súrefni HEFUR 6 gildisrafeindir. Spurt er hve margar það VILL hafa.',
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
      topic: 'Áttureglan er grundvallarregla í efnafræði.',
      strategy: 'Hugsaðu um eðalgastegundir - þær eru stöðugar vegna fulls ysta hvolfs.',
      method: 'Flest atóm vilja líkja eftir eðalgastegundum með 8 rafeindir í ysta hvolfi.',
      solution: 'Súrefni vill hafa 8 rafeindir í ysta hvolfi (áttureglan).',
    },
    revealsAt: 3,
    explanation:
      'Áttureglan: Atóm vilja hafa 8 rafeindir í ysta hvolfi til að vera stöðug (eins og eðalgastegundir).',
  },
  {
    id: 8,
    title: 'Rafeindir sem vantar',
    type: 'electron_need',
    question:
      'Ef klór hefur 7 gildisrafeindir, hversu margar rafeindir vantar til að uppfylla átturegluna?',
    has: 7,
    correctAnswer: 1,
    hints: {
      topic: 'Áttureglan segir að atóm vilja hafa 8 rafeindir í ysta hvolfi.',
      strategy: 'Reiknaðu mismuninn á milli 8 og núverandi gildisrafeinda.',
      method: 'Rafeindir sem vantar = 8 − gildisrafeindir',
      solution: '8 − 7 = 1 rafeind. Þess vegna myndar Cl eitt efnatengi.',
    },
    explanation:
      'Klór þarf 8 − 7 = 1 rafeind til að uppfylla átturegluna. Þess vegna myndar Cl gjarnan eitt efnatengi.',
  },
];
