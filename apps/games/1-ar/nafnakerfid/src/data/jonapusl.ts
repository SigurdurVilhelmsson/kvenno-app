import { ANIONS, CATIONS, formulaOf, lowestCounts, type Ion } from './ions';

/**
 * Jónapúsl: ions as pieces that fit together. A cation has one peg for each positive charge and an
 * anion one hole for each negative, so a neutral compound is a puzzle with every hole filled. The
 * ions, the formulas and the names all come from `ions.ts`; no formula is stored here.
 */

export const JONAPUSL_TITLE = 'Jónapúsl';
export const JONAPUSL_CARD =
  'Raðaðu jónum saman þar til hleðslurnar jafnast út og sjáðu hvað nafnið þarf að segja.';

const find = (list: readonly Ion[], id: string): Ion => {
  const ion = list.find((entry) => entry.id === id);
  if (!ion) throw new Error(`No ion ${id}`);
  return ion;
};
export const cation = (id: string) => find(CATIONS, id);
export const anion = (id: string) => find(ANIONS, id);

/** So many of each ion. */
export interface Counts {
  cation: number;
  anion: number;
}

/** The positive charges left over: 0 when the pieces close, negative when holes stand open. */
export const chargeLeft = (plus: Ion, minus: Ion, counts: Counts): number =>
  plus.charge * counts.cation + minus.charge * counts.anion;

/** A compound's name inside a sentence: `járn(III)oxíð`, the numeral kept in capitals. */
export function compoundName(plus: Ion, minus: Ion): string {
  const name = plus.name + minus.name;
  return name[0].toLowerCase() + name.slice(1);
}

// --- The page to try things on -------------------------------------------------------------------

/**
 * Three metals with one charge each and two non-metals. Fluoride and not chloride: aluminium
 * chloride is the book's own example of a compound of a metal and a non-metal that is not ionic.
 */
export const METALS: readonly Ion[] = ['na', 'mg', 'al'].map(cation);
export const NONMETALS: readonly Ion[] = ['f', 'o'].map(anion);
export const PAIRS = METALS.flatMap((plus) => NONMETALS.map((minus) => ({ plus, minus })));
export const pairId = (plus: Ion, minus: Ion) => `${plus.id}-${minus.id}`;

/** The picture has room for six charges on each side, which every one of the six compounds needs at most. */
export const ROOM = 6;
/** The most pieces of one ion that can be laid down. */
export const mostOf = (ion: Ion) => Math.min(3, Math.floor(ROOM / Math.abs(ion.charge)));

/** The pieces close and no smaller set has the same ratio. */
export function isLowest(plus: Ion, minus: Ion, counts: Counts): boolean {
  const lowest = lowestCounts(plus, minus);
  return counts.cation === lowest.cation && counts.anion === lowest.anion;
}

const pegs = (n: number) => (n === 1 ? '1 tappi stendur' : `${n} tappar standa`);
const holes = (n: number) => (n === 1 ? '1 gat er opið' : `${n} göt eru opin`);

/** What the pieces on the table come to. */
export function statusLine(plus: Ion, minus: Ion, counts: Counts): string {
  const left = chargeLeft(plus, minus, counts);
  if (left > 0) return `${pegs(left)} út af.`;
  if (left < 0) return `${holes(-left)}.`;
  if (!isLowest(plus, minus, counts)) return 'Allt passar, en sama hlutfall fæst með færri jónum.';
  return `Allt passar: {${formulaOf(plus, minus)}}, ${compoundName(plus, minus)}.`;
}

export const PUZZLE_PAGE = {
  heading: 'Búðu til efnin sex',
  body: 'Veldu tvær jónir og finndu hve margar af hvorri þarf svo að allt passi. Hver tappi þarf eitt gat.',
  /** Said of the grid until a compound has been made. */
  empty: 'ófundið',
  found: [
    'Hleðslurnar einar ráða hlutfalli jónanna.',
    'Þess vegna segir nafnið aðeins hvaða jónir þetta eru: málmurinn heldur nafni sínu og málmleysinginn fær endinguna -íð. Fjöldann má alltaf reikna.',
  ],
};

// --- The predictions -----------------------------------------------------------------------------

export interface PuzzlePrediction {
  id: 'kalsium' | 'svigar' | 'kopar' | 'sameind';
  setup: string;
  question: string;
  options: { id: string; label: string }[];
  /** The option that holds. */
  outcome: string;
  explanation: string[];
}

const ca = cation('ca');
const nitrate = anion('no3');

/** One prediction opens the section; the others follow the page to try things on. */
export const FIRST_PREDICTION: PuzzlePrediction = {
  id: 'kalsium',
  setup:
    'Kalsíum er í flokki 2 og myndar {Ca²⁺}. Klór er í flokki 17 og myndar {Cl⁻}. Hér er tappi fyrir hverja jákvæða hleðslu og gat fyrir hverja neikvæða.',
  question: 'Hve margar klóríðjónir þarf á móti einni kalsíumjón?',
  options: [
    { id: '1', label: 'Eina' },
    { id: '2', label: 'Tvær' },
    { id: '3', label: 'Þrjár' },
  ],
  outcome: String(lowestCounts(ca, anion('cl')).anion),
  explanation: [
    'Tveir tappar þurfa tvö göt. Þá jafnast hleðslurnar út og efnið er rafhlutlaust.',
    `Formúlan segir hlutfall jónanna: í {${formulaOf(ca, anion('cl'))}} eru tvær klóríðjónir á móti hverri kalsíumjón.`,
  ],
};

export const LATER_PREDICTIONS: PuzzlePrediction[] = [
  {
    id: 'svigar',
    setup:
      'Nítratjónin {NO₃⁻} er fjölatóma jón: eitt nituratóm og þrjú súrefnisatóm sem hegða sér sem ein eining með eina neikvæða hleðslu. {Ca²⁺} þarf tvær slíkar.',
    question: 'Hvernig er formúla kalsíumnítrats skrifuð?',
    options: [
      { id: 'one', label: '{CaNO₃}' },
      { id: 'atoms', label: '{CaN₂O₆}' },
      { id: 'brackets', label: `{${formulaOf(ca, nitrate)}}` },
    ],
    outcome: 'brackets',
    explanation: [
      'Svigi er settur utan um jónina og talan á eftir honum segir að jónirnar séu tvær.',
      'Í {CaN₂O₆} eru jafnmörg atóm, en þar sést ekki lengur að þetta eru nítratjónir.',
    ],
  },
  {
    id: 'kopar',
    setup:
      'Kopar myndar tvö mismunandi oxíð. {Cu₂O} heitir kopar(I)oxíð og {CuO} heitir kopar(II)oxíð. Oxíðjónin er {O²⁻} í báðum.',
    question: 'Hvað táknar rómverska talan í nafninu?',
    options: [
      { id: 'charge', label: 'Hleðslu hverrar koparjónar' },
      { id: 'copper', label: 'Fjölda koparjóna í formúlunni' },
      { id: 'oxygen', label: 'Fjölda oxíðjóna í formúlunni' },
    ],
    outcome: 'charge',
    explanation: [
      'Í {Cu₂O} hefur hver koparjón einn tappa og í {CuO} hefur hún tvo. Talan er hleðsla jónarinnar en telur ekki jónir.',
      'Kopar, járn og margir aðrir hliðarmálmar mynda fleiri en eina jón. Þá þarf nafnið að segja um hvaða jón er að ræða.',
    ],
  },
  {
    id: 'sameind',
    setup:
      'Kolefni og súrefni eru bæði málmleysingjar. Þau deila rafeindum og mynda sameindir en ekki jónir og til eru bæði {CO} og {CO₂}.',
    question: 'Hvað þarf nafnið þá að segja?',
    options: [
      { id: 'elements', label: 'Aðeins hvaða frumefni þetta eru' },
      { id: 'atoms', label: 'Hve mörg atóm eru af hvoru frumefni' },
      { id: 'charge', label: 'Hleðslu kolefnisins' },
    ],
    outcome: 'atoms',
    explanation: [
      'Hér eru engar hleðslur til að reikna fjöldann eftir. Nafnið telur því atómin með forskeyti: {CO} er kolmónoxíð og {CO₂} er koldíoxíð. Mónó- merkir einn og dí- merkir tveir.',
    ],
  },
];

/** The three ways of naming, side by side, once the last prediction has been made. */
export const THREE_WAYS: { formula: string; name: string; why: string }[] = [
  {
    formula: formulaOf(cation('mg'), anion('f')),
    name: compoundName(cation('mg'), anion('f')),
    why: 'Málmurinn myndar aðeins eina jón: nöfn jónanna duga.',
  },
  {
    formula: formulaOf(cation('cu2'), anion('o')),
    name: compoundName(cation('cu2'), anion('o')),
    why: 'Málmurinn myndar fleiri en eina jón: hleðslan stendur í sviga.',
  },
  {
    formula: 'CO₂',
    name: 'koldíoxíð',
    why: 'Tveir málmleysingjar: forskeyti telja atómin.',
  },
];
