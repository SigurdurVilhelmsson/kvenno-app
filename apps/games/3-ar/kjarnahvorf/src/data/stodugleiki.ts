import { inVersions, type PracticeItem } from '@shared/components';
import { neutrons, nuclide, ratio, written } from '@shared/engine/nuclei';
import { formatDecimal } from '@shared/utils';

/**
 * 2. Stöðugir kjarnar: which nuclei last. The ratio of neutrons to protons, even numbers and the
 * magic numbers (m68851), each tried on nuclei the student has to judge. `items.test.ts` checks
 * every claim here against the table of stable nuclei.
 */
export const STODUGLEIKI_TITLE = '2. Stöðugir kjarnar';

type Reading = {
  z: number;
  answer: number;
  range: readonly [number, number];
  name: string;
  share: string;
};
/** The element whose neutrons are read off the chart, one for each version, with the stable range. */
export const READ: readonly [Reading, ...Reading[]] = [
  { z: 60, answer: 85, range: [82, 90], name: 'neódýmíumkjarnar', share: '1,4' },
  { z: 50, answer: 69, range: [62, 74], name: 'tinkjarnar', share: '1,4' },
  { z: 70, answer: 102, range: [98, 106], name: 'ytterbíumkjarnar', share: '1,5' },
];

export const STODUGLEIKI_ITEMS: readonly PracticeItem[] = [
  {
    id: 'hvers-vegna',
    kind: 'choice',
    prompt: 'Hvers vegna þurfa þungir kjarnar fleiri nifteindir en róteindir?',
    options: [
      {
        id: 'hledsla',
        text: 'Nifteindirnar vega upp jákvæða hleðslu róteindanna',
        why: 'Nifteindir eru óhlaðnar. Getur óhlaðin eind vegið upp hleðslu?',
      },
      {
        id: 'kraftur',
        text: 'Róteindirnar hrinda hver annarri frá sér og nifteindir halda á móti',
        correct: true,
        why: 'Nifteindir bæta við sterka kjarnakraftinn án þess að auka fráhrindinguna. Því fleiri sem róteindirnar eru, því fleiri nifteindir þarf.',
      },
      {
        id: 'rafeindir',
        text: 'Þær halda rafeindunum á sínum stað umhverfis kjarnann',
        why: 'Hvað dregur rafeindirnar að kjarnanum? Er það óhlaðin eind?',
      },
      {
        id: 'lettari',
        text: 'Nifteindir eru mun léttari en róteindir',
        why: 'Eindirnar eru næstum jafnþungar. Hugsaðu um kraftana milli þeirra.',
      },
    ],
  },
  inVersions('lesa', READ, ({ z, answer, range, name, share }) => ({
    prompt: `Hve margar nifteindir þarf kjarni með ${z} róteindir til að vera stöðugur?`,
    given: 'Lestu af kortinu. Á strikalínunni er fjöldinn jafn.',
    tolerance: 7,
    fields: [{ label: 'Nifteindir', answer, digits: 0 }],
    slip: ([typed]) => {
      if (Math.abs(typed - z) <= 6)
        return `Þetta er á línunni. Liggur beltið á henni við ${z} róteindir?`;
      if (Math.abs(typed - z - answer) <= 10)
        return 'Þetta er nær massatölunni. Hve margar af þeim eindum eru róteindir?';
      return `Farðu upp frá ${z} á lárétta ásnum að miðju beltisins og þaðan til vinstri að lóðrétta ásnum.`;
    },
    worked: `Stöðugir ${name} hafa ${range[0]} til ${range[1]} nifteindir, svo hlutfallið n/p er þar um ${share}.`,
  })),
  inVersions(
    'hlutfall',
    [
      { id: 'Cs-133', dative: 'sesíum-133', only: 'sesíumkjarninn' },
      { id: 'I-127', dative: 'joði-127', only: 'joðkjarninn' },
      { id: 'Mn-55', dative: 'mangani-55', only: 'mangankjarninn' },
    ],
    ({ id, dative, only }) => {
      const kjarni = nuclide(id);
      const share = ratio(kjarni);
      return {
        prompt: `Hvert er hlutfallið n/p í ${dative}?`,
        given: `Þetta er eini stöðugi ${only}, {${written(kjarni)}}.`,
        tolerance: 0.01,
        fields: [{ label: 'n/p', answer: share, digits: 2 }],
        slip: ([typed]) => {
          if (Math.abs(typed - kjarni.a / kjarni.z) < 0.011)
            return 'Hér er massatölunni deilt með sætistölunni. Teldu fyrst nifteindirnar einar.';
          if (Math.abs(typed - 1 / share) < 0.011)
            return 'Hlutfallið snýr öfugt. Nifteindirnar eiga að vera í teljaranum.';
          return 'Finndu fyrst fjölda nifteinda og deildu honum svo með fjölda róteinda.';
        },
        worked: `Nifteindirnar eru {${kjarni.a} − ${kjarni.z} = ${neutrons(kjarni)}} og {${neutrons(kjarni)} / ${kjarni.z} = ${formatDecimal(share, 2)}}.`,
      };
    }
  ),
  {
    id: 'tvitofrandi',
    kind: 'several',
    prompt: 'Hverjir þessara kjarna hafa töfratölu bæði róteinda og nifteinda?',
    given: 'Töfratölurnar eru 2, 8, 20, 28, 50, 82 og 126.',
    options: [
      {
        id: 'o16',
        text: `{${written('O-16')}}`,
        correct: true,
        why: '8 róteindir og 8 nifteindir.',
      },
      {
        id: 'fe56',
        text: `{${written('Fe-56')}}`,
        why: 'Í járni-56 eru 26 róteindir og 30 nifteindir. Er önnur hvor talan á listanum?',
      },
      {
        id: 'ca48',
        text: `{${written('Ca-48')}}`,
        correct: true,
        why: '20 róteindir og 28 nifteindir.',
      },
      {
        id: 'zr90',
        text: `{${written('Zr-90')}}`,
        why: 'Í sirkoníum-90 eru 50 nifteindir. Er 40 líka töfratala?',
      },
      {
        id: 'pb208',
        text: `{${written('Pb-208')}}`,
        correct: true,
        why: '82 róteindir og 126 nifteindir.',
      },
    ],
    missing: 'Þig vantar kjarna. Teldu nifteindirnar í hverjum þeirra: massatala mínus sætistala.',
    worked:
      'Í súrefni-16 eru 8 af hvoru, í kalsíum-48 eru 20 og 28 og í blýi-208 eru 82 og 126. Svona kjarnar eru kallaðir tvítöfrandi.',
  },
  {
    id: 'tin',
    kind: 'choice',
    prompt:
      'Tin á tíu stöðugar samsætur en antímon, næsta frumefni á eftir, aðeins tvær. Hvers vegna?',
    options: [
      {
        id: 'malmur',
        text: 'Tin er málmur en antímon er hálfmálmur',
        why: 'Það fer eftir rafeindunum. Hafa þær áhrif á stöðugleika kjarnans?',
      },
      {
        id: 'nifteindir',
        text: 'Tin hefur fleiri nifteindir en róteindir',
        why: 'Það á líka við um antímon og alla þunga kjarna. Hvað er sérstakt við fjölda róteinda í tini?',
      },
      {
        id: 'fimmtiu',
        text: 'Tin hefur 50 róteindir, sem er töfratala',
        correct: true,
        why: 'Töfratala róteinda gerir kjarnann stöðugan með mismörgum nifteindum. Antímon hefur 51, sem er líka oddatala.',
      },
      {
        id: 'lettara',
        text: 'Tin er léttara en antímon',
        why: 'Það munar aðeins einni róteind. Hvaða tala skiptir þá máli?',
      },
    ],
  },
  {
    id: 'geislavirkur',
    kind: 'choice',
    prompt: 'Einn þessara kjarna er geislavirkur. Hver þeirra er það?',
    hint: 'Teldu nifteindirnar og athugaðu hvort tölurnar eru sléttar eða oddatölur.',
    options: [
      {
        id: 'ne20',
        text: `{${written('Ne-20')}}`,
        why: '10 róteindir og 10 nifteindir, báðar tölur sléttar. Þannig eru flestir stöðugir kjarnar.',
      },
      {
        id: 'na23',
        text: `{${written('Na-23')}}`,
        why: '11 róteindir en 12 nifteindir. Önnur talan er slétt og hlutfallið nálægt 1.',
      },
      {
        id: 'al26',
        text: `{${written('Al-26')}}`,
        correct: true,
        why: '13 róteindir og 13 nifteindir, oddatala af hvoru. Aðeins fimm slíkir kjarnar eru stöðugir og flestir þeirra eru mjög léttir.',
      },
      {
        id: 'si29',
        text: `{${written('Si-29')}}`,
        why: '14 róteindir og 15 nifteindir. Önnur talan er slétt og hlutfallið nálægt 1.',
      },
    ],
  },
  {
    id: 'fosforpar',
    kind: 'choice',
    prompt: 'Hvor er geislavirkur, fosfór-31 eða fosfór-32, og hvers vegna?',
    options: [
      {
        id: 'p31-odda',
        text: 'Fosfór-31, því massatalan er oddatala',
        why: 'Massatalan ræður þessu ekki ein. Teldu róteindir og nifteindir sitt í hvoru lagi.',
      },
      {
        id: 'p32-odda',
        text: 'Fosfór-32, því hann hefur oddatölu af hvoru',
        correct: true,
        why: '15 róteindir og 17 nifteindir. Fosfór-31 hefur 16 nifteindir, sem er slétt tala.',
      },
      {
        id: 'p31-faar',
        text: 'Fosfór-31, því hann hefur of fáar nifteindir',
        why: 'Hlutfallið n/p er {16/15}, rétt yfir 1. Er það of lágt fyrir svona léttan kjarna?',
      },
      {
        id: 'p32-faar',
        text: 'Fosfór-32, því hann hefur of fáar nifteindir',
        why: 'Rétt er að hann er geislavirkur, en nifteindirnar eru 17 á móti 15 róteindum. Eru þær þá fáar?',
      },
    ],
  },
  {
    id: 'ofthungur',
    kind: 'choice',
    prompt: 'Aðeins einn þessara kjarna er óstöðugur. Hver þeirra er það?',
    options: [
      {
        id: 'au197',
        text: `{${written('Au-197')}}`,
        why: 'Hlutfallið n/p er 1,49, sem er eðlilegt fyrir svona þungan kjarna. Leitaðu að öðru einkenni.',
      },
      {
        id: 'po210',
        text: `{${written('Po-210')}}`,
        correct: true,
        why: 'Enginn kjarni með fleiri en 83 róteindir er stöðugur. Hér dugar ekki einu sinni að nifteindirnar eru 126.',
      },
      {
        id: 'bi209',
        text: `{${written('Bi-209')}}`,
        why: 'Þetta er þyngsti stöðugi kjarninn. Hvar eru mörkin fyrir fjölda róteinda?',
      },
      {
        id: 'hg202',
        text: `{${written('Hg-202')}}`,
        why: 'Báðar tölur eru sléttar og hlutfallið n/p er 1,53. Leitaðu að öðru einkenni.',
      },
    ],
  },
];
