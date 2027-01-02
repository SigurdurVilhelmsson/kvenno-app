import type { ItemChoice, PracticeItem } from '@shared/components';
import { formatDecimal, formatScientific } from '@shared/utils';

import { WEAK_ACIDS, type WeakAcid } from './acids';

/**
 * Raðaðu sýrum eftir Ka: what the size of Ka says before anything is calculated (Siggi,
 * 2027-01-01, since the course's tests ask it and no section did). The constants are the game's own
 * and every order is worked out from them.
 */
export const RODUN_TITLE = 'Raðaðu sýrum eftir Ka';
export const RODUN_CARD =
  'Hvað segir Ka um styrk sýru, pH og samoka basann? Næstum engir útreikningar.';

const acid = (id: string): WeakAcid => WEAK_ACIDS.find((one) => one.id === id)!;
const ka = (one: WeakAcid) => formatScientific(one.ka, 2);
const table = (acids: readonly WeakAcid[]) =>
  acids.map((one) => `{${one.formula}: Ka = ${ka(one)}}`).join('\n');
const byStrength = (acids: readonly WeakAcid[]) => [...acids].sort((a, b) => b.ka - a.ka);

const choices = (
  acids: readonly WeakAcid[],
  right: WeakAcid,
  text: (one: WeakAcid) => string,
  why: string,
  wrong: (one: WeakAcid) => string
): ItemChoice[] =>
  acids.map((one) => ({
    id: one.id,
    text: text(one),
    ...(one === right ? { correct: true, why } : { why: wrong(one) }),
  }));

/** Three acids put in order, the weakest first. */
const orderItem = (id: string, ids: readonly string[]): PracticeItem => {
  const acids = ids.map(acid);
  const order = byStrength(acids)
    .reverse()
    .map(({ formula }) => formula);
  return {
    id,
    kind: 'order',
    prompt: 'Raðaðu sýrunum eftir styrk.',
    given: table(acids),
    hint: 'Berðu fyrst saman veldisvísana. Hvor talan er stærri, 10⁻⁴ eða 10⁻⁵?',
    first: 'veikustu sýruna',
    last: 'þá sterkustu',
    things: acids.map(({ formula }) => formula),
    order,
    slip: (picked) =>
      picked.every((thing, i) => thing === order[order.length - 1 - i])
        ? 'Röðin er öfug. Hvort klofnar sýra meira eða minna þegar Ka er hátt?'
        : 'Gáðu að veldisvísunum. Talan með veldisvísinum −4 er stærri en sú með −5.',
    worked:
      'Því hærra sem Ka er, því meira klofnar sýran og því sterkari er hún. Veldisvísirinn ræður fyrst, og ef hann er eins ræður talan fyrir framan.',
  };
};

/** Which of them gives the lowest or the highest pH at the same concentration. */
const phItem = (id: string, ids: readonly string[], lowest: boolean): PracticeItem => {
  const acids = ids.map(acid);
  const sorted = byStrength(acids);
  const right = lowest ? sorted[0] : sorted[sorted.length - 1];
  return {
    id,
    kind: 'choice',
    prompt: `Lausnirnar eru allar 0,10 M. Í hverri þeirra er pH ${lowest ? 'lægst' : 'hæst'}?`,
    given: table(acids),
    hint: 'Hvor lausnin er með meira af H⁺, sú með hærra eða lægra Ka?',
    options: choices(
      acids,
      right,
      ({ formula }) => formula,
      `Ka er ${lowest ? 'hæst' : 'lægst'}, svo ${lowest ? 'mest' : 'minnst'} er af H⁺ í lausninni. pH er ${lowest ? 'lægst' : 'hæst'} þar sem ${lowest ? 'mest' : 'minnst'} er af H⁺.`,
      ({ formula }) =>
        `Er Ka hjá ${formula} ${lowest ? 'hæst' : 'lægst'} af þeim sem eru gefin? Mundu að pH lækkar þegar H⁺ fjölgar.`
    ),
  };
};

/** The conjugate base goes the other way. */
const baseItem = (id: string, ids: readonly string[]): PracticeItem => {
  const acids = ids.map(acid);
  const sorted = byStrength(acids);
  const right = sorted[sorted.length - 1];
  return {
    id,
    kind: 'choice',
    prompt: 'Hver þessara jóna er sterkasti basinn?',
    given: table(acids),
    hint: 'Jónirnar eru samoka basar sýranna. {Ka · Kb = Kw} er sama talan fyrir öll pörin.',
    options: choices(
      acids,
      right,
      ({ conjugateBase }) => conjugateBase,
      `Hún er samoka basi veikustu sýrunnar. Kw er fast, svo Kb er hæst þar sem Ka er lægst.`,
      (one) =>
        one === sorted[0]
          ? 'Þetta er samoka basi sterkustu sýrunnar. Heldur sterk sýra fast í H⁺?'
          : 'Ein sýranna er veikari en þessi. Hvernig er þá samoka basi hennar?'
    ),
  };
};

/** pKa in place of Ka: the scale is turned over. */
const pkaItem = (id: string, ids: readonly string[]): PracticeItem => {
  const acids = ids.map(acid);
  const right = byStrength(acids)[0];
  const pka = (one: WeakAcid) => formatDecimal(-Math.log10(one.ka), 2);
  return {
    id,
    kind: 'choice',
    prompt: 'Hver þessara sýra er sterkust?',
    given: acids.map((one) => `{${one.formula}: pKa = ${pka(one)}}`).join('\n'),
    hint: 'pKa = −log Ka. Hvað verður um pKa þegar Ka hækkar?',
    options: choices(
      acids,
      right,
      ({ formula }) => formula,
      'pKa er lægst. Formerkið í skilgreiningunni snýr kvarðanum við, svo lágt pKa þýðir hátt Ka.',
      () => 'pKa er ekki Ka. Hækkar pKa eða lækkar þegar sýran er sterkari?'
    ),
  };
};

/** Read backwards: the measured pH says which acid has the larger Ka. */
const measuredItem = (id: string, values: readonly number[]): PracticeItem => {
  const lowest = Math.min(...values);
  const names = ['HX', 'HY', 'HZ'];
  return {
    id,
    kind: 'choice',
    prompt:
      'Þrjár einvirkar sýrur eru leystar upp í vatni, allar 0,20 M. Hver þeirra hefur hæst Ka?',
    given: values.map((value, i) => `{${names[i]}: pH = ${formatDecimal(value, 2)}}`).join('\n'),
    hint: 'Styrkurinn er sá sami í öllum lausnunum. Hvað segir pH þá um hve mikið klofnaði?',
    options: values.map((value, i) => ({
      id: names[i],
      text: names[i],
      ...(value === lowest
        ? {
            correct: true,
            why: 'pH er lægst, svo mest er af H⁺. Styrkurinn var sá sami, svo þessi sýra klofnar mest og hefur hæst Ka.',
          }
        : { why: 'Í hverri lausnanna er mest af H⁺? Þar klofnaði sýran mest.' }),
    })),
  };
};

/** Strong is not the same as concentrated. */
const STYRKUR: PracticeItem = {
  id: 'rodun-styrkur',
  kind: 'choice',
  prompt: 'Nemandi þynnir ediksýru úr 1,0 M í 0,010 M. Hvað verður um Ka?',
  hint: 'Hvað þarf að breytast til að jafnvægisfasti breytist?',
  options: [
    {
      id: 'sama',
      text: 'Ka breytist ekki',
      correct: true,
      why: 'Ka fer aðeins eftir sýrunni og hitastiginu. Stærri hluti sýrunnar klofnar í þynnri lausn, en fastinn er sá sami.',
    },
    {
      id: 'laekkar',
      text: 'Ka lækkar, því sýran verður veikari',
      why: 'Lausnin er þynnri. Er það sama og að sýran sé veikari?',
    },
    {
      id: 'haekkar',
      text: 'Ka hækkar, því stærri hluti klofnar',
      why: 'Klofnunarhlutfallið hækkar, það er rétt. En er það sama og Ka?',
    },
  ],
};
const STYRKUR_2: PracticeItem = {
  id: 'rodun-styrkur-2',
  kind: 'choice',
  prompt: 'Í 0,0010 M saltsýru er pH 3,0 og í 0,10 M ediksýru er pH 2,9. Hvor sýran er sterkari?',
  hint: 'Hve stór hluti af hvorri sýru hefur klofnað?',
  options: [
    {
      id: 'hcl',
      text: 'Saltsýra, því hún klofnar öll',
      correct: true,
      why: 'Styrkur sýru segir hve stór hluti klofnar. Saltsýran klofnar öll en ediksýran aðeins um 1 %. Það er bara miklu meira af ediksýrunni.',
    },
    {
      id: 'edik',
      text: 'Ediksýra, því pH er lægra',
      why: 'Lausnirnar eru misþéttar: önnur er 0,10 M en hin 0,0010 M. Hve stór hluti klofnaði í hvorri?',
    },
    {
      id: 'jafnar',
      text: 'Þær eru jafn sterkar, því pH er næstum eins',
      why: 'pH segir hve mikið er af H⁺. Hve mikið þurfti af hvorri sýru til þess?',
    },
  ],
};

const withAnother = (first: PracticeItem, ...versions: PracticeItem[]): PracticeItem => ({
  ...first,
  versions,
});

export const RODUN_ITEMS: readonly PracticeItem[] = [
  withAnother(
    orderItem('rodun-1', ['ediksyra', 'flussyra', 'fenol']),
    orderItem('rodun-1b', ['vetnissyanid', 'maurasyra', 'propansyra'])
  ),
  withAnother(
    phItem('rodun-2', ['propansyra', 'saltpeturssyrlingur', 'vetnissyanid'], true),
    phItem('rodun-2b', ['flussyra', 'ediksyra', 'fenol'], false)
  ),
  withAnother(STYRKUR, STYRKUR_2),
  withAnother(
    baseItem('rodun-4', ['flussyra', 'vetnissyanid', 'ediksyra']),
    baseItem('rodun-4b', ['maurasyra', 'propansyra', 'fenol'])
  ),
  withAnother(
    pkaItem('rodun-5', ['maurasyra', 'fenol', 'propansyra']),
    pkaItem('rodun-5b', ['ediksyra', 'vetnissyanid', 'saltpeturssyrlingur'])
  ),
  withAnother(
    measuredItem('rodun-6', [3.12, 2.05, 4.9]),
    measuredItem('rodun-6b', [5.31, 3.48, 2.67])
  ),
];
