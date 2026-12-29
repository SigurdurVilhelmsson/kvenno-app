import { formatDecimal } from '@shared/utils';

import { getElementBySymbol, type Element } from './elements';

/**
 * Mynstrið: why the periodic table looks the way it does.
 *
 * The rest of the game reads a finished table. Here the student has the elements in order of
 * atomic mass and nothing else but how many hydrogen atoms one atom of each binds, and finds the
 * row length at which that number repeats down every column. Three more elements then fit only with
 * two places left empty, the student says what belongs in one of them and meets germanium, and
 * argon shows that the order is that of the atomic number. Last comes the reason: the electrons in
 * the outermost shell.
 *
 * Every word a student reads is in this file. Masses, atomic numbers and groups are the game's own
 * `ELEMENTS`, and what is drawn from a group is worked out from it here. The history is the
 * textbook's (`ch02/m68695`). Main-group elements only: the ten transition metals of the fourth
 * period are set aside, and the page says so.
 */

export const MYNSTRID_TITLE = 'Mynstrið';

export const CARD = {
  description:
    'Raðaðu frumefnum svo að þau sem líkjast lendi í sama dálki og spáðu fyrir um frumefni sem vantar.',
};

export function element(symbol: string): Element {
  const found = getElementBySymbol(symbol);
  if (!found) throw new Error(`Mynstrið: no element with the symbol ${symbol}`);
  return found;
}

// --- What the cards say ---------------------------------------------------------------------------

/**
 * How many hydrogen atoms one atom of a main-group element binds: LiH, BeH₂, BH₃, CH₄, NH₃, H₂O,
 * HF, and none for a noble gas.
 */
export function hydrogensOf({ group }: Element): number {
  if (group === 1 || group === 2) return group;
  if (group >= 13 && group <= 18) return 4 - Math.abs(group - 14);
  throw new Error(`Mynstrið: group ${group} is not a main group`);
}

/** The electrons in the outermost shell of a main-group element from the second period down. */
export function outerElectronsOf({ group }: Element): number {
  return group <= 2 ? group : group - 10;
}

// --- The elements ---------------------------------------------------------------------------------

const list = (symbols: string) => symbols.split(' ').map(element);

/** In order of atomic mass, and none of the noble gases, which nobody knew in 1869. */
export const FIRST_SIXTEEN = list('Li Be B C N O F Na Mg Al Si P S Cl K Ca');
/** The next ones known in 1869, after the transition metals. */
export const THREE_MORE = list('As Se Br');
export const NOBLE_GASES = list('Ne Ar Kr');

export type Row = (Element | null)[];

/** The elements in rows of one length, in the order given. */
export function inRows(elements: readonly Element[], length: number): Row[] {
  const rows: Row[] = [];
  for (let start = 0; start < elements.length; start += length) {
    const row: Row = elements.slice(start, start + length);
    while (row.length < length) row.push(null);
    rows.push(row);
  }
  return rows;
}

/** The columns with two elements or more, all of which bind the same number of hydrogen atoms. */
export function matchingColumns(rows: readonly Row[]): number[] {
  const width = Math.max(...rows.map((row) => row.length));
  return Array.from({ length: width }, (_, column) => column).filter((column) => {
    const values = rows.flatMap((row) => (row[column] ? [hydrogensOf(row[column])] : []));
    return values.length > 1 && values.every((value) => value === values[0]);
  });
}

/** The row length at which every column agrees. */
export const PERIOD = 7;
export const ROW_LENGTHS = [5, 6, 7, 8] as const;
export const GAPS = [0, 1, 2] as const;
/** The empty places the three more need before them. */
export const GAPS_NEEDED = 2;

/** The table with the three more placed after so many empty places. */
export function withThreeMore(gaps: number): Row[] {
  const rows = inRows(FIRST_SIXTEEN, PERIOD);
  const last = rows[rows.length - 1].filter((e) => e !== null);
  const row: Row = [...last, ...Array<null>(gaps).fill(null), ...THREE_MORE];
  while (row.length < PERIOD) row.push(null);
  return [...rows.slice(0, -1), row];
}

/** Which of the three stand under elements that bind as many hydrogen atoms as they do. */
export function fitting(gaps: number): Element[] {
  const rows = withThreeMore(gaps);
  const above = rows[rows.length - 2];
  return rows[rows.length - 1].filter((e, column): e is Element => {
    const over = above[column];
    return (
      e !== null && THREE_MORE.includes(e) && over !== null && hydrogensOf(e) === hydrogensOf(over)
    );
  });
}

/** With gallium and germanium in the two empty places. */
export const FILLED: Row[] = [
  ...inRows(FIRST_SIXTEEN, PERIOD).slice(0, 2),
  list('K Ca Ga Ge As Se Br'),
];

/** With the noble gases in a column of their own. */
export const WITH_NOBLE_GASES: Row[] = FILLED.map((row, index) => [...row, NOBLE_GASES[index]]);

// --- Wording --------------------------------------------------------------------------------------

/** What the two numbers of a card are. The words stand under the table. */
export const LEGEND = {
  mass: 'Efri talan: meðalatómmassi.',
  number: 'Efri talan: sætistala.',
  // The colours of the cells go by the hydrogens on every page, whatever the lower number is.
  hydrogens: 'Neðri talan og litur: vetnisatóm (H) á hvert atóm.',
  outer: 'Neðri talan: rafeindir (e⁻) á ysta hvolfi. Litur: vetnisatóm á hvert atóm.',
};
// Short on purpose: with the upper number named `meðalatómmassi` a longer line broke into three
// on a phone and pushed the buttons off a 548 px screen.
export const TICK_LEGEND = '✓: sama neðri tala.';

export type TopNumber = 'mass' | 'number';
export type BottomNumber = 'hydrogens' | 'outer';

/** The two numbers of a cell, as printed and as read aloud. */
export const TOP: Record<TopNumber, (e: Element) => { shown: string; said: string }> = {
  mass: (e) => ({
    shown: String(Math.round(e.atomicMass)),
    said: `meðalatómmassi ${Math.round(e.atomicMass)}`,
  }),
  number: (e) => ({ shown: String(e.atomicNumber), said: `sætistala ${e.atomicNumber}` }),
};
export const BOTTOM: Record<BottomNumber, (e: Element) => { shown: string; said: string }> = {
  hydrogens: (e) => ({ shown: `${hydrogensOf(e)} H`, said: `vetnisatóm ${hydrogensOf(e)}` }),
  outer: (e) => ({
    shown: `${outerElectronsOf(e)} e⁻`,
    said: `rafeindir á ysta hvolfi ${outerElectronsOf(e)}`,
  }),
};

export const GAP_SAID = 'eyða';
export const FITS_SAID = 'dálkurinn passar';

export const TABLE_LABEL = 'Frumefnin í röðum';

export const ROWS_PAGE = {
  // One line on a phone. The legend under the table names the number.
  heading: 'Sextán frumefni eftir massa',
  body: 'Neðri talan er fjöldi vetnisatóma sem eitt atóm tengist, eins og {4 í CH₄}. Hve mörg frumefni þurfa að vera í hverri röð svo að neðri talan sé sú sama í hverjum dálki?',
  setting: 'Frumefni í hverri röð',
  status: (length: number) => {
    const count = matchingColumns(inRows(FIRST_SIXTEEN, length)).length;
    if (count === length) return `Með {${length} í röð} passa allir dálkarnir.`;
    if (count === 0) return `Með {${length} í röð} passar enginn dálkur.`;
    return `Með {${length} í röð} ${count === 1 ? 'passar' : 'passa'} aðeins {${count} af ${length}} dálkum.`;
  },
  found: [
    'Mynstrið endurtekur sig á sjö frumefna fresti.',
    'Liþíum, natríum og kalíum lentu saman: allt glansandi málmar sem leiða vel hita og rafmagn.',
  ],
};

const FITTED = ['ekkert þeirra', 'aðeins eitt þeirra', 'tvö þeirra', 'öll þrjú'];
const GAP_WORDS = ['Án eyðu', 'Með einni eyðu', 'Með tveimur eyðum'];

export const GAPS_PAGE = {
  heading: 'Þrjú frumefni til viðbótar',
  body: 'Á eftir kalsíum koma tíu hliðarmálmar, sem við sleppum hér. Næstu frumefni sem menn þekktu árið 1869 voru arsen, selen og bróm. Hve margar eyður þarf á undan arseni svo að öll þrjú lendi í réttum dálki?',
  setting: 'Eyður á undan arseni',
  status: (gaps: number) => {
    const count = fitting(gaps).length;
    return `${GAP_WORDS[gaps]} ${count > 1 ? 'hafa' : 'hefur'} ${FITTED[count]} sömu neðri tölu og dálkurinn.`;
  },
  found: [
    'Þá eru tvær eyður, undir áli og kísli.',
    'Mendeleev skildi slíkar eyður eftir í töflunni sinni og spáði fyrir um frumefnin sem ættu að fylla þær.',
  ],
};

export interface PatternPrediction {
  id: 'germanium' | 'argon' | 'outer';
  /** Braces keep a number and its unit, or a formula, on one line. */
  setup: string;
  question: string;
  options: { id: string; label: string }[];
  outcome: string;
  explanation: string[];
}

const aluminium = element('Al');
const calcium = element('Ca');
const arsenic = element('As');
const silicon = element('Si');
const phosphorus = element('P');
const germanium = element('Ge');
const gallium = element('Ga');
const argon = element('Ar');
const potassium = element('K');

const between = (low: Element, high: Element) =>
  `meðalatómmassi milli {${Math.round(low.atomicMass)} og ${Math.round(high.atomicMass)}}`;

export const PREDICTIONS: PatternPrediction[] = [
  {
    id: 'germanium',
    setup: 'Eyðan undir kísli er merkt með spurningarmerki.',
    question: 'Hvernig ætti frumefnið sem vantar þar að vera?',
    options: [
      {
        id: 'aluminium',
        label: `Tengist ${hydrogensOf(aluminium)} vetnisatómum, ${between(calcium, arsenic)}`,
      },
      {
        id: 'fits',
        label: `Tengist ${hydrogensOf(silicon)} vetnisatómum, ${between(calcium, arsenic)}`,
      },
      {
        id: 'light',
        label: `Tengist ${hydrogensOf(silicon)} vetnisatómum, ${between(silicon, phosphorus)}`,
      },
    ],
    outcome: 'fits',
    explanation: [
      `Dálkurinn segir til um vetnisatómin og röðin um massann. Germaníum fannst árið 1886: meðalatómmassinn er {${formatDecimal(germanium.atomicMass, 1)}} og eitt atóm tengist {${hydrogensOf(germanium)} vetnisatómum}, eins og kísill.`,
      `Í hina eyðuna kom gallíum, sem fannst árið 1875. Það tengist {${hydrogensOf(gallium)} vetnisatómum}, eins og ál.`,
    ],
  },
  {
    id: 'argon',
    setup: `Argon var óþekkt árið 1869. Það tengist engu vetnisatómi og meðalatómmassi þess er {${formatDecimal(argon.atomicMass, 1)}} en kalíums {${formatDecimal(potassium.atomicMass, 1)}}.`,
    question: 'Hvar í töflunni á argon heima?',
    options: [
      { id: 'after', label: 'Á eftir kalíum, því að argon er þyngra' },
      { id: 'halogens', label: 'Í dálki með flúori og klóri, sem eru líka lofttegundir' },
      { id: 'own', label: 'Í nýjum dálki aftast, á undan kalíum' },
    ],
    outcome: 'own',
    explanation: [
      'Neon, argon og krypton tengjast engu vetnisatómi og fá dálk út af fyrir sig. Þau heita eðalgös.',
      `Röðin fer því eftir sætistölu en ekki meðalatómmassa: argon er {númer ${argon.atomicNumber}} og kalíum {númer ${potassium.atomicNumber}}. Efri talan er nú sætistalan.`,
    ],
  },
  {
    id: 'outer',
    setup: 'Hvers vegna líkjast frumefni í sama dálki? Natríum er með {1 rafeind} á ysta hvolfi.',
    question: 'Hve margar rafeindir eru á ysta hvolfi kalíums?',
    options: [
      { id: 'one', label: '1 rafeind' },
      { id: 'two', label: '2 rafeindir' },
      { id: 'nine', label: '9 rafeindir' },
    ],
    outcome: 'one',
    explanation: [
      `Kalíum er með {${potassium.atomicNumber} rafeindir} á fjórum hvolfum: {2, 8, 8 og 1}. Neðri talan er nú fjöldi rafeinda á ysta hvolfi og hann er sá sami niður hvern dálk.`,
      'Þess vegna tengjast frumefni í sama dálki öðrum atómum á sama hátt. Dálkarnir heita flokkar og raðirnar lotur.',
    ],
  },
];
