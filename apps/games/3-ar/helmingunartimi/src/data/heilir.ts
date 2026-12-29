import type { PracticeItem } from '@shared/components';
import { printDecimal } from '@shared/utils';

import { halfLifeFrom, near, shareLeft, tHalf, timeTo } from '../engine/sundrun';

/**
 * 1. Helmingað í huganum: halving by hand, forwards and backwards, and what a half-life is
 * not: the sample does not lose half its weight, and nothing makes it go faster.
 */
export const HEILIR_TITLE = '1. Helmingað í huganum';

/** Rounded as the item gives it: 8,0 dagar. */
const JOD = 8;
const JOD_LEFT = 48 * shareLeft(32, JOD);
const FLUOR_HOURS = timeTo(1 / 16, tHalf('F-18')) / 60;
const NATRIUM = halfLifeFrom(10 / 80, 45);
export const FOSFOR_START = 60;
const FOSFOR = tHalf('P-32');
/** Two glasses, one with twice the half-life of the other. */
const TIMES_MORE = shareLeft(8, 4) / shareLeft(8, 2);

export const HEILIR_ITEMS: readonly PracticeItem[] = [
  {
    id: 'jod',
    kind: 'number',
    prompt: 'Hve mikið af joði-131 er eftir þegar {32 dagar} eru liðnir?',
    given: 'Í upphafi voru {48 mg}. Helmingunartíminn er {8,0 dagar}.',
    tolerance: 0,
    fields: [{ label: 'Eftir', unit: 'mg', answer: JOD_LEFT, percent: 1, digits: 1 }],
    slip: ([typed]) =>
      near(typed, 12)
        ? 'Hér er deilt með fjölda helmingunartíma. Hve mikið er eftir þegar einn þeirra er liðinn, og hve mikið þegar þeir eru tveir?'
        : near(typed, 48 - JOD_LEFT, 1)
          ? 'Þetta er það sem hefur sundrast. Spurt er hvað er eftir.'
          : 'Hve margir helmingunartímar eru þetta? Magnið helmingast einu sinni á hverjum þeirra.',
    worked: 'Þetta eru fjórir helmingunartímar: {48 → 24 → 12 → 6 → 3 mg}.',
  },
  {
    id: 'thrir',
    kind: 'choice',
    prompt: 'Hve stór hluti kjarnanna hefur sundrast þegar þrír helmingunartímar eru liðnir?',
    options: [
      {
        id: 'attundi',
        text: '1/8',
        why: 'Þetta er hlutinn sem er eftir. Hve mikið er þá farið?',
      },
      {
        id: 'sjo',
        text: '7/8',
        correct: true,
        why: 'Eftir er helmingurinn af helmingnum af helmingnum, 1/8. Hitt hefur sundrast.',
      },
      {
        id: 'thrir4',
        text: '3/4',
        why: 'Þetta á við eftir tvo helmingunartíma. Hvað gerist á þeim þriðja?',
      },
      {
        id: 'allir',
        text: 'Allir',
        why: 'Á hverjum helmingunartíma sundrast aðeins helmingurinn af því sem var eftir.',
      },
    ],
  },
  {
    id: 'fluor',
    kind: 'number',
    prompt: 'Hve margar klukkustundir líða þar til {1/16} af flúori-18 er eftir?',
    given: 'Helmingunartíminn er {110 mínútur}.',
    tolerance: 0,
    fields: [{ label: 'Tími', unit: 'klst.', answer: FLUOR_HOURS, percent: 2, digits: 1 }],
    slip: ([typed]) =>
      near(typed, FLUOR_HOURS * 60)
        ? 'Þetta er tíminn í mínútum. Spurt er um klukkustundir.'
        : near(typed, (16 * tHalf('F-18')) / 60)
          ? 'Hér er margfaldað með 16. Hve oft þarf að helminga til að fá 1/16?'
          : 'Teldu helmingunartímana: 1/2, 1/4 og þannig áfram niður í 1/16.',
    worked: `Það þarf að helminga fjórum sinnum: {4 · 110 = 440} mínútur, sem eru {${printDecimal(FLUOR_HOURS, 1)} klst.}`,
  },
  {
    id: 'natrium',
    kind: 'number',
    prompt: 'Hver er helmingunartími natríums-24?',
    given: 'Í upphafi voru {80 mg}. Eftir {45 klukkustundir} eru {10 mg} eftir.',
    tolerance: 0,
    fields: [{ label: 't½', unit: 'klst.', answer: NATRIUM, percent: 1, digits: 0 }],
    slip: ([typed]) =>
      near(typed, 45 / 8)
        ? 'Hér er deilt með 8. Hve oft hefur magnið helmingast þegar 80 verða að 10?'
        : near(typed, 45 / 2)
          ? 'Þá hefði magnið aðeins helmingast tvisvar. Hvað væri þá eftir?'
          : 'Finndu fyrst hve oft magnið hefur helmingast á þessum tíma.',
    worked:
      'Magnið hefur helmingast þrisvar: {80 → 40 → 20 → 10}. Það tók {45 klst.}, svo hver helmingun tók {15 klst.}',
  },
  {
    id: 'graf',
    kind: 'number',
    prompt: 'Lestu helmingunartíma fosfórs-32 af grafinu.',
    tolerance: 1.2,
    fields: [{ label: 't½', unit: 'dagar', answer: FOSFOR, digits: 0 }],
    slip: ([typed]) =>
      Math.abs(typed - 2 * FOSFOR) <= 2
        ? 'Á þessum tíma er fjórðungur eftir.'
        : typed > 2.5 * FOSFOR
          ? 'Þá er mun minna en helmingurinn eftir. Hve mörg grömm er helmingurinn?'
          : 'Hve mikið var í upphafi, og hvenær er helmingurinn af því eftir?',
    worked: 'Í upphafi voru {60 g}, og {30 g} eru eftir þegar rúmlega {14 dagar} eru liðnir.',
  },
  {
    id: 'massinn',
    kind: 'choice',
    prompt:
      'Í lokuðu íláti eru {10 g} af kóbalti-60. Hve mikið vegur það sem er í ílátinu eftir einn helmingunartíma?',
    hint: 'Hvað verður úr kóbaltkjarna sem sundrast með betasundrun?',
    options: [
      {
        id: 'fimm',
        text: 'Um {5 g}',
        why: 'Þetta er það sem er eftir af kóbaltinu. Hvert fóru hinir kjarnarnir?',
      },
      {
        id: 'ekkert',
        text: 'Nærri {0 g}',
        why: 'Eftir einn helmingunartíma er helmingurinn af kóbaltinu enn til.',
      },
      {
        id: 'tiu',
        text: 'Nærri {10 g}',
        correct: true,
        why: 'Helmingur kóbaltsins er orðinn að nikkeli-60, sem er enn í ílátinu. Betaeindirnar sem fóru hafa nær engan massa.',
      },
      {
        id: 'sjo',
        text: 'Um {7,5 g}',
        why: 'Hér er gert ráð fyrir að eitthvað af massanum hverfi. Hvað fer úr kjarnanum við betasundrun?',
      },
    ],
  },
  {
    id: 'urgangur',
    kind: 'choice',
    prompt:
      'Geislavirkur úrgangur er brenndur við mikinn hita. Hvað verður um helmingunartíma hans?',
    options: [
      {
        id: 'hiti',
        text: 'Hann styttist, því hiti flýtir hvörfum',
        why: 'Hiti flýtir efnahvörfum, en þar breytast aðeins rafeindirnar. Kemst hitinn að kjarnanum?',
      },
      {
        id: 'minna',
        text: 'Hann styttist, því úrgangurinn er minni',
        why: 'Geislavirku kjarnarnir eyðast ekki í eldi, heldur eru þeir í öskunni og reyknum. Er hver þeirra þá líklegri til að sundrast?',
      },
      {
        id: 'binda',
        text: 'Hann lengist, því ný efnasambönd verða til',
        why: 'Efnatengi verða til úr rafeindum. Er kjarninn annar í einu efnasambandi en öðru?',
      },
      {
        id: 'ekkert',
        text: 'Hann breytist ekki',
        correct: true,
        why: 'Sundrunin verður í kjarnanum, og þar breytir umhverfið engu. Geislavirkan úrgang þarf að geyma þar til hann hefur sundrast.',
      },
    ],
  },
  {
    id: 'tvoglos',
    kind: 'number',
    prompt: 'Hve mörgum sinnum meira er eftir af efni B en efni A þegar {8 klst.} eru liðnar?',
    given:
      'Í upphafi er jafnmikið af báðum. Helmingunartími A er {2 klst.} og helmingunartími B er {4 klst.}',
    tolerance: 0,
    fields: [{ label: 'B/A', answer: TIMES_MORE }],
    slip: ([typed]) =>
      typed === 2
        ? 'Þetta er hlutfall helmingunartímanna. Hve oft helmingast hvort efni á þessum tíma?'
        : typed === 1 / TIMES_MORE
          ? 'Þetta er hlutfallið á hinn veginn, A á móti B.'
          : 'Reiknaðu fyrst hve stór hluti er eftir af hvoru efni.',
    worked:
      'A helmingast fjórum sinnum og {1/16} er eftir. B helmingast tvisvar og {1/4} er eftir, sem er fjórum sinnum meira.',
  },
];

/** The page before the practice: how much of 64 nuclei is left. */
export const SQUARES = [0, 1, 2, 3].map((n) => ({
  n,
  left: 64 / 2 ** n,
  share: ['Allt', '1/2', '1/4', '1/8'][n],
}));
