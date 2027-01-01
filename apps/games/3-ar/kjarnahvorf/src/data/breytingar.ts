import { inVersions, type PracticeItem } from '@shared/components';
import { nuclide, PARTICLES, written, type Particle } from '@shared/engine/nuclei';

/**
 * 5. Frumefnabreytingar: a nucleus is hit by a particle and becomes another (m68856), written in
 * full and in the short form `¹⁴₇N(α,p)¹⁷₈O`.
 */
export const BREYTINGAR_TITLE = '5. Frumefnabreytingar';

const sign = (particle: Particle) => PARTICLES[particle].symbol;
const short = (target: string, inOut: string, product: string) =>
  `{${written(target)}(${inOut})${written(product)}}`;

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
  inVersions(
    'fosfor',
    [
      {
        target: 'Al-27',
        from: 'ál-27',
        genitive: 'álsins',
        product: 'P-30',
        end: 'fosfór-30',
        more: 'fyrsti geislavirki kjarninn sem menn bjuggu til',
      },
      {
        target: 'Be-9',
        from: 'beryllíum-9',
        genitive: 'beryllíumsins',
        product: 'C-12',
        end: 'kolefni-12',
        more: 'og nifteindin fannst fyrst í þessu hvarfi',
      },
      {
        target: 'B-10',
        from: 'bór-10',
        genitive: 'bórsins',
        product: 'N-13',
        end: 'nitur-13',
        more: 'sem er geislavirkt',
      },
    ],
    ({ target, from, genitive, product, end, more }) => {
      const [start, made] = [nuclide(target), nuclide(product)];
      return {
        prompt: `Alfaeind er skotið á ${from} og nifteind losnar. Hvaða kjarni verður til?`,
        given: `{${written(start)} + ${sign('alfa')} → ? + ${sign('nifteind')}}`,
        tolerance: 0,
        fields: [
          { label: 'Massatala', answer: made.a },
          { label: 'Sætistala', answer: made.z },
        ],
        slip: ([a, z]) => {
          if (a === made.a + 1)
            return `Þetta er massatala ${genitive} og alfaeindarinnar saman. Hvað tekur nifteindin með sér?`;
          if (a === made.a)
            return 'Massatalan stemmir. Hvaða hleðslu ber alfaeindin og hvaða hleðslu ber nifteindin?';
          if (z === made.z)
            return 'Sætistalan stemmir. Leggðu saman efri tölurnar vinstra megin og dragðu nifteindina frá.';
          return 'Leggðu saman efri tölurnar vinstra megin og svo þær neðri. Hvað er eftir þegar nifteindin er farin?';
        },
        worked: `Massatalan er {${start.a} + 4 − 1} og sætistalan {${start.z} + 2 − 0}. Þetta er ${end}, {${written(made)}}, ${more}.`,
      };
    }
  ),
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
  inVersions(
    'berkelium',
    [
      {
        name: 'berkelíum',
        target: 'Am-241',
        out: 2,
        product: 'Bk-243',
        after: 'borginni Berkeley',
      },
      {
        name: 'kaliforníum',
        target: 'Cm-242',
        out: 1,
        product: 'Cf-245',
        after: 'Kaliforníu',
      },
      {
        name: 'mendelevíum',
        target: 'Es-253',
        out: 1,
        product: 'Md-256',
        after: 'Dmítríj Mendelejev',
      },
    ],
    ({ name, target, out, product, after }) => {
      const [start, made] = [nuclide(target), nuclide(product)];
      return {
        prompt: `Frumefnið ${name} var fyrst búið til í þessu hvarfi. Hvaða samsæta varð til?`,
        given: `{${written(start)}(α,${out === 1 ? '' : out}n)?}`,
        hint: `Skrifaðu hvarfið í lengri mynd. Alfaeind fer inn og ${out === 2 ? 'tvær nifteindir koma' : 'ein nifteind kemur'} út.`,
        tolerance: 0,
        fields: [
          { label: 'Massatala', answer: made.a },
          { label: 'Sætistala', answer: made.z },
        ],
        slip: ([a, z]) => {
          if (out === 2 && a === made.a + 1)
            return 'Hér er aðeins ein nifteind dregin frá. Hvað segir talan 2 í sviganum?';
          if (a === made.a + out) return 'Alfaeindin er komin inn. Hvað kemur út aftur?';
          if (a === made.a)
            return 'Massatalan stemmir. Hve margar róteindir bætast við með alfaeindinni?';
          if (z === made.z)
            return 'Sætistalan stemmir. Hve margar kjarnaeindir fara inn og hve margar út?';
          return 'Alfaeindin bætir við massatöluna og hleðsluna. Dragðu svo það frá sem kemur út.';
        },
        worked: `Massatalan er {${start.a} + 4 − ${out}} og sætistalan {${start.z} + 2}: {${written(made)}}. Frumefnið heitir eftir ${after}.`,
      };
    }
  ),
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
