import { elementAt } from '@shared/data/periodic-table';
import { formatDecimal } from '@shared/utils';

import { atomOf, GRAPH_Z, simpleCount, slater } from '../engine/kjarnhledsla';
import type { ChoiceItem, Item, PlotItem } from '../items';
import { CLEMENTI } from './clementi';

/**
 * 3. Línuritið frá Li til Ar: the student places atoms by both methods, says beforehand where
 * natríum lands, and reads a graph whose lines have letters and no names. Every point comes
 * from the engine or from `clementi.ts`.
 *
 * The figure the class reads in Brown draws Slater's line 0,35 too low, as if the electron
 * screened itself. This one does not copy it.
 */

export const LINURIT_TITLE = '3. Línurit frá Li til Ar';

export type LineId = 'simple' | 'slater' | 'valence' | 'first';

export const LINE_VALUE: Record<LineId, (z: number) => number> = {
  simple: (z) => simpleCount(atomOf(z)),
  slater: (z) => slater(atomOf(z)),
  valence: (z) => CLEMENTI[z].valence,
  first: (z) => CLEMENTI[z].first,
};

/** What the lines are called on the graph with four of them. The letters follow no order. */
export const LETTER: Record<LineId, string> = {
  valence: 'A',
  first: 'B',
  slater: 'C',
  simple: 'D',
};

export const LINE_NAME: Record<LineId, string> = {
  simple: 'einfalda aðferðin',
  slater: 'regla Slaters',
  valence: 'nákvæmari útreikningur',
  first: '1s-rafeindir',
};

/** A point moves in tenths, and may be this far from its place. */
export const PLOT_STEP = 0.1;
export const PLOT_TOLERANCE = 0.3;

const symbols = (zs: readonly number[]) => zs.map((z) => elementAt(z).symbol);
/** `C`, `C og O`, `C, O og Ne`. */
export const listed = (names: readonly string[]): string =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} og ${names.at(-1)}`;

const near = (a: number, b: number) => Math.abs(a - b) <= PLOT_TOLERANCE + 1e-9;

export function wrongPoints(item: PlotItem, points: Readonly<Record<number, number>>): number[] {
  return item.open.filter((z) => !near(points[z], LINE_VALUE[item.line](z)));
}

export const plotRight = (item: PlotItem, points: Readonly<Record<number, number>>): boolean =>
  wrongPoints(item, points).length === 0;

/** Says which points are off and, where it shows, what they were worked out as instead. */
export function plotSlip(item: PlotItem, points: Readonly<Record<number, number>>): string {
  const wrong = wrongPoints(item, points);
  const names = listed(symbols(wrong));
  const off = `${names} ${wrong.length === 1 ? 'er' : 'eru'} ekki á réttum stað.`;
  const other: LineId = item.line === 'simple' ? 'slater' : 'simple';
  if (wrong.every((z) => near(points[z], LINE_VALUE[other](z)))) {
    return `${off} Þar er merkt eftir hinni aðferðinni.`;
  }
  if (wrong.every((z) => near(points[z], z))) {
    return `${off} Þar er merktur fjöldi róteinda.`;
  }
  return item.line === 'simple'
    ? `${off} Dragðu fjölda kjarnarafeinda frá fjölda róteinda.`
    : `${off} Reiknaðu skermunina S fyrir hvert atóm og dragðu hana frá fjölda róteinda.`;
}

function plotItem(
  item: Pick<PlotItem, 'id' | 'line' | 'open' | 'drawn' | 'prompt' | 'given' | 'hint' | 'worked'>
): PlotItem {
  const built: PlotItem = {
    ...item,
    kind: 'custom',
    empty: {},
    ready: (points) => item.open.every((z) => z in points),
    isRight: (points) => plotRight(built, points),
    slip: (points) => plotSlip(built, points),
    answer: listed(
      item.open.map(
        (z) => `{${elementAt(z).symbol} við ${formatDecimal(LINE_VALUE[item.line](z))}}`
      )
    ),
  };
  return built;
}

const values = (line: LineId, zs: readonly number[], decimals: number) =>
  listed(
    zs.map((z) => `{${elementAt(z).symbol}: +${formatDecimal(LINE_VALUE[line](z), decimals)}}`)
  );

const rise = formatDecimal(slater(atomOf(4)) - slater(atomOf(3)), 2);

const letterOption = (
  line: LineId,
  why: string,
  correct = false
): ChoiceItem['options'][number] => ({
  id: line,
  text: `Lína ${LETTER[line]}`,
  why,
  ...(correct ? { correct } : {}),
});

const CARBON_ON = [6, 8, 10];
const PERIOD_3_OPEN = [11, 14, 18];

export const LINURIT_ITEMS: readonly Item[] = [
  plotItem({
    id: 'einfalt-2',
    line: 'simple',
    drawn: [3],
    open: CARBON_ON,
    prompt: 'Merktu C, O og Ne eftir einföldu aðferðinni.',
    given: 'Virk kjarnhleðsla = róteindir − kjarnarafeindir. Li er komið á línuritið.',
    hint: 'Kjarnarafeindirnar eru tvær í öllum atómum í annarri lotu.',
    worked: `${values('simple', CARBON_ON, 0)}. Hækkunin er 1 í hverju skrefi: ein róteind bætist við en engin kjarnarafeind.`,
  }),
  {
    id: 'hvar-na',
    kind: 'choice',
    prompt: 'Næst kemur Na. Hvar lendir það á línuritinu?',
    given: 'Einfalda aðferðin, eins og áður.',
    options: [
      {
        id: 'ofar',
        text: 'Einu ofar en Ne',
        why: 'Það væri rétt ef nýja rafeindin færi á annað hvolfið. Það er fullt í Ne.',
      },
      {
        id: 'nedar',
        text: 'Langt fyrir neðan Ne, í sömu hæð og Li',
        correct: true,
        why: 'Nýja rafeindin fer á þriðja hvolfið. Rafeindirnar á öðru hvolfi verða þá líka kjarnarafeindir, svo kjarnarafeindirnar eru alls 10. {11 − 10 = 1}.',
      },
      {
        id: 'eins',
        text: 'Í sömu hæð og Ne',
        why: 'Ein róteind bætist við og kjarnarafeindirnar verða líka fleiri. Hve miklu fleiri?',
      },
    ],
  },
  plotItem({
    id: 'slater-2',
    line: 'slater',
    drawn: [3],
    open: CARBON_ON,
    prompt: 'Merktu sömu atóm eftir reglu Slaters.',
    given: 'Á sama hvolfi {0,35}, á næsta fyrir innan {0,85}, enn innar {1,00}.',
    hint: 'Í C eru þrjár aðrar rafeindir á ysta hvolfinu og tvær á því næsta fyrir innan.',
    worked: `${values('slater', CARBON_ON, 2)}.`,
  }),
  {
    id: 'halli',
    kind: 'choice',
    prompt: 'Hvers vegna hækkar lína Slaters hægar en sú einfalda?',
    given: `Hún hækkar um {${rise}} í hverju skrefi, en sú einfalda um 1.`,
    options: [
      {
        id: 'roteind',
        text: 'Róteindunum fjölgar hægar',
        why: 'Róteindirnar eru þær sömu á báðum línum. Aðeins skermunin er reiknuð á ólíkan hátt.',
      },
      {
        id: 'innri',
        text: 'Innri rafeindirnar skerma meira í hverju skrefi',
        why: 'Innri rafeindirnar eru tvær í öllum atómunum og skerma alltaf jafnmikið.',
      },
      {
        id: 'fjaer',
        text: 'Atómin stækka í hverju skrefi',
        why: 'Atómin minnka frá vinstri til hægri í lotu.',
      },
      {
        id: 'ny',
        text: 'Nýja rafeindin skermar líka svolítið',
        correct: true,
        why: `Í hverju skrefi bætist við ein róteind og ein rafeind á sama hvolfi. Rafeindin skermar {0,35}, svo eftir standa {1 − 0,35 = ${rise}}.`,
      },
    ],
  },
  plotItem({
    id: 'slater-3',
    line: 'slater',
    drawn: [3, 4, 5, 6, 7, 8, 9, 10],
    open: PERIOD_3_OPEN,
    prompt: 'Merktu Na, Si og Ar eftir reglu Slaters.',
    given: 'Á sama hvolfi {0,35}, á næsta fyrir innan {0,85}, enn innar {1,00}.',
    hint: 'Í þriðju lotu eru 8 rafeindir á næsta hvolfi fyrir innan og 2 enn innar.',
    worked: `${values('slater', PERIOD_3_OPEN, 2)}. Línan fellur milli Ne og Na en hækkar svo um ${rise} í hverju skrefi, eins og í lotunni á undan.`,
  }),
  {
    id: 'hvada-1s',
    kind: 'choice',
    inOrder: true,
    prompt: 'Hvaða lína sýnir virka kjarnhleðslu 1s-rafeindanna?',
    given: 'Hinar þrjár sýna gildisrafeindir.',
    options: [
      letterOption(
        'valence',
        'Þessi lína fellur milli Ne og Na. Breytir það einhverju fyrir 1s-rafeind að nýtt hvolf bætist við langt fyrir utan hana?'
      ),
      letterOption(
        'first',
        'Nær engin rafeind er á milli 1s-rafeindar og kjarnans, svo hún verður fyrir næstum allri hleðslu kjarnans. Línan hækkar með sætistölunni og fellur hvergi.',
        true
      ),
      letterOption(
        'slater',
        'Þessi lína er langt fyrir neðan fjölda róteinda. Hve mikið eru innstu rafeindirnar skermaðar?'
      ),
      letterOption(
        'simple',
        'Þessi lína fellur milli Ne og Na. Kjarnarafeindum fjölgar þar, en ekki fyrir innan 1s.'
      ),
    ],
  },
  {
    id: 'hvada-einfold',
    kind: 'choice',
    inOrder: true,
    prompt: 'Hvaða lína er einfalda aðferðin, róteindir − kjarnarafeindir?',
    options: [
      letterOption(
        'valence',
        'Einfalda aðferðin gefur alltaf heila tölu. Lestu af þessari línu við Ne.'
      ),
      letterOption(
        'first',
        'Þessi lína fellur ekki við Na. Hvað verður um fjölda kjarnarafeinda þar?'
      ),
      letterOption(
        'slater',
        'Einfalda aðferðin gefur alltaf heila tölu. Lestu af þessari línu við Ne.'
      ),
      letterOption(
        'simple',
        'Hún hækkar um 1 í hverju skrefi, frá 1 við Li upp í 8 við Ne og byrjar aftur í 1 við Na.',
        true
      ),
    ],
  },
  {
    id: 'hvada-slater',
    kind: 'choice',
    prompt: 'Línur A og C liggja nálægt hvor annarri. Hvor er regla Slaters?',
    given: 'Hin er nákvæmari útreikningur, gerður í tölvu.',
    options: [
      {
        id: 'a-bein',
        text: 'Lína A, því reglan er nákvæm',
        why: 'Regla Slaters er einföldun. Berðu saman lögun línanna: hvernig breytist tala Slaters frá einu frumefni til þess næsta?',
      },
      {
        id: 'c-bein',
        text: 'Lína C, því hún hækkar alltaf jafnmikið',
        correct: true,
        why: `Regla Slaters gefur {${rise}} í hverju skrefi innan lotu, svo línan er bein. Lína A er ekki alveg bein, því í raun skerma rafeindirnar örlítið misjafnt.`,
      },
      {
        id: 'c-haerri',
        text: 'Lína C, því regla Slaters gefur alltaf hærri tölu',
        why: 'Það á við um mörg frumefni en ekki öll. Berðu línurnar saman við Na.',
      },
    ],
  },
  {
    id: 'fallid',
    kind: 'choice',
    prompt: 'Hvers vegna falla línur A, C og D milli Ne og Na?',
    options: [
      {
        id: 'roteind',
        text: 'Natríum hefur færri róteindir en neon',
        why: 'Natríum hefur einni róteind fleira en neon. Skoðaðu rafeindirnar.',
      },
      {
        id: 'hvolf',
        text: 'Ysta rafeindin er á nýju hvolfi, utan við tíu kjarnarafeindir',
        correct: true,
        why: 'Í Ne eru aðeins tvær kjarnarafeindir. Í Na eru þær tíu, svo ysta rafeindin er miklu meira skermuð.',
      },
      {
        id: 'para',
        text: 'Rafeindirnar í neoni eru allar paraðar',
        why: 'Það er rétt um neon, en skýrir ekki hvers vegna natríumrafeindin verður fyrir svo litlu togi.',
      },
      {
        id: 'minna',
        text: 'Natríumatóm er minna en neonatóm',
        why: 'Natríumatóm er miklu stærra. Það er afleiðing af fallinu en ekki orsök þess.',
      },
    ],
  },
];

/** The items whose picture is the graph with four lettered lines. */
export const LETTERED: ReadonlySet<string> = new Set([
  'hvada-1s',
  'hvada-einfold',
  'hvada-slater',
  'fallid',
]);

/**
 * The last page: the student explains the graph in words of their own, as on a chapter test,
 * and holds them against an explanation written here. Nothing marks it.
 */
export const EXPLAIN = {
  heading: 'Útskýrðu línuritið með eigin orðum',
  lead: 'Skrifaðu eina eða tvær setningar við hverja spurningu og berðu þær svo saman við dæmin.',
  note: 'Þú mátt sleppa þessu. Enginn metur textann, en þú getur opnað dæmi um svar til samanburðar.',
  open: 'Sýna dæmi um svar',
  questions: [
    {
      id: 'haekkar',
      question: 'Hvers vegna hækka línur gildisrafeindanna frá Li til Ne?',
      model:
        'Róteindunum fjölgar um eina í hverju skrefi. Nýja rafeindin fer á sama hvolf og hinar og skermar lítið, svo hver gildisrafeind verður fyrir meira togi frá kjarnanum.',
    },
    {
      id: 'fellur',
      question: 'Hvers vegna falla þær milli Ne og Na?',
      model:
        'Ysta rafeindin í Na er á nýju hvolfi. Allar tíu rafeindirnar á fyrsta og öðru hvolfi eru nú á milli hennar og kjarnans og skerma hana.',
    },
    {
      id: 'fyrsta-hvolf',
      question: 'Hvers vegna fylgir lína 1s-rafeindanna fjölda róteinda?',
      model:
        'Rafeindirnar á fyrsta hvolfi eru næst kjarnanum og nær ekkert skermar þær. Rafeindir sem bætast við utar breyta því ekki.',
    },
  ],
} as const;

export { GRAPH_Z };
