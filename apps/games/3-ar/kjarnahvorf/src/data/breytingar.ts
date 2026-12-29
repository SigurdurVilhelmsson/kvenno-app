import type { PracticeItem } from '@shared/components';
import { nuclide, PARTICLES, written, type Particle } from '@shared/engine/nuclei';

/**
 * 5. Frumefnabreytingar: a nucleus is hit by a particle and becomes another (m68856), written in
 * full and in the short form `¹⁴₇N(α,p)¹⁷₈O`.
 */
export const BREYTINGAR_TITLE = '5. Frumefnabreytingar';

const sign = (particle: Particle) => PARTICLES[particle].symbol;
const short = (target: string, inOut: string, product: string) =>
  `{${written(target)}(${inOut})${written(product)}}`;

const P30 = nuclide('P-30');
const BK = nuclide('Bk-243');

export const BREYTINGAR_ITEMS: readonly PracticeItem[] = [
  {
    id: 'fluor',
    kind: 'choice',
    prompt:
      'Flúor-18 fyrir jáeindaskanna verður til þegar róteindum er skotið á súrefni-18. Hvað losnar?',
    given: `{${written('O-18')} + ${sign('roteind')} → ${written('F-18')} + ?}`,
    options: [
      {
        id: 'jaeind',
        text: `Jáeind, {${sign('jaeind')}}`,
        why: 'Flúorið sendir hana frá sér seinna, þegar það sundrast. Hvaða massatölu vantar í þessa jöfnu?',
      },
      {
        id: 'nifteind',
        text: `Nifteind, {${sign('nifteind')}}`,
        correct: true,
        why: 'Summurnar vinstra megin eru 19 og 9. Flúorið tekur 18 og 9, svo eftir er massatalan 1 og engin hleðsla.',
      },
      {
        id: 'alfa',
        text: `Alfaeind, {${sign('alfa')}}`,
        why: 'Hvað verður summa efri talnanna hægra megin þá? Vinstra megin er hún 19.',
      },
      {
        id: 'roteind',
        text: `Róteind, {${sign('roteind')}}`,
        why: 'Massatalan 1 er rétt. Hver er summa neðri talnanna vinstra megin og hve mikið tekur flúorið?',
      },
    ],
  },
  {
    id: 'fosfor',
    kind: 'number',
    prompt: 'Alfaeind er skotið á ál-27 og nifteind losnar. Hvaða kjarni verður til?',
    given: `{${written('Al-27')} + ${sign('alfa')} → ? + ${sign('nifteind')}}`,
    tolerance: 0,
    fields: [
      { label: 'Massatala', answer: P30.a },
      { label: 'Sætistala', answer: P30.z },
    ],
    slip: ([a, z]) => {
      if (a === 31)
        return 'Þetta er massatala álsins og alfaeindarinnar saman. Hvað tekur nifteindin með sér?';
      if (a === P30.a)
        return 'Massatalan stemmir. Hvaða hleðslu ber alfaeindin og hvaða hleðslu ber nifteindin?';
      if (z === P30.z)
        return 'Sætistalan stemmir. Leggðu saman efri tölurnar vinstra megin og dragðu nifteindina frá.';
      return 'Leggðu saman efri tölurnar vinstra megin og svo þær neðri. Hvað er eftir þegar nifteindin er farin?';
    },
    worked: `Massatalan er {27 + 4 − 1} og sætistalan {13 + 2 − 0}. Þetta er fosfór-30, {${written(P30)}}, fyrsti geislavirki kjarninn sem menn bjuggu til.`,
  },
  {
    id: 'styttra',
    kind: 'choice',
    prompt: 'Hvernig er þetta hvarf skrifað í styttri mynd?',
    given: `{${written('B-10')} + ${sign('nifteind')} → ${written('Li-7')} + ${sign('alfa')}}`,
    options: [
      {
        id: 'rett',
        text: short('B-10', 'n,α', 'Li-7'),
        correct: true,
        why: 'Fremst er kjarninn sem skotið er á. Í sviganum er fyrst það sem fer inn og svo það sem kemur út.',
      },
      {
        id: 'ofugt',
        text: short('B-10', 'α,n', 'Li-7'),
        why: 'Hvort fer inn í kjarnann, nifteindin eða alfaeindin? Það stendur fyrst í sviganum.',
      },
      {
        id: 'snuid',
        text: short('Li-7', 'n,α', 'B-10'),
        why: 'Fremst á að standa kjarninn sem skotið er á. Hvor þeirra er það?',
      },
      {
        id: 'utan',
        text: `{${written('B-10')}(n,Li)${sign('alfa')}}`,
        why: 'Í sviganum standa litlu eindirnar. Utan hans standa kjarnarnir fyrir og eftir hvarfið.',
      },
    ],
  },
  {
    id: 'berkelium',
    kind: 'number',
    prompt: 'Frumefnið berkelíum var fyrst búið til í þessu hvarfi. Hvaða samsæta varð til?',
    given: `{${written('Am-241')}(α,2n)?}`,
    hint: 'Skrifaðu hvarfið í lengri mynd. Alfaeind fer inn og tvær nifteindir koma út.',
    tolerance: 0,
    fields: [
      { label: 'Massatala', answer: BK.a },
      { label: 'Sætistala', answer: BK.z },
    ],
    slip: ([a, z]) => {
      if (a === BK.a + 1)
        return 'Hér er aðeins ein nifteind dregin frá. Hvað segir talan 2 í sviganum?';
      if (a === BK.a + 2) return 'Alfaeindin er komin inn. Hvað kemur út aftur?';
      if (a === BK.a)
        return 'Massatalan stemmir. Hve margar róteindir bætast við með alfaeindinni?';
      if (z === BK.z)
        return 'Sætistalan stemmir. Hve margar kjarnaeindir fara inn og hve margar út?';
      return 'Alfaeindin bætir við massatöluna og hleðsluna. Dragðu svo það frá sem kemur út.';
    },
    worked: `Massatalan er {241 + 4 − 2} og sætistalan {95 + 2}: {${written(BK)}}. Frumefnið heitir eftir borginni Berkeley.`,
  },
  {
    id: 'hradi',
    kind: 'choice',
    prompt:
      'Alfaeind þarf mikinn hraða til að komast inn í kjarna. Hægfara nifteind kemst það samt. Hvers vegna?',
    options: [
      {
        id: 'lett',
        text: 'Nifteindin er léttari og fer því greiðar inn',
        why: 'Róteind er næstum jafnlétt og nifteind en þarf samt mikinn hraða. Hvað er ólíkt með þeim?',
      },
      {
        id: 'litil',
        text: 'Nifteindin er svo smá að hún smýgur á milli róteindanna',
        why: 'Nifteind er álíka stór og róteind. Hvaða kraftur verkar á alfaeindina á leiðinni inn?',
      },
      {
        id: 'ohladin',
        text: 'Kjarninn hrindir nifteindinni ekki frá sér',
        correct: true,
        why: 'Nifteindin er óhlaðin. Alfaeindin er jákvæð eins og kjarninn og þarf að yfirvinna fráhrindinguna.',
      },
      {
        id: 'segul',
        text: 'Rafeindirnar draga nifteindina með sér inn í kjarnann',
        why: 'Rafeindir verka á hlaðnar eindir. Er nifteindin hlaðin?',
      },
    ],
  },
  {
    id: 'hradall',
    kind: 'several',
    prompt: 'Eindahraðall notar rafsvið og segulsvið. Hverju af þessu getur hann hraðað?',
    options: [
      { id: 'roteind', text: 'Róteindum', correct: true, why: 'Þær hafa hleðsluna +1.' },
      {
        id: 'nifteind',
        text: 'Nifteindum',
        why: 'Rafsvið verkar aðeins á hlaðnar eindir. Hvaða hleðslu hafa nifteindir?',
      },
      { id: 'alfa', text: 'Alfaeindum', correct: true, why: 'Þær hafa hleðsluna +2.' },
      {
        id: 'gamma',
        text: 'Gammageislum',
        why: 'Þeir eru ljós. Verkar rafsvið á ljós?',
      },
      {
        id: 'gull',
        text: 'Kjörnum gullatóma',
        correct: true,
        why: 'Þeir hafa mikla jákvæða hleðslu.',
      },
    ],
    missing: 'Þig vantar fleiri. Rafsvið verkar á allt sem er hlaðið, líka þunga kjarna.',
    worked:
      'Hraðall virkar á allar hlaðnar eindir. Nifteindir fást í staðinn úr kjarnahvörfum, til dæmis í kjarnaofnum.',
  },
  {
    id: 'tvoskref',
    kind: 'choice',
    prompt:
      'Kóbalt-59 fangar nifteind. Kjarninn sem verður til sendir seinna frá sér betaeind. Hvað er þá eftir?',
    options: [
      {
        id: 'co60',
        text: `Kóbalt, {${written('Co-60')}}`,
        why: 'Þetta er kjarninn eftir fyrra skrefið. Hvað gerist þegar betaeindin fer?',
      },
      {
        id: 'fe60',
        text: `Járn, {${written('Fe-60')}}`,
        why: 'Massatalan er rétt. Hækkar eða lækkar sætistalan við betasundrun?',
      },
      {
        id: 'ni59',
        text: `Nikkel, {${written('Ni-59')}}`,
        why: 'Frumefnið er rétt. Hvað bættist við massatöluna í fyrra skrefinu?',
      },
      {
        id: 'ni60',
        text: `Nikkel, {${written('Ni-60')}}`,
        correct: true,
        why: 'Fyrst verður kóbalt-60 til og það verður svo að nikkeli-60. Kóbalt-60 er notað í geislameðferð við krabbameini.',
      },
    ],
  },
];
