import type { ChoiceItem } from '@shared/components/Sections';

import {
  bondName,
  canOpen,
  closed,
  waterLost,
  type Anomer,
  type Double,
  type Ring,
} from '../engine/sugar';
import { FRUCTOSE, GALACTOSE, GLUCOSE } from './sugars';

export const TVISYKRUR_TITLE = '3. Tvísykrur';

const ring = { glu: (a: Anomer) => closed(GLUCOSE, a), gal: (a: Anomer) => closed(GALACTOSE, a) };
const double = (name: string, first: Ring, second: Ring, to: number): Double => ({
  name,
  rings: [first, second],
  to,
});

export const MALTOSE = double('maltósi', ring.glu('α'), ring.glu('β'), 4);
export const LACTOSE = double('laktósi', ring.gal('β'), ring.glu('β'), 4);
export const CELLOBIOSE = double('sellóbíósi', ring.glu('β'), ring.glu('β'), 4);
export const ISOMALTOSE = double('ísómaltósi', ring.glu('α'), ring.glu('β'), 6);
export const GENTIOBIOSE = double('gentíóbíósi', ring.glu('β'), ring.glu('β'), 6);
export const SUCROSE = double('súkrósi', ring.glu('α'), closed(FRUCTOSE, 'β'), 2);
export const TREHALOSE = double('trehalósi', ring.glu('α'), ring.glu('α'), 1);

/** The bond as the student names it. */
export interface Bond {
  form: Anomer | null;
  carbons: string | null;
}
export const NO_BOND: Bond = { form: null, carbons: null };
export const BOND_ROWS = [
  { key: 'form', name: 'Form', options: ['α', 'β'] },
  { key: 'carbons', name: 'Kolefni', options: ['1,2', '1,4', '1,6'] },
] as const;

export interface BondItem {
  id: string;
  sugar: Double;
  why: string;
}
export const BOND_QUESTION = 'Hvað heitir tengið milli hringanna?';
export const BOND_HINT =
  'Byrjaðu á kolefni 1 í vinstri hringnum. Fer tengið upp eða niður þaðan? Teldu svo frá kolefni 1 í hægri hringnum, sem er lengst til hægri, og að tenginu.';
export const bondText = ({ form, carbons }: Bond): string => `${form}-${carbons}`;
export const bondRight = ({ sugar }: BondItem, entry: Bond): boolean =>
  bondText(entry) === bondName(sugar);
export function bondSlip({ sugar }: BondItem, entry: Bond): string {
  const formRight = entry.form === sugar.rings[0].anomer;
  const carbonsRight = bondName(sugar).endsWith(entry.carbons!);
  // The form has only one other answer, so that it is wrong is not said on its own.
  if (!carbonsRight)
    return formRight
      ? 'Teldu kolefnin í hægri hringnum aftur. Kolefni 1 er lengst til hægri og talið er réttsælis.'
      : 'Farðu yfir bæði formið og kolefnin. Byrjaðu á kolefni 1 í vinstri hringnum og fylgdu tenginu.';
  return 'Tölurnar passa. Fylgdu tenginu aftur frá kolefni 1 í vinstri hringnum.';
}

/** Which of the two rings can open again, on a drawing of two. */
export interface OpenItem {
  id: string;
  sugar: Double;
  why: string;
}
export const OPEN_QUESTION = 'Hvor hringurinn getur enn opnast?';
export const OPEN_OPTIONS = [
  { id: 'vinstri', text: 'Sá vinstri' },
  { id: 'haegri', text: 'Sá hægri' },
  { id: 'badir', text: 'Báðir' },
  { id: 'hvorugur', text: 'Hvorugur' },
] as const;
export type OpenAnswer = (typeof OPEN_OPTIONS)[number]['id'];
export const openAnswer = ({ sugar }: OpenItem): OpenAnswer =>
  canOpen(sugar) ? 'haegri' : 'hvorugur';
export const OPEN_HINT =
  'Finndu í hvorum hring kolefnið sem bar C=O. Það er við hliðina á súrefninu í hringnum. Hringurinn getur opnast ef þar er enn OH-hópur.';
export function openSlip(picked: OpenAnswer): string {
  if (picked === 'hvorugur')
    return 'Leitaðu að OH-hópi á kolefninu við hliðina á súrefninu í hvorum hring.';
  return 'Í hring sem þú valdir er tengið milli hringanna á kolefninu sem bar C=O. Þar er enginn OH-hópur lengur.';
}

export const TASTE = [
  { name: 'súkrósi', sweet: 1 },
  { name: 'glúkósi', sweet: 0.75 },
  { name: 'frúktósi', sweet: 1.75 },
] as const;

const RAFFINOSE_RINGS = 3;

export type DoubleItem =
  | ({ kind: 'bond' } & BondItem)
  | ({ kind: 'open' } & OpenItem)
  | { kind: 'choice'; id: string; sugar?: Double; taste?: boolean; choice: ChoiceItem };

export const DOUBLE_ITEMS: readonly DoubleItem[] = [
  {
    kind: 'bond',
    id: 'laktosi',
    sugar: LACTOSE,
    why: 'Tengið fer upp frá kolefni 1. Laktósi er sykran í mjólk.',
  },
  {
    kind: 'bond',
    id: 'isomaltosi',
    sugar: ISOMALTOSE,
    why: 'Kolefni 6 er ekki í hringnum sjálfum. Það er í CH₂-hópnum sem stendur upp úr honum.',
  },
  {
    kind: 'choice',
    id: 'klofinn',
    sugar: LACTOSE,
    choice: {
      id: 'klofinn',
      prompt: 'Vatn klýfur tengið í laktósa. Hvaða einsykrur verða til?',
      options: [
        {
          id: 'galglu',
          text: 'Galaktósi og glúkósi',
          why: 'Í vinstri hringnum vísar OH á kolefni 4 upp, svo að hann er galaktósi. Sá hægri er glúkósi.',
          correct: true,
        },
        {
          id: 'gluglu',
          text: 'Tveir glúkósar',
          why: 'Hringirnir eru ekki eins. Berðu saman kolefni 4 í þeim vinstri og í glúkósa.',
        },
        {
          id: 'glufru',
          text: 'Glúkósi og frúktósi',
          why: 'Í hring frúktósa eru fimm atóm. Hér eru sex atóm í báðum hringjum.',
        },
      ],
      hint: 'Í glúkósa vísar OH niður á kolefnum 2 og 4 en upp á kolefni 3. Berðu vinstri hringinn saman við það.',
    },
  },
  {
    kind: 'bond',
    id: 'sellobiosi',
    sugar: CELLOBIOSE,
    why: 'Báðir hringirnir eru glúkósi eins og í maltósa, en hér fer tengið upp frá kolefni 1.',
  },
  {
    kind: 'open',
    id: 'opnast',
    sugar: ISOMALTOSE,
    why: 'Í hægri hringnum er OH enn á kolefni 1. Hann getur opnast og því er ísómaltósi afoxandi sykra.',
  },
  {
    kind: 'open',
    id: 'sukrosi',
    sugar: SUCROSE,
    why: 'Tengið tekur bæði kolefni 1 í glúkósanum og kolefni 2 í frúktósanum. Þau báru C=O í keðjunum. Súkrósi er því ekki afoxandi sykra.',
  },
  {
    kind: 'choice',
    id: 'raffinosi',
    choice: {
      id: 'raffinosi',
      prompt:
        'Raffínósi er þrísykra. Í honum tengjast galaktósi, glúkósi og frúktósi í eina keðju. Hve margar vatnssameindir losna þegar hann verður til?',
      options: [1, waterLost(RAFFINOSE_RINGS), 3, 6].map((count) => ({
        id: String(count),
        text: String(count),
        why:
          count === waterLost(RAFFINOSE_RINGS)
            ? 'Tvö tengi þarf til að tengja þrjá hringi, og ein vatnssameind losnar við hvert.'
            : 'Teldu tengin milli hringanna. Ein vatnssameind losnar við hvert þeirra.',
        ...(count === waterLost(RAFFINOSE_RINGS) ? { correct: true } : {}),
      })),
      inOrder: true,
      hint: 'Ein vatnssameind losnar við hvert tengi sem myndast.',
    },
  },
  {
    kind: 'choice',
    id: 'saetleiki',
    taste: true,
    choice: {
      id: 'saetleiki',
      prompt:
        'Súkrósi er klofinn með vatni í jafnmarga glúkósa og frúktósa. Hvernig breytist bragðið?',
      options: [
        {
          id: 'saetara',
          text: 'Það verður sætara',
          why: 'Blandan er mitt á milli glúkósa og frúktósa, um 1,25, og það er meira en 1. Slík blanda er í hunangi.',
          correct: true,
        },
        {
          id: 'daufara',
          text: 'Það verður daufara',
          why: 'Glúkósi er ekki eins sætur og súkrósi, en helmingur blöndunnar er frúktósi.',
        },
        {
          id: 'eins',
          text: 'Það breytist ekki',
          why: 'Sætleikinn fer eftir sameindunum í lausninni, og þær eru aðrar en áður.',
        },
      ],
      hint: 'Reiknaðu hve sæt blanda er sem er til helminga glúkósi og frúktósi. Berðu hana saman við súkrósa.',
    },
  },
];
