import { inVersions, type OrderItem, type PracticeItem } from '@shared/components';
import type { Couple } from '@shared/data/electrode-potentials';
import { E, volts } from '@shared/engine/potentials';
import { printDecimal } from '@shared/utils';

/**
 * 3. Oxarar og afoxarar: the table of E° read both ways. The strongest oxari is the one that
 * takes up electrons most readily, at the top on the left; the strongest afoxari gives them away
 * most readily, at the bottom on the right.
 */
export const OXARAR_TITLE = '3. Oxarar og afoxarar';

/** On the page before the practice. */
export const TAUGHT: readonly Couple[] = [
  'Cl2/Cl-',
  'Ag+/Ag',
  'Fe3+/Fe2+',
  'Cu2+/Cu',
  'H+/H2',
  'Ni2+/Ni',
  'Zn2+/Zn',
  'Al3+/Al',
];

/** Which rows stand beside each task. */
export const ROWS: Readonly<Record<string, readonly Couple[]>> = {
  'oxarar-rod': ['Zn2+/Zn', 'Br2/Br-', 'Pb2+/Pb', 'Ag+/Ag'],
  'afoxarar-rod': ['Cu2+/Cu', 'Mg2+/Mg', 'Sn2+/Sn', 'Fe3+/Fe2+'],
  nikkel: ['Ag+/Ag', 'Cu2+/Cu', 'Sn2+/Sn', 'Ni2+/Ni', 'Fe2+/Fe', 'Zn2+/Zn', 'Mg2+/Mg'],
  jodid: ['Cl2/Cl-', 'Br2/Br-', 'Fe3+/Fe2+', 'I2/I-', 'Sn4+/Sn2+', 'H+/H2', 'Ni2+/Ni'],
  'ag-zn': ['Ag+/Ag', 'Zn2+/Zn'],
  'cl-fe': ['Cl2/Cl-', 'Fe3+/Fe2+'],
  tvofalda: ['Ag+/Ag', 'Cu2+/Cu'],
  syrur: ['NO3-/NO', 'Cu2+/Cu', 'H+/H2'],
};

/** The oxari of a couple as its half-reaction writes it, and the afoxari. */
const OXARI = { Zn: 'Zn²⁺', Br: 'Br₂', Pb: 'Pb²⁺', Ag: 'Ag⁺' } as const;
const OX_COUPLE = { Zn: 'Zn2+/Zn', Br: 'Br2/Br-', Pb: 'Pb2+/Pb', Ag: 'Ag+/Ag' } as const;
const RED_COUPLE = {
  Cu: 'Cu2+/Cu',
  Mg: 'Mg2+/Mg',
  Sn: 'Sn2+/Sn',
  'Fe²⁺': 'Fe3+/Fe2+',
} as const satisfies Record<string, Couple>;

const keys = <T extends object>(of: T) => Object.keys(of) as (keyof T & string)[];
/** Weakest first. */
export const OXARI_ORDER = keys(OX_COUPLE)
  .sort((a, b) => E(OX_COUPLE[a]) - E(OX_COUPLE[b]))
  .map((name) => OXARI[name]);
export const AFOXARI_ORDER = keys(RED_COUPLE).sort((a, b) => E(RED_COUPLE[b]) - E(RED_COUPLE[a]));

const orderSlip =
  (order: readonly string[], turned: string, one: string): OrderItem['slip'] =>
  (typed) =>
    typed.every((thing, i) => thing === order[order.length - 1 - i]) ? turned : one;

const e = (couple: Couple) => volts(E(couple));

export const OXARAR_ITEMS: readonly PracticeItem[] = [
  {
    id: 'oxarar-rod',
    kind: 'order',
    prompt: 'Raðaðu efnunum eftir því hve sterkir oxarar þau eru.',
    hint: 'Oxari tekur við rafeindum. Hann stendur vinstra megin við örina í töflunni.',
    first: 'veikasta oxarann',
    last: 'þann sterkasta',
    things: ['Pb²⁺', 'Br₂', 'Zn²⁺', 'Ag⁺'],
    order: OXARI_ORDER,
    slip: orderSlip(
      OXARI_ORDER,
      'Röðin er öfug. Hvort þýðir hátt E° að efnið taki fúslega við rafeindum eða láti þær af hendi?',
      'Berðu saman E° tveggja og tveggja. Því hærra sem það er, þeim mun frekar tekur efnið við rafeindum.'
    ),
    worked: `E° hækkar úr {${e('Zn2+/Zn')}} í {${e('Br2/Br-')}}. Bróm tekur því fúslegast við rafeindum og er sterkasti oxarinn.`,
  },
  {
    id: 'afoxarar-rod',
    kind: 'order',
    prompt: 'Raðaðu efnunum eftir því hve sterkir afoxarar þau eru.',
    hint: 'Afoxari lætur rafeindir af hendi. Hann stendur hægra megin við örina í töflunni.',
    first: 'veikasta afoxarann',
    last: 'þann sterkasta',
    things: ['Cu', 'Mg', 'Fe²⁺', 'Sn'],
    order: AFOXARI_ORDER,
    slip: orderSlip(
      AFOXARI_ORDER,
      'Röðin er öfug. Hvort lætur efni með hátt eða lágt E° rafeindir frekar af hendi?',
      'Berðu saman E° tveggja og tveggja. Því lægra sem það er, þeim mun frekar lætur efnið rafeindir af hendi.'
    ),
    worked: `Lægsta E° er {${e('Mg2+/Mg')}}, svo magnesíum lætur rafeindir fúslegast af hendi. Fe²⁺ hefur hæsta E° og er veikasti afoxarinn.`,
  },
  {
    id: 'nikkel',
    kind: 'several',
    prompt: 'Hvaða málmar geta afoxað Ni²⁺ í Ni?',
    hint: 'Málmurinn þarf að vera sterkari afoxari en nikkel.',
    options: [
      { id: 'mg', text: 'Mg', correct: true, why: 'E° er lægra en fyrir nikkel.' },
      { id: 'zn', text: 'Zn', correct: true, why: 'E° er lægra en fyrir nikkel.' },
      { id: 'fe', text: 'Fe', correct: true, why: 'E° er lægra en fyrir nikkel.' },
      {
        id: 'sn',
        text: 'Sn',
        why: `Tin getur það ekki. Berðu {${e('Sn2+/Sn')}} saman við {${e('Ni2+/Ni')}}: hvort raftroðið yrði anóða?`,
      },
      {
        id: 'cu',
        text: 'Cu',
        why: `Kopar getur það ekki. E° hans er {${e('Cu2+/Cu')}}, svo hann heldur fastar í rafeindirnar en nikkel.`,
      },
      {
        id: 'ag',
        text: 'Ag',
        why: `Silfur getur það ekki. E° þess er {${e('Ag+/Ag')}}, svo það heldur fastar í rafeindirnar en nikkel.`,
      },
    ],
    missing: 'Þetta er rétt svo langt sem það nær, en fleiri málmar geta þetta.',
    worked: `Þeir málmar sem hafa lægra E° en {${e('Ni2+/Ni')}} gefa Ni²⁺ rafeindir af sjálfu sér.`,
  },
  {
    id: 'jodid',
    kind: 'several',
    prompt: 'Hvaða efni geta oxað I⁻ í I₂?',
    hint: 'Efnið þarf að taka fúslegar við rafeindum en I₂ gerir.',
    options: [
      { id: 'cl', text: 'Cl₂', correct: true, why: 'E° er hærra en fyrir I₂.' },
      { id: 'br', text: 'Br₂', correct: true, why: 'E° er hærra en fyrir I₂.' },
      { id: 'fe', text: 'Fe³⁺', correct: true, why: 'E° er hærra en fyrir I₂.' },
      {
        id: 'sn',
        text: 'Sn⁴⁺',
        why: `Sn⁴⁺ getur það ekki. E° þess er {${e('Sn4+/Sn2+')}}, lægra en fyrir I₂.`,
      },
      {
        id: 'h',
        text: 'H⁺',
        why: `H⁺ getur það ekki. E° þess er {${e('H+/H2')}}, lægra en fyrir I₂.`,
      },
      {
        id: 'ni',
        text: 'Ni²⁺',
        why: `Ni²⁺ getur það ekki. E° þess er {${e('Ni2+/Ni')}}, lægra en fyrir I₂.`,
      },
    ],
    missing: 'Þetta er rétt svo langt sem það nær, en fleiri efni geta þetta.',
    worked: `Þau efni sem hafa hærra E° en {${e('I2/I-')}} taka rafeindir af I⁻ af sjálfu sér.`,
  },
  inVersions<{ metal: string; couple: Couple }>(
    'ag-zn',
    [
      { metal: 'Zn', couple: 'Zn2+/Zn' },
      { metal: 'Ni', couple: 'Ni2+/Ni' },
      { metal: 'Fe', couple: 'Fe2+/Fe' },
    ],
    ({ metal, couple }) => {
      const right = E(couple) - E('Ag+/Ag');
      return {
        prompt: 'Reiknaðu E° fyrir hvarfið eins og það er skrifað.',
        given: `2Ag + ${metal}²⁺ → 2Ag⁺ + ${metal}`,
        hint: 'Finndu hvort efnið afoxast. Það gegnir hlutverki katóðunnar.',
        tolerance: 0.02,
        fields: [{ label: 'E°', unit: 'V', answer: right, signed: true, digits: 2 }],
        slip: ([typed]) => {
          if (Math.abs(typed + right) < 0.021)
            return 'Talan er rétt en formerkið ekki. Hvort efnið afoxast í þessari jöfnu?';
          if (Math.abs(typed - (E(couple) - 2 * E('Ag+/Ag'))) < 0.021)
            return 'E° margfaldast ekki með stuðlunum í jöfnunni.';
          return 'Dragðu E° efnisins sem oxast frá E° efnisins sem afoxast.';
        },
        worked: `${metal}²⁺ afoxast og Ag oxast: {${printDecimal(E(couple), 2)} − 0,80 = ${printDecimal(right, 2)} V}. Hvarfið er ekki sjálfgengt, en bakhvarfið er það.`,
      };
    }
  ),
  {
    id: 'cl-fe',
    kind: 'choice',
    prompt: 'Er hvarfið sjálfgengt við staðalaðstæður?',
    given: 'Cl₂ + 2Fe²⁺ → 2Cl⁻ + 2Fe³⁺',
    options: [
      {
        id: 'ja',
        text: 'Já, E° er +0,59 V',
        correct: true,
        why: 'Cl₂ afoxast og Fe²⁺ oxast: {1,36 − 0,77 = 0,59 V}.',
      },
      {
        id: 'nei',
        text: 'Nei, E° er −0,59 V',
        why: 'Hér er dregið öfugt frá. Hvort efnið tekur við rafeindum í jöfnunni?',
      },
      {
        id: 'summa',
        text: 'Já, E° er +2,13 V',
        why: 'Hér eru gildin lögð saman. Spenna er munur á tveimur gildum.',
      },
      {
        id: 'tvofalt',
        text: 'Nei, E° er −0,18 V',
        why: 'Hér er E° fyrir járn margfaldað með tveimur. Breytist E° með stuðlunum?',
      },
    ],
  },
  {
    id: 'tvofalda',
    kind: 'choice',
    prompt: 'Hálfhvarf silfurs er tvöfaldað svo rafeindirnar passi. Hvað verður um E° þess?',
    given: 'Cu + 2Ag⁺ → Cu²⁺ + 2Ag',
    options: [
      {
        id: 'sama',
        text: 'Það breytist ekki',
        correct: true,
        why: 'Spenna er orka á hverja hleðslu, {V = J/C}. Tvöfalt fleiri rafeindir bera tvöfalda orku, svo hlutfallið er það sama.',
      },
      {
        id: 'tvofalt',
        text: 'Það tvöfaldast',
        why: 'Orkan tvöfaldast, en hleðslan gerir það líka. Spenna er hlutfallið þar á milli.',
      },
      {
        id: 'helmingur',
        text: 'Það helmingast',
        why: 'Hver rafeind fær jafnmikla orku og áður, hvort sem þær eru ein eða tvær.',
      },
      {
        id: 'formerki',
        text: 'Það skiptir um formerki',
        why: 'Það gerist þegar hálfhvarfi er snúið við. Hér er það aðeins margfaldað.',
      },
    ],
  },
  {
    id: 'syrur',
    kind: 'choice',
    prompt: 'Kopar leysist upp í saltpéturssýru en ekki í saltsýru. Hvers vegna?',
    options: [
      {
        id: 'no3',
        text: 'NO₃⁻ er sterkari oxari en H⁺',
        correct: true,
        why: `E° er {${e('NO3-/NO')}} fyrir NO₃⁻, hærra en {${e('Cu2+/Cu')}} fyrir kopar. H⁺ hefur lægra E° en kopar og tekur því ekki rafeindir af honum.`,
      },
      {
        id: 'sterk',
        text: 'Saltpéturssýra gefur frá sér fleiri H⁺ en saltsýra',
        why: 'Báðar eru sterkar sýrur og klofna alveg. Skoðaðu hvað annað er í lausnunum.',
      },
      {
        id: 'cl',
        text: 'Cl⁻ sest á koparinn og ver hann',
        why: 'Taflan skýrir þetta. Hvaða efni í hvorri sýru getur tekið við rafeindum?',
      },
      {
        id: 'cu',
        text: 'Kopar er sterkari afoxari í saltpéturssýru',
        why: 'E° fyrir kopar er það sama í báðum. Það er oxarinn sem er ólíkur.',
      },
    ],
  },
];
