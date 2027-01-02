import type { OrderItem, PracticeItem } from '@shared/components';
import { printDecimal } from '@shared/utils';

import {
  decayConstant,
  halfLifeFrom,
  halfLifeOf,
  near,
  shareLeft,
  tHalf,
  timeTo,
} from '../engine/sundrun';

/**
 * 2. Reiknað með sundrunarstuðli: k = 0,693/t½ and ln(N/N₀) = −kt, solved for each of the four
 * quantities in it. The letter is k, as in the class's book and its test and in Hvarfhraði. The
 * Icelandic book writes λ, and the page before the practice says so.
 */
export const STUDULL_TITLE = '2. Reiknað með sundrunarstuðli';

const K_SR = decayConstant(tHalf('Sr-90'));
/** The constant as it is given: three figures. */
const K_PB = 0.0654;
const T_PB = halfLifeOf(K_PB);
const NA_LEFT = 25 * shareLeft(20, tHalf('Na-24'));
const CO_PERCENT = 100 * shareLeft(8, tHalf('Co-60'));
const JOD_DAYS = timeTo(0.05, tHalf('I-131'));
const BI = { before: 640, after: 228, minutes: 90 };
const BI_HALF = halfLifeFrom(BI.after / BI.before, BI.minutes);

const K_ORDER = ['Ra-226', 'Co-60', 'P-32', 'I-131'] as const;
const orderSlip: OrderItem['slip'] = (typed) =>
  typed.every((name, i) => name === [...K_ORDER].reverse()[i])
    ? 'Þetta er röðin eftir helmingunartíma. Er k hátt eða lágt hjá efni sem sundrast hratt?'
    : 'Berðu helmingunartímana saman. Er k hátt eða lágt þegar helmingunartíminn er stuttur?';

export const STUDULL_ITEMS: readonly PracticeItem[] = [
  {
    id: 'k-sr',
    kind: 'number',
    prompt: 'Hver er sundrunarstuðull strontíums-90?',
    given: `Helmingunartíminn er {${tHalf('Sr-90')} ár}.`,
    tolerance: 0,
    fields: [{ label: 'k', unit: 'ár⁻¹', answer: K_SR, percent: 2, digits: 4 }],
    slip: ([typed]) =>
      near(typed, 1 / tHalf('Sr-90'))
        ? 'Hér er 1 deilt með helmingunartímanum. Hvaða tala stendur í teljaranum?'
        : near(typed, Math.LN2 * tHalf('Sr-90'))
          ? 'Hér er margfaldað með helmingunartímanum. Hvort á k að vera hátt eða lágt þegar hann er langur?'
          : 'Notaðu jöfnuna k = 0,693/t½.',
    worked: `{k = 0,693 / 29 ár = ${printDecimal(K_SR, 4)} ár⁻¹}. Um 2,4 % af strontíuminu sundrast á hverju ári.`,
  },
  {
    id: 'rod-k',
    kind: 'order',
    prompt: 'Raðaðu efnunum eftir sundrunarstuðlinum k.',
    given:
      'Helmingunartími: I-131 {8,0 dagar}, Ra-226 {1600 ár}, P-32 {14,3 dagar}, Co-60 {5,3 ár}',
    first: 'efnið með lægsta stuðulinn',
    last: 'það með þann hæsta',
    things: ['I-131', 'Ra-226', 'P-32', 'Co-60'],
    order: K_ORDER,
    slip: orderSlip,
    worked:
      'Stuðullinn er 0,693 deilt með helmingunartímanum. Efnið sem sundrast hraðast hefur því hæsta stuðulinn.',
  },
  {
    id: 't-pb',
    kind: 'number',
    prompt: 'Hver er helmingunartími blýs-212?',
    given: '{k = 0,0654 klst⁻¹}',
    tolerance: 0,
    fields: [{ label: 't½', unit: 'klst.', answer: T_PB, percent: 2, digits: 1 }],
    slip: ([typed]) =>
      near(typed, 1 / K_PB)
        ? 'Hér er 1 deilt með k. Það vantar eina tölu úr jöfnunni.'
        : near(typed, Math.LN2 * K_PB)
          ? 'Hér er margfaldað með k. Leystu jöfnuna fyrir t½.'
          : 'Leystu jöfnuna k = 0,693/t½ fyrir t½.',
    worked: `{t½ = 0,693 / 0,0654 klst⁻¹ = ${printDecimal(T_PB, 1)} klst.}`,
  },
  {
    id: 'eftir-na',
    kind: 'number',
    prompt: 'Hve mikið af natríumi-24 er eftir þegar {20 klst.} eru liðnar?',
    given: 'Í upphafi voru {25,0 µg}. Helmingunartíminn er {15,0 klst.}',
    hint: 'Finndu k og svo {N/N₀}. Það fæst úr −kt með eˣ á reiknivélinni.',
    tolerance: 0,
    fields: [{ label: 'N', unit: 'µg', answer: NA_LEFT, percent: 2, digits: 1 }],
    slip: ([typed]) =>
      near(typed, 25 - NA_LEFT)
        ? 'Þetta er það sem hefur sundrast. Spurt er hvað er eftir.'
        : near(typed, 25 * (1 - 20 / 30))
          ? 'Hér er reiknað með að jafnmikið sundrist á hverri klukkustund. Hverfur jafnmikið þegar minna er eftir?'
          : near(typed, NA_LEFT / 25)
            ? 'Þetta er hlutfallið sem er eftir. Hve mikið var í upphafi?'
            : 'Reiknaðu fyrst k og margfaldaðu með tímanum. Þá er ln(N/N₀) = −kt.',
    worked: `{k = 0,0462 klst⁻¹} og {kt = 0,924}, svo {N/N₀ = e^(−0,924) = 0,397}. Eftir eru {0,397 · 25,0 = ${printDecimal(NA_LEFT, 1)} µg}.`,
  },
  {
    id: 'kobalt',
    kind: 'number',
    prompt: 'Hve mörg prósent af kóbalti-60 eru eftir þegar {8,00 ár} eru liðin?',
    given: `Helmingunartíminn er {${printDecimal(tHalf('Co-60'))} ár}.`,
    tolerance: 0,
    fields: [{ label: 'Eftir', unit: '%', answer: CO_PERCENT, percent: 2, digits: 1 }],
    slip: ([typed]) =>
      near(typed, 100 - CO_PERCENT)
        ? 'Þetta er það sem hefur sundrast. Spurt er hvað er eftir.'
        : near(typed, CO_PERCENT / 100)
          ? 'Þetta er hlutfallið. Skrifaðu það í prósentum.'
          : 'Reiknaðu fyrst k og svo −kt. Það er ln af hlutfallinu sem er eftir.',
    worked: `{k = 0,1315 ár⁻¹} og {kt = 1,052}, svo {N/N₀ = e^(−1,052) = 0,349}. Það eru {${printDecimal(CO_PERCENT, 1)} %}.`,
  },
  {
    id: 'timi-jod',
    kind: 'number',
    prompt: 'Hve margir dagar líða þar til aðeins {5,0 %} af joði-131 eru eftir?',
    given: `Helmingunartíminn er {${printDecimal(tHalf('I-131'))} dagar}.`,
    tolerance: 0,
    fields: [{ label: 't', unit: 'dagar', answer: JOD_DAYS, percent: 2, digits: 1 }],
    slip: ([typed]) =>
      near(typed, timeTo(0.95, tHalf('I-131')))
        ? 'Þetta er tíminn þar til 5 % hafa sundrast. Hve mikið á að vera eftir?'
        : near(typed, JOD_DAYS / Math.LN10)
          ? 'Hér er notað log, en í jöfnunni er náttúrlegi logrinn, ln.'
          : near(typed, JOD_DAYS * Math.LN2, 1)
            ? 'Það vantar 0,693 í reikninginn á k.'
            : typed < 0
              ? 'Tíminn getur ekki verið neikvæður. Hvernig er formerkið á ln af tölu sem er minni en 1?'
              : 'Hlutfallið N/N₀ er 0,050. Leystu jöfnuna fyrir t.',
    worked: `{k = 0,0862} á dag og {ln 0,050 = −3,00}, svo {t = 3,00 / 0,0862 = ${printDecimal(JOD_DAYS, 1)} dagar}.`,
  },
  {
    id: 't-bi',
    kind: 'number',
    prompt: 'Hver er helmingunartími bismúts-212?',
    given: `Sýni sendir frá sér {${BI.before} eindir} á sekúndu. Þegar {${BI.minutes} mínútur} eru liðnar eru þær {${BI.after}} á sekúndu.`,
    hint: 'Fjöldi einda á sekúndu er í réttu hlutfalli við N. Finndu k fyrst.',
    tolerance: 0,
    fields: [{ label: 't½', unit: 'mín', answer: BI_HALF, percent: 2, digits: 1 }],
    slip: ([typed]) =>
      near(typed, -BI_HALF)
        ? 'Tíminn getur ekki verið neikvæður. Hvort er deilt með því sem var í upphafi eða því sem er eftir?'
        : near(typed, (BI.minutes * BI.before) / (2 * (BI.before - BI.after)))
          ? 'Hér er reiknað með að jafnmikið sundrist á hverri mínútu. Hverfur jafnmikið þegar minna er eftir?'
          : near(typed, BI_HALF / Math.LN10) || near(typed, BI_HALF * Math.LN10)
            ? 'Hér er notað log, en í jöfnunni er náttúrlegi logrinn, ln.'
            : 'Finndu fyrst ln af hlutfallinu sem er eftir. Það er −kt og úr k fæst helmingunartíminn.',
    worked: `{ln(228/640) = −1,032}, svo {k = 1,032 / 90 = 0,01147 mín⁻¹} og {t½ = 0,693 / 0,01147 = ${printDecimal(BI_HALF, 1)} mín}.`,
  },
  {
    id: 'villan',
    kind: 'choice',
    prompt:
      'Nemandi reiknar út að {91 %} af natríumi-24 séu eftir þegar tveir dagar eru liðnir. Hvar er villan?',
    given:
      '{t½ = 15,0 klst.}, {k = 0,0462 klst⁻¹}\n{ln(N/N₀) = −0,0462 · 2 = −0,0924}\n{N/N₀ = 0,91}',
    options: [
      {
        id: 'k',
        text: 'Sundrunarstuðullinn er rangt reiknaður',
        why: 'Deildu 0,693 með 15,0. Stemmir það ekki?',
      },
      {
        id: 'formerki',
        text: 'Formerkið á −kt er öfugt',
        why: 'Ef formerkið væri plús yrði meira eftir en var í upphafi.',
      },
      {
        id: 'eining',
        text: 'Tíminn er í dögum en k á klukkustund',
        correct: true,
        why: 'Tveir dagar eru 48 klukkustundir, svo kt er 2,22 og aðeins 11 % eru eftir. Tíminn og k þurfa að vera í sömu einingu.',
      },
      {
        id: 'fall',
        text: 'Í síðustu línunni á að nota ln en ekki eˣ',
        why: 'Þegar ln af tölu er þekkt fæst talan sjálf með eˣ. Var það ekki gert?',
      },
    ],
  },
];

/** The example on the page before the practice, one line at a time. */
const K_RN = decayConstant(tHalf('Rn-222'));
export const RN_LEFT = shareLeft(10, tHalf('Rn-222'));
export const STEPS: readonly { name: string; working: string }[] = [
  {
    name: 'Sundrunarstuðullinn',
    working: `{k = 0,693 / 3,82} = {${printDecimal(K_RN, 3)} á dag}`,
  },
  {
    name: 'Logrinn af hlutfallinu',
    working: `{ln(N/N₀) = −${printDecimal(K_RN, 3)} · 10} = {−${printDecimal(K_RN * 10, 2)}}`,
  },
  {
    name: 'Hlutfallið sem er eftir',
    working: `{N/N₀ = e^(−${printDecimal(K_RN * 10, 2)}) = ${printDecimal(RN_LEFT, 2)}}`,
  },
];
