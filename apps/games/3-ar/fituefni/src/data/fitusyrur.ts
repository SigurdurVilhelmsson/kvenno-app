import type { ChoiceItem } from '@shared/components/Sections';

import { kindOf, omegaOf, type FattyAcid } from '../engine/fat';
import {
  ALPHA_LINOLENIC,
  ARACHIDONIC,
  degrees,
  GAMMA_LINOLENIC,
  LINOLEIC,
  OLEIC,
  PALMITIC,
  PALMITOLEIC,
  STEARIC,
} from './acids';

export const FITUSYRUR_TITLE = '1. Fitusýrur';

/** What the student reads from a drawn acid. */
export interface Reading {
  kind: string | null;
  carbons: string | null;
  omega: string | null;
}
export const NO_READING: Reading = { kind: null, carbons: null, omega: null };

const NO_OMEGA = 'á ekki við';
export const READ_ROWS = [
  { key: 'kind', name: 'Gerð', options: ['mettuð', 'einómettuð', 'fjölómettuð'], wide: true },
  { key: 'carbons', name: 'Kolefni', options: ['16', '18', '20'] },
  { key: 'omega', name: 'Ómega', options: [NO_OMEGA, 'ómega-3', 'ómega-6', 'ómega-9'] },
] as const;

export function readingOf(acid: FattyAcid): Record<keyof Reading, string> {
  const omega = omegaOf(acid);
  return {
    kind: kindOf(acid),
    carbons: String(acid.carbons),
    omega: omega === null ? NO_OMEGA : `ómega-${omega}`,
  };
}

const POINTERS: Record<keyof Reading, string> = {
  kind: 'Teldu tvítengin á milli kolefna. C=O telst ekki með.',
  carbons: 'Teldu kolefnin aftur. Kolefnið í COOH telst með og hvert horn á línunni er kolefni.',
  omega: 'Byrjaðu að telja í CH₃-endanum og teldu að fyrsta tvítenginu.',
};

export const wrongReadings = (acid: FattyAcid, entry: Reading): (keyof Reading)[] => {
  const right = readingOf(acid);
  return (Object.keys(POINTERS) as (keyof Reading)[]).filter((key) => entry[key] !== right[key]);
};
export const readingSlip = (acid: FattyAcid, entry: Reading): string => {
  const wrong = wrongReadings(acid, entry);
  return `${wrong.length > 1 ? 'Fleira en eitt passar ekki við teikninguna. ' : ''}${POINTERS[wrong[0]]}`;
};
export function readingInWords(acid: FattyAcid): string {
  const { kind, carbons, omega } = readingOf(acid);
  return `${kind}, ${carbons} kolefni${omega === NO_OMEGA ? ' og ekkert tvítengi' : ` og ${omega}`}`;
}

export const READ_QUESTION = 'Lestu fitusýruna af teikningunni.';
export const READ_HINT =
  'Hvert horn og hvor endi er kolefni. Ómega-talan er fjöldi kolefna frá CH₃-endanum að fyrsta tvítengi.';

export interface ReadItem {
  kind: 'read';
  id: string;
  acid: FattyAcid;
  /** Drawn with the COOH end on the right. */
  flip?: boolean;
  why: string;
}

export interface PickItem {
  kind: 'pick';
  id: string;
  question: string;
  options: readonly { acid: FattyAcid; flip?: boolean }[];
  answer: FattyAcid;
  /** The count from the CH₃ end is drawn once the answer is out. */
  counted?: boolean;
  hint: string;
  slip: string;
  why: string;
}

export interface Mixed {
  name: string;
  /** Percent of palmitic, stearic, oleic and linoleic acid. */
  shares: readonly [number, number, number, number];
}
export const MIXED_ACIDS: readonly FattyAcid[] = [PALMITIC, STEARIC, OLEIC, LINOLEIC];
/** Table 27.2 of OpenStax Organic Chemistry. */
export const MIXTURES: Record<'A' | 'B' | 'C', Mixed> = {
  A: { name: 'svínafeiti', shares: [25, 15, 50, 6] },
  B: { name: 'maísolía', shares: [10, 4, 35, 45] },
  C: { name: 'smjör', shares: [25, 10, 25, 5] },
};

export interface AskItem {
  kind: 'choice';
  id: string;
  /** Acids drawn under the question. */
  drawn?: readonly FattyAcid[];
  table?: boolean;
  choice: ChoiceItem;
}

const order = (...acids: FattyAcid[]) => acids.map(({ name }) => name).join(' → ');

export const FITUSYRUR_ITEMS: readonly (ReadItem | PickItem | AskItem)[] = [
  {
    kind: 'read',
    id: 'oliusyra',
    acid: OLEIC,
    why: 'Þetta er olíusýra. Hún er um 80 % af fitusýrunum í ólífuolíu.',
  },
  {
    kind: 'read',
    id: 'palmitinsyra',
    acid: PALMITIC,
    why: 'Þetta er palmitínsýra. Hún er í pálmaolíu og í dýrafitu, til dæmis smjöri. Ómega-tala á aðeins við um ómettaðar fitusýrur.',
  },
  {
    kind: 'read',
    id: 'linolsyra',
    acid: LINOLEIC,
    flip: true,
    why: 'Þetta er línólsýra. Líkaminn getur ekki búið hana til, svo að hún þarf að koma úr fæðunni, til dæmis úr maísolíu.',
  },
  {
    kind: 'choice',
    id: 'rod',
    drawn: [OLEIC, STEARIC, LINOLEIC],
    choice: {
      id: 'rod',
      prompt: 'Hvaða röð er rétt, frá lægsta bræðslumarki til þess hæsta?',
      hint: 'Allar þrjár hafa 18 kolefni. Skoðaðu hve beygðar þær eru.',
      options: [
        {
          id: 'rett',
          text: order(LINOLEIC, OLEIC, STEARIC),
          why: `Hvert cis-tvítengi beygir keðjuna og lækkar bræðslumarkið: ${degrees(LINOLEIC.melts!)}, ${degrees(OLEIC.melts!)} og ${degrees(STEARIC.melts!)}.`,
          correct: true,
        },
        {
          id: 'ofugt',
          text: order(STEARIC, OLEIC, LINOLEIC),
          why: 'Beinar keðjur pakkast þétt. Þarf þá meiri eða minni hita til að losa þær sundur?',
        },
        {
          id: 'midja',
          text: order(OLEIC, LINOLEIC, STEARIC),
          why: 'Hvor er beygðari, keðja með einu cis-tvítengi eða tveimur?',
        },
      ],
    },
  },
  {
    kind: 'read',
    id: 'alfalinolensyra',
    acid: ALPHA_LINOLENIC,
    why: 'Þetta er alfa-línólensýra, sem er í hörfræjum. Líkaminn þarf líka að fá hana úr fæðunni. Löngu ómega-3 sýrurnar í lýsi eru skyldar henni.',
  },
  {
    kind: 'pick',
    id: 'omegasex',
    question: 'Hver þessara fitusýra er ómega-6?',
    options: [
      { acid: ALPHA_LINOLENIC, flip: true },
      { acid: GAMMA_LINOLENIC },
      { acid: PALMITOLEIC, flip: true },
    ],
    answer: GAMMA_LINOLENIC,
    counted: true,
    hint: 'Finndu fyrst CH₃-endann á hverri teikningu. Hann er á móti COOH.',
    slip: 'Teldu frá CH₃-endanum að fyrsta tvítenginu. Endinn sjálfur er kolefni 1.',
    why: 'Fyrsta tvítengið í gamma-línólensýru er á sjötta kolefni frá CH₃-endanum. Hinar eru ómega-3 og ómega-7. Fjöldi tvítengja ræður ekki ómega-tölunni.',
  },
  {
    kind: 'read',
    id: 'arakidonsyra',
    acid: ARACHIDONIC,
    why: 'Þetta er arakídonsýra. Líkaminn býr hana til úr línólsýru og báðar eru ómega-6 því að keðjan lengist eingöngu við COOH-endann.',
  },
  {
    kind: 'choice',
    id: 'blondur',
    table: true,
    choice: {
      id: 'blondur',
      prompt: 'Taflan sýnir fitusýrur í þremur fitum. Hver þeirra er fljótandi við stofuhita?',
      hint: 'Leggðu saman hlut mettuðu sýranna, eða þeirra ómettuðu, í hverri fitu.',
      options: [
        {
          id: 'A',
          text: 'A',
          why: 'Helmingurinn er olíusýra, en berðu hlut mettuðu sýranna saman við hinar fiturnar.',
        },
        {
          id: 'B',
          text: 'B',
          why: 'Aðeins um 14 % af B eru mettaðar sýrur og 80 % eru ómettaðar. B er maísolía. A er svínafeiti og C er smjör. Þær eru báðar mjúkar en fastar.',
          correct: true,
        },
        {
          id: 'C',
          text: 'C',
          why: 'Leggðu saman ómettuðu sýrurnar í C. Er það mikið miðað við hinar?',
        },
      ],
      inOrder: true,
    },
  },
];
