import { atomConfig, fullText } from '../engine/gildi';
import { electronCount, type Filling, type Slip } from '../engine/svigrum';
import { rafeindir } from '../utils/electrons';

/**
 * Svigrúmsmyndir: six atoms whose diagram the student fills, in the order the three rules come
 * into play. Kolefni and nitur are regla Hunds alone; súrefni and brennisteinn are the first
 * pair, which Kanna met as a dip in ionisation energy; kalíum is 4s before 3d; járn is all of
 * it. Chromium and copper are left to Stig 3, which teaches them as exceptions.
 *
 * Each `note` is one sentence on what the atom shows. What it says of pairs and lone electrons
 * is held to the engine's diagram by `svigrum.test.ts`.
 */
export interface SvigrumItem {
  z: number;
  symbol: string;
  name: string;
  note: string;
}

export const SVIGRUM_ITEMS: readonly SvigrumItem[] = [
  {
    z: 6,
    symbol: 'C',
    name: 'Kolefni',
    note: 'Rafeindirnar tvær í 2p fara hvor í sitt svigrúm.',
  },
  {
    z: 7,
    symbol: 'N',
    name: 'Nitur',
    note: 'Í 2p er ein rafeind í hverju svigrúmi: undirhvolfið er hálffullt.',
  },
  {
    z: 8,
    symbol: 'O',
    name: 'Súrefni',
    note: 'Rafeindirnar í 2p eru orðnar fleiri en svigrúmin, svo tvær þeirra parast. Þess vegna lækkaði jónunarorkan frá nitri til súrefnis í Kanna.',
  },
  {
    z: 16,
    symbol: 'S',
    name: 'Brennisteinn',
    note: 'Sama mynstur og hjá súrefni, einu hvolfi utar: eitt par í 3p og tvær óparaðar rafeindir.',
  },
  {
    z: 19,
    symbol: 'K',
    name: 'Kalíum',
    note: '4s fyllist á undan 3d, svo síðasta rafeindin fer í 4s.',
  },
  {
    z: 26,
    symbol: 'Fe',
    name: 'Járn',
    note: '4s fyllist á undan 3d. Í 3d fer fyrst ein rafeind í hvert svigrúm og sú sjötta parast.',
  },
];

/** The configuration a diagram stands for, written out: `1s² 2s² 2p²`. */
export const configText = (z: number): string => fullText(atomConfig(z));

/**
 * What a first wrong try is told: the rule the diagram breaks, never where. The count of
 * electrons placed is the student's own number, and the atom's is in the prompt.
 */
export function slipText(slip: Slip, filling: Filling): string {
  const placed = electronCount(filling);
  const noun = rafeindir(placed);
  switch (slip) {
    case 'fjoldi':
      return `Í myndinni þinni ${noun === 'rafeind' ? 'er' : 'eru'} ${placed} ${noun}. Hlutlaust atóm hefur jafnmargar rafeindir og róteindir, og sætistalan segir hve margar róteindirnar eru.`;
    case 'rod':
      return 'Fjöldi rafeinda er réttur, en þær eru ekki allar í þeim undirhvolfum sem fyllast fyrst. Aufbau-reglan: undirhvolf með lægri orku fyllist áður en rafeind fer í það næsta. Röðin er sú sama og í myndinni, frá 1s til 3d.';
    case 'hund':
      return 'Rétt margar rafeindir eru í hverju undirhvolfi, en einhvers staðar eru tvær paraðar þótt svigrúm í sama undirhvolfi sé tómt. Regla Hunds: rafeindir dreifast fyrst einar í öll svigrúm undirhvolfs áður en þær byrja að parast.';
  }
}

export const SVIGRUM_TITLE = 'Svigrúmsmyndir';

/** The practice's opening page: what a box and an arrow are, and the three rules. */
export const SVIGRUM_INTRO = {
  lead: 'Svigrúmsmynd sýnir rafeindaskipan atóms sem mynd. Hver kassi er eitt svigrúm og hver ör ein rafeind. Þú smellir á kassa til að setja í hann rafeind, smellir aftur til að para hana og einu sinni enn til að tæma kassann.',
  rules: [
    {
      name: 'Aufbau-reglan',
      text: 'Rafeindir fara í það undirhvolf sem hefur lægsta orku og er ekki fullt: 1s, 2s, 2p, 3s, 3p, 4s, 3d.',
    },
    {
      name: 'Einsetulögmál Paulis',
      text: 'Í hverju svigrúmi komast fyrir mest tvær rafeindir, og þá með gagnstæðan spuna: ein ör upp og ein niður.',
    },
    {
      name: 'Regla Hunds',
      text: 'Í undirhvolfi með mörg svigrúm fer fyrst ein rafeind í hvert þeirra. Þær parast ekki fyrr en öll hafa fengið eina.',
    },
  ],
} as const;
