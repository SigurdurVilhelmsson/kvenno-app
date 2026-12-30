import type { ChoiceItem } from '@shared/components/Sections';

import { closed, pointsUp, type Anomer, type Ring, type Sugar } from '../engine/sugar';
import * as sugars from './sugars';

export const HRINGUR_TITLE = '2. Sykrur í hring';

/** `β-D-galaktósi`: a ring's whole name. */
export const ringName = ({ anomer, series, name }: Ring): string => `${anomer}-${series}-${name}`;

/** A ring to build from its chain: which way each OH points. */
export interface BuildItem {
  id: string;
  sugar: Sugar;
  anomer: Anomer;
  why: string;
}
/** A ring that is drawn, and the chains it may have closed from. */
export interface SourceItem {
  id: string;
  sugar: Sugar;
  anomer: Anomer;
  others: readonly [Sugar, Sugar];
  why: string;
}
/** A ring that is drawn, to be named. */
export interface NameItem {
  id: string;
  ring: Ring;
  choice: ChoiceItem;
}

/** What the student has set: whether the OH points up, by carbon. */
export type Set_ = Readonly<Record<number, boolean>>;

/** The carbons of a ring that carry an OH, so those there is something to set on. */
export const settable = (ring: Ring): number[] =>
  ring.carbons.filter(({ up, down }) => up === 'OH' || down === 'OH').map(({ number }) => number);

export const targetOf = ({ sugar, anomer }: BuildItem): Ring => closed(sugar, anomer);

export const wrongWays = (item: BuildItem, set: Set_): number => {
  const ring = targetOf(item);
  return ring.carbons.filter(
    (carbon) =>
      settable(ring).includes(carbon.number) && set[carbon.number] !== pointsUp(carbon, 'OH')
  ).length;
};

export const buildQuestion = (item: BuildItem): string =>
  `Raðaðu OH-hópunum á hringinn svo að úr verði {${ringName(targetOf(item))}}.`;
export const BUILD_NOTE =
  'Ýttu á kolefni í hringnum til að láta OH-hópinn á því vísa upp. Ýttu aftur til að láta hann vísa niður.';
export const BUILD_HINT =
  'Það sem er til hægri í keðjunni vísar niður í hringnum. Nýi OH-hópurinn er á kolefninu sem bar C=O. Hann vísar niður í α og upp í β.';
export const buildSlip = (item: BuildItem, set: Set_): string =>
  `${wrongWays(item, set) === 1 ? 'Einn OH-hópur snýr öfugt.' : 'Fleiri en einn OH-hópur snýr öfugt.'} Berðu hvern þeirra saman við keðjuna og svo þann nýja við α og β.`;

const listed = (numbers: number[]) =>
  numbers.length < 2 ? numbers.join() : `${numbers.slice(0, -1).join(', ')} og ${numbers.at(-1)}`;
/** `OH vísar upp á kolefni 3 en niður á kolefnum 1, 2 og 4.` */
export function waysInWords(ring: Ring): string {
  const up = ring.carbons.filter((carbon) => pointsUp(carbon, 'OH')).map(({ number }) => number);
  const down = settable(ring).filter((number) => !up.includes(number));
  const parts = [
    up.length > 0 && `upp á ${up.length > 1 ? 'kolefnum' : 'kolefni'} ${listed(up)}`,
    down.length > 0 && `niður á ${down.length > 1 ? 'kolefnum' : 'kolefni'} ${listed(down)}`,
  ].filter(Boolean);
  return `OH vísar ${parts.join(' en ')}.`;
}

export const SOURCE_QUESTION = 'Hvaða keðja lokaðist í þennan hring?';
export const SOURCE_HINT =
  'Skoðaðu OH-hópana á kolefnum 2, 3 og 4 í hringnum. Þeir sem vísa niður voru til hægri í keðjunni. Kolefni 1 segir ekkert um keðjuna.';
export const SOURCE_SLIP =
  'Einn eða fleiri OH-hópar í þessari keðju passa ekki við hringinn. Farðu yfir kolefni 2, 3 og 4, eitt í einu.';

const FOUR = [
  { sugar: sugars.GLUCOSE, why: 'Í glúkósa vísar OH á kolefni 4 niður.' },
  { sugar: sugars.GALACTOSE, why: 'Í galaktósa vísar OH á kolefni 4 upp.' },
];
const FORMS = {
  α: 'Í α vísar nýi OH-hópurinn niður.',
  β: 'Í β vísar nýi OH-hópurinn upp.',
} as const;
const names = (of: readonly { sugar: Sugar; why: string }[], right: Ring): ChoiceItem['options'] =>
  of.flatMap(({ sugar, why }) =>
    (['α', 'β'] as const).map((anomer) => {
      const text = ringName(closed(sugar, anomer));
      return {
        id: text,
        text,
        why: `${why} ${FORMS[anomer]}`,
        ...(text === ringName(right) ? { correct: true } : {}),
      };
    })
  );

const GALACTOSE_RING = closed(sugars.GALACTOSE, 'β');
const FRUCTOSE_RING = closed(sugars.FRUCTOSE, 'β');

export const RING_ITEMS: readonly (BuildItem | SourceItem | NameItem)[] = [
  {
    id: 'nafn-galaktosi',
    ring: GALACTOSE_RING,
    choice: {
      id: 'nafn-galaktosi',
      prompt: 'Hvaða sykra er þetta?',
      options: names(FOUR, GALACTOSE_RING),
      inOrder: true,
      hint: 'Glúkósi og galaktósi eru eins nema á kolefni 4. Þar er OH til hægri í keðju glúkósa en til vinstri í keðju galaktósa.',
    },
  },
  {
    id: 'byggja-mannosi',
    sugar: sugars.MANNOSE,
    anomer: 'α',
    why: 'OH á kolefnum 2 og 3 er til vinstri í keðjunni og vísar því upp.',
  },
  {
    id: 'byggja-altrosi',
    sugar: sugars.ALTROSE,
    anomer: 'β',
    why: 'Í β vísar nýi OH-hópurinn upp, í sömu átt og CH₂OH.',
  },
  {
    id: 'kedja-gulosi',
    sugar: sugars.GULOSE,
    anomer: 'α',
    others: [sugars.GALACTOSE, sugars.ALLOSE],
    why: 'OH vísar niður á kolefnum 2 og 3 en upp á kolefni 4. Í keðjunni er það hægri, hægri, vinstri.',
  },
  {
    id: 'byggja-ribosi',
    sugar: sugars.RIBOSE,
    anomer: 'α',
    why: 'Í ríbósa lokar OH á kolefni 4 hringnum og í honum eru þá fimm atóm. Allir OH-hóparnir voru til hægri.',
  },
  {
    id: 'nafn-fruktosi',
    ring: FRUCTOSE_RING,
    choice: {
      id: 'nafn-fruktosi',
      prompt: 'Hvaða sykra er þetta?',
      options: names(
        [
          {
            sugar: sugars.RIBOSE,
            why: 'Í ríbósa er bara einn CH₂OH-hópur, því að hann er aldósi.',
          },
          {
            sugar: sugars.FRUCTOSE,
            why: 'Í frúktósa eru tveir CH₂OH-hópar, því að hann er ketósi.',
          },
        ],
        FRUCTOSE_RING
      ),
      inOrder: true,
      hint: 'Báðar sykrurnar loka fimm atóma hring. Önnur er ketósi og þá er CH₂OH-hópur líka á kolefninu sem bar C=O.',
    },
  },
  {
    id: 'kedja-talosi',
    sugar: sugars.TALOSE,
    anomer: 'β',
    others: [sugars.MANNOSE, sugars.IDOSE],
    why: 'OH vísar upp á kolefnum 2, 3 og 4, og í keðjunni eru hóparnir þá allir til vinstri.',
  },
  {
    id: 'byggja-fruktosi',
    sugar: sugars.FRUCTOSE,
    anomer: 'α',
    why: 'Á kolefni 2 eru bæði nýi OH-hópurinn og CH₂OH. Í α vísar OH niður og CH₂OH þá upp.',
  },
];
