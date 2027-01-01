/**
 * The two practices beside the levels: `Er þetta stuðpúði?` and `Stuðpúði eftir pöntun`.
 *
 * The levels teach how a buffer's pH follows from the ratio of its two forms, and how to
 * weigh one out. Three things a student of the chapter is also asked were practised
 * nowhere: which mixtures are buffers at all, what the pH becomes when a strong acid or
 * base is added, and how much of the two forms an order needs to stand what is added to
 * it. The first practice is the first of these and stands before the levels; the second
 * is the other two and stands after them.
 *
 * **Every number on these screens is worked out here**, from `engine/blanda.ts`. A glass
 * is what was put into it; whether it is a buffer, what it reads and what the test does
 * to it follow from that. A problem is its givens; its answer, the values its usual slips
 * make and the model recipe follow from them. Only the words are written. Each pKa is the
 * one `data/problems.ts` carries for that pair, which `appendix-d-conformance.test.ts`
 * holds to the book.
 *
 * A first wrong try is told what is wrong with the student's own answer and never the
 * answer (`docs/game-ux-standard.md`). For a recipe that is what its own test showed.
 */

import { countForm, formatDecimal } from '@shared/utils';

import {
  formsOf,
  hendersonPH,
  isBuffer,
  modelRecipe,
  orderRatio,
  pHOf,
  shown,
  testRecipe,
  withAdded,
  type Mixture,
  type OrderSpec,
  type PairSpec,
  type Reagent,
  type RecipeTest,
} from '../engine/blanda';
import { RATIO_METHOD, RATIO_SLIP_TEXT, ratioSlip } from '../engine/slips';
import { BUFFER_PROBLEMS } from './problems';

// ───────────────────────────────────── numbers ─────────────────────────────────────

/** A pH as the screens print it. */
export const ph = (value: number): string => formatDecimal(value, 2);

/** A given amount or volume, to two significant figures: 0,050, 0,30, 5,0, 10. */
export function twoSig(value: number): string {
  if (value === 0) return '0';
  const decimals = Math.max(0, 1 - Math.floor(Math.log10(Math.abs(value)) + 1e-9));
  return formatDecimal(value, decimals);
}

/** A number the student typed, or a sum of two: as written, three figures at most. */
export const written = (value: number): string => formatDecimal(Number(value.toPrecision(3)));

const capital = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);

// ────────────────────────────────────── pairs ──────────────────────────────────────

export type PairId = 'acetate' | 'formate' | 'phosphate' | 'ammonium';

export interface Pair {
  id: PairId;
  spec: PairSpec;
  /** The two substances that are weighed out, as a sentence names them. */
  words: string;
  /** The two substances after `mól af`. */
  acidDative: string;
  baseDative: string;
  /** The two forms in the solution. */
  acidForm: string;
  baseForm: string;
}

/** The pKa `data/problems.ts` carries for a pair, by the problem that poses it. */
function pKaOf(problemId: number): number {
  const problem = BUFFER_PROBLEMS.find((entry) => entry.id === problemId);
  if (!problem) throw new Error(`No buffer problem ${problemId} to take a pKa from.`);
  return problem.pKa;
}

export const PAIRS: Record<PairId, Pair> = {
  acetate: {
    id: 'acetate',
    spec: { pKa: pKaOf(1), acidCharge: 0 },
    words: 'ediksýra og natríumasetat',
    acidDative: 'ediksýru (CH₃COOH)',
    baseDative: 'natríumasetati (CH₃COONa)',
    acidForm: 'CH₃COOH',
    baseForm: 'CH₃COO⁻',
  },
  phosphate: {
    id: 'phosphate',
    spec: { pKa: pKaOf(2), acidCharge: -1 },
    words: 'NaH₂PO₄ og Na₂HPO₄',
    acidDative: 'NaH₂PO₄',
    baseDative: 'Na₂HPO₄',
    acidForm: 'H₂PO₄⁻',
    baseForm: 'HPO₄²⁻',
  },
  ammonium: {
    id: 'ammonium',
    spec: { pKa: pKaOf(3), acidCharge: 1 },
    words: 'ammóníumklóríð og ammóníak',
    acidDative: 'ammóníumklóríði (NH₄Cl)',
    baseDative: 'ammóníaki (NH₃)',
    acidForm: 'NH₄⁺',
    baseForm: 'NH₃',
  },
  formate: {
    id: 'formate',
    spec: { pKa: pKaOf(4), acidCharge: 0 },
    words: 'maurasýra og natríumformat',
    acidDative: 'maurasýru (HCOOH)',
    baseDative: 'natríumformati (HCOONa)',
    acidForm: 'HCOOH',
    baseForm: 'HCOO⁻',
  },
};

// ───────────────────────────────── teaching pages ─────────────────────────────────

export type TeachBlock =
  | { kind: 'text'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'formula'; lines: string[] };

export interface TeachPage {
  title: string;
  blocks: TeachBlock[];
}

// ──────────────────────────── Er þetta stuðpúði?: the glasses ────────────────────────────

export const SORT_TITLE = 'Er þetta stuðpúði?';

/** L in every glass, and the mól of strong acid or base its test adds. */
export const GLASS_VOLUME = 0.1;
export const TEST_MOLES = 0.001;

type Substance = 'CH3COOH' | 'CH3COONa' | 'HCl' | 'NaCl' | 'NH3' | 'NH4Cl' | 'NaOH';

const SUBSTANCES: Record<
  Substance,
  {
    dative: string;
    formula: string;
    pair?: PairId;
    field: 'acidForm' | 'baseForm' | 'hcl' | 'naoh' | 'nacl';
  }
> = {
  CH3COOH: { dative: 'ediksýru', formula: 'CH₃COOH', pair: 'acetate', field: 'acidForm' },
  CH3COONa: { dative: 'natríumasetati', formula: 'CH₃COONa', pair: 'acetate', field: 'baseForm' },
  HCl: { dative: 'saltsýru', formula: 'HCl', field: 'hcl' },
  NaCl: { dative: 'natríumklóríði', formula: 'NaCl', field: 'nacl' },
  NH3: { dative: 'ammóníaki', formula: 'NH₃', pair: 'ammonium', field: 'baseForm' },
  NH4Cl: { dative: 'ammóníumklóríði', formula: 'NH₄Cl', pair: 'ammonium', field: 'acidForm' },
  NaOH: { dative: 'natríumhýdroxíði', formula: 'NaOH', field: 'naoh' },
};

/** What a glass reads: at the start, and after the test's acid and its base. */
export interface Readings {
  before: number;
  afterAcid: number;
  afterBase: number;
}

function readingsOf(mixture: Mixture): Readings {
  return {
    before: shown(pHOf(mixture)),
    afterAcid: shown(pHOf(withAdded(mixture, 'HCl', TEST_MOLES))),
    afterBase: shown(pHOf(withAdded(mixture, 'NaOH', TEST_MOLES))),
  };
}

/** The mixture a list of substances makes, each amount in mmól. */
function mixtureOf(parts: [Substance, number][]): Mixture {
  const mixture: Mixture = { volume: GLASS_VOLUME };
  for (const [substance, mmol] of parts) {
    const { pair, field } = SUBSTANCES[substance];
    if (pair) {
      const spec = PAIRS[pair].spec;
      if (mixture.pair && mixture.pair !== spec) {
        throw new Error('A glass holds one weak pair at most.');
      }
      mixture.pair = spec;
    }
    mixture[field] = (mixture[field] ?? 0) + mmol / 1000;
  }
  return mixture;
}

/** What is left of the two forms once the strong acid and base have reacted, in mmól. */
interface Left {
  acid: string;
  base: string;
}

interface GlassSource {
  parts: [Substance, number][];
  why: (left: Left) => string;
}

export interface Glass {
  id: string;
  /** What was put into the glass, one line a substance. */
  contents: string[];
  mixture: Mixture;
  buffer: boolean;
  readings: Readings;
  why: string;
}

const FIRST_GLASS: [Substance, number][] = [
  ['CH3COOH', 10],
  ['CH3COONa', 10],
];

/**
 * The saltsýra of the second glass: as much as gives the first glass's reading. The two
 * then read the same and behave as differently as two solutions can, which is the point
 * of setting them side by side. (At 0,10 M the acid would hardly move in the test and
 * look like a buffer: there is so much of it that a millimól changes little.)
 */
const SAME_READING_HCL = Math.pow(10, -pHOf(mixtureOf(FIRST_GLASS))) * GLASS_VOLUME * 1000;

const GLASS_SOURCES: GlassSource[] = [
  {
    parts: FIRST_GLASS,
    why: () =>
      'Ediksýran eyðir OH⁻ og asetatjónin tekur við H⁺. Bæði formin eru í glasinu í sama magni, svo pH hreyfist varla.',
  },
  {
    parts: [
      ['HCl', SAME_READING_HCL],
      ['NaCl', 10],
    ],
    why: () =>
      'pH er það sama og í fyrsta glasinu, en hér er ekkert sem tekur við H⁺ eða eyðir OH⁻. Saltsýra er sterk sýra og jónin hennar, Cl⁻, tekur ekki við H⁺. Lausnin hagar sér eins og hreint vatn.',
  },
  {
    parts: [['CH3COOH', 10]],
    why: () =>
      'Hér er veika sýran ein. Hún eyðir OH⁻, en samoka basann vantar til að taka við H⁺. pH hreyfist nærri heila einingu í hvora átt.',
  },
  {
    parts: [
      ['NH3', 10],
      ['NH4Cl', 10],
    ],
    why: () =>
      'Ammóníak er veikur basi og tekur við H⁺. Ammóníumjónin, samoka sýra þess, eyðir OH⁻. Þetta er stuðpúði við basískt pH.',
  },
  {
    parts: [['CH3COONa', 10]],
    why: () =>
      'Asetatjónin tekur við H⁺, en engin ediksýra er í glasinu til að eyða OH⁻. Basinn er einn, eins og sýran var ein í þriðja glasinu.',
  },
  {
    parts: [
      ['CH3COOH', 10],
      ['NaOH', 5],
    ],
    why: (left) =>
      `NaOH hlutleysir helminginn af ediksýrunni: CH₃COOH + OH⁻ → CH₃COO⁻ + H₂O. Eftir standa ${left.acid} mmól af ediksýru og ${left.base} mmól af asetatjónum: bæði formin, en minna af þeim en í fyrsta glasinu, svo pH hreyfist meira.`,
  },
  {
    parts: [
      ['CH3COOH', 10],
      ['NaOH', 10],
    ],
    why: () =>
      'NaOH hlutleysir alla ediksýruna. Eftir standa aðeins asetatjónir: þetta er sama lausn og í fimmta glasinu.',
  },
  {
    parts: [
      ['NH3', 10],
      ['HCl', 5],
    ],
    why: (left) =>
      `Saltsýran breytir helmingnum af ammóníakinu í ammóníumjónir: NH₃ + H⁺ → NH₄⁺. Eftir standa ${left.base} mmól af ammóníaki og ${left.acid} mmól af ammóníumjónum, svo þetta er stuðpúði.`,
  },
];

export const GLASSES: Glass[] = GLASS_SOURCES.map((source, index) => {
  const mixture = mixtureOf(source.parts);
  const forms = formsOf(mixture);
  return {
    id: `glas-${index + 1}`,
    contents: source.parts.map(
      ([substance, mmol]) =>
        `${twoSig(mmol)} mmól af ${SUBSTANCES[substance].dative} (${SUBSTANCES[substance].formula})`
    ),
    mixture,
    buffer: isBuffer(mixture),
    readings: readingsOf(mixture),
    why: source.why({ acid: twoSig(forms.acid * 1000), base: twoSig(forms.base * 1000) }),
  };
});

/** The menu card's line under the title. */
export const SORT_SUBTITLE =
  'Átta lausnir, hver í sínu glasi. Hverjar þeirra eru stuðpúðar og hverjar ekki?';

export const GLASS_LEAD = `Í ${twoSig(GLASS_VOLUME * 1000)} mL af lausn eru:`;
export const GLASS_READS = (glass: Glass): string =>
  `pH lausnarinnar er ${ph(glass.readings.before)}.`;
export const GLASS_QUESTION = 'Er þetta stuðpúði?';

export const GLASS_OPTIONS = [
  { id: 'buffer', label: 'Stuðpúði' },
  { id: 'not', label: 'Ekki stuðpúði' },
] as const;

export const glassAnswer = (glass: Glass): 'buffer' | 'not' => (glass.buffer ? 'buffer' : 'not');

export const glassName = (number: number): string => `Glas ${number}`;

/** A two-option item has one try, so a wrong pick is told the answer at once. */
export const rightAnswer = (words: string): string =>
  `Rétt svar: ${words}${words.endsWith('.') ? '' : '.'}`;

/** The three readings of a glass's test, as the table under its verdict names them. */
export const TEST_LABELS = {
  caption: 'Glasið prófað',
  reading: 'Mæling',
  glass: 'Glasið',
  water: 'Hreint vatn',
  before: 'pH í byrjun',
  afterAcid: `Eftir ${twoSig(TEST_MOLES * 1000)} mmól af HCl`,
  afterBase: `Eftir ${twoSig(TEST_MOLES * 1000)} mmól af NaOH`,
};

/** What the test does to water alone: the measure every glass is read against. */
export const WATER: Readings = readingsOf({ volume: GLASS_VOLUME });

export const SORT_TEACHING: TeachPage = {
  title: 'Hvað þarf stuðpúði?',
  blocks: [
    {
      kind: 'text',
      text: 'Stuðpúði er lausn sem heldur pH nærri óbreyttu þótt svolitlu af sterkri sýru eða sterkum basa sé bætt út í hana.',
    },
    { kind: 'text', text: 'Til þess þarf tvennt að vera í lausninni í einu, í svipuðu magni:' },
    {
      kind: 'list',
      items: [
        'veik sýra, HA, sem eyðir OH⁻: HA + OH⁻ → A⁻ + H₂O',
        'samoka basi hennar, A⁻, sem tekur við H⁺: A⁻ + H⁺ → HA',
      ],
    },
    {
      kind: 'text',
      text: 'Tvær leiðir gefa bæði formin. Önnur er að blanda veikri sýru við salt hennar eða veikum basa við salt hans. Hin er að hlutleysa hluta af veikri sýru með sterkum basa eða hluta af veikum basa með sterkri sýru.',
    },
    {
      kind: 'text',
      text: 'Gáðu að því úr hvaða sýru jónin er. Jón sterkrar sýru, eins og NO₃⁻ úr saltpéturssýru, tekur ekki við H⁺.',
    },
    {
      kind: 'text',
      text: `Hér á eftir koma átta glös með ${twoSig(GLASS_VOLUME * 1000)} mL af lausn. Segðu um hvert þeirra hvort það er stuðpúði. Svo er glasið prófað: ${twoSig(TEST_MOLES * 1000)} mmól af HCl fer í eitt sýni og ${twoSig(TEST_MOLES * 1000)} mmól af NaOH í annað. Í hreinu vatni fer pH þá úr ${ph(WATER.before)} í ${ph(WATER.afterAcid)} með sýrunni og í ${ph(WATER.afterBase)} með basanum.`,
    },
  ],
};

export const SORT_CLOSING =
  'Stuðpúði þarf bæði formin í lausninni: veika sýru og samoka basa hennar. Hvorugt þeirra dugar eitt.';

// ─────────────────────── Stuðpúði eftir pöntun: pH after an addition ───────────────────────

export const ORDER_TITLE = 'Stuðpúði eftir pöntun';

/** How close a typed pH has to be. */
export const PH_TOLERANCE = 0.02;

interface AdditionSource {
  id: string;
  pair: PairId;
  /** L, and the mól of the two forms in it. */
  volume: number;
  acid: number;
  base: number;
  reagent: Reagent;
  added: number;
}

export interface Addition extends AdditionSource {
  /** The reading before the addition. */
  before: number;
  /** The two forms after it. */
  acidAfter: number;
  baseAfter: number;
  /** What a student works out, by Henderson-Hasselbalch on the amounts. */
  answer: number;
  /** The same from the charge balance: the two agree, which a test holds. */
  exact: number;
  /** What the usual slips give. */
  slips: {
    /** Only one of the two forms changed. */
    oneForm: number[];
    /** The right amounts with the ratio upside down. */
    inverted: number;
    /** The strong acid or base as if it went into water. */
    strongAlone: number;
  };
}

function additionOf(source: AdditionSource): Addition {
  const { pKa } = PAIRS[source.pair].spec;
  const acidic = source.reagent === 'HCl';
  const acidAfter = source.acid + (acidic ? source.added : -source.added);
  const baseAfter = source.base + (acidic ? -source.added : source.added);
  if (acidAfter <= 0 || baseAfter <= 0) {
    throw new Error(`${source.id}: the addition uses up one of the two forms.`);
  }
  const glass: Mixture = {
    volume: source.volume,
    pair: PAIRS[source.pair].spec,
    acidForm: source.acid,
    baseForm: source.base,
  };
  const strong = source.added / source.volume;
  return {
    ...source,
    before: hendersonPH(pKa, source.acid, source.base),
    acidAfter,
    baseAfter,
    answer: hendersonPH(pKa, acidAfter, baseAfter),
    exact: pHOf(withAdded(glass, source.reagent, source.added)),
    slips: {
      oneForm: [hendersonPH(pKa, source.acid, baseAfter), hendersonPH(pKa, acidAfter, source.base)],
      inverted: hendersonPH(pKa, baseAfter, acidAfter),
      strongAlone: acidic ? -Math.log10(strong) : 14 + Math.log10(strong),
    },
  };
}

export const ADDITIONS: Addition[] = [
  additionOf({
    id: 'add-acid',
    pair: 'acetate',
    volume: 1,
    acid: 0.05,
    base: 0.05,
    reagent: 'HCl',
    added: 0.01,
  }),
  additionOf({
    id: 'add-base',
    pair: 'ammonium',
    volume: 0.5,
    acid: 0.1,
    base: 0.05,
    reagent: 'NaOH',
    added: 0.02,
  }),
];

/** The second time through: the other pair with each reagent, in other amounts. */
export const ADDITIONS_AGAIN: Addition[] = [
  additionOf({
    id: 'add-acid',
    pair: 'ammonium',
    volume: 1,
    acid: 0.05,
    base: 0.1,
    reagent: 'HCl',
    added: 0.02,
  }),
  additionOf({
    id: 'add-base',
    pair: 'acetate',
    volume: 0.5,
    acid: 0.08,
    base: 0.06,
    reagent: 'NaOH',
    added: 0.03,
  }),
];

export function additionLead(item: Addition): string {
  const pair = PAIRS[item.pair];
  return `Í ${twoSig(item.volume)} L af stuðpúða eru ${twoSig(item.acid)} mól af ${pair.acidForm} og ${twoSig(item.base)} mól af ${pair.baseForm} (pKa = ${ph(pair.spec.pKa)}). Út í hann er bætt ${twoSig(item.added)} ${countForm(item.added, 'móli', 'mólum')} af ${item.reagent}.`;
}

export const ADDITION_QUESTION = 'Hvert verður pH?';
export const ADDITION_LABEL = 'pH';
export const ADDITION_FIELD = 'pH eftir viðbótina';
export const TWO_DECIMALS = 'Tveir aukastafir.';
export const additionAnswer = (item: Addition): string => `pH = ${ph(item.answer)}`;

export const gradeAddition = (item: Addition, value: number): boolean =>
  Number.isFinite(value) && Math.abs(value - item.answer) <= PH_TOLERANCE + 1e-9;

/** What a wrong pH is told about itself: the slip it is, or else the method. */
export function additionVerdict(item: Addition, value: number): string {
  const { acidForm, baseForm } = PAIRS[item.pair];
  const acidic = item.reagent === 'HCl';
  const near = (target: number, by: number) => Math.abs(value - target) <= by;
  // What the strong acid or base does to the pair, in the item's own formulas.
  const change = acidic
    ? `H⁺ fækkar mólum ${baseForm} og fjölgar mólum ${acidForm}`
    : `OH⁻ fækkar mólum ${acidForm} og fjölgar mólum ${baseForm}`;

  if (near(item.before, 0.015)) {
    return acidic
      ? `Þetta er pH áður en sýrunni var bætt í. ${change}. Þá breytist hlutfallið.`
      : `Þetta er pH áður en basanum var bætt í. ${change}. Þá breytist hlutfallið.`;
  }
  if (acidic ? value > item.before : value < item.before) {
    return acidic
      ? `Sýru var bætt í, svo pH á að lækka, en hjá þér hækkar það. ${change}. Gáðu líka að hlutfallinu: n(${baseForm}) stendur fyrir ofan strik.`
      : `Basa var bætt í, svo pH á að hækka, en hjá þér lækkar það. ${change}. Gáðu líka að hlutfallinu: n(${baseForm}) stendur fyrir ofan strik.`;
  }
  if (near(item.slips.strongAlone, 0.03)) {
    return acidic
      ? `Þetta pH fengist ef sýran færi í hreint vatn. Í stuðpúðanum tekur ${baseForm} við öllu H⁺.`
      : `Þetta pH fengist ef basinn færi í hreint vatn. Í stuðpúðanum eyðir ${acidForm} öllu OH⁻.`;
  }
  if (item.slips.oneForm.some((slip) => near(slip, 0.012))) {
    return `Í útreikningnum breyttust aðeins mól annars efnisins. ${change} um jafnmikið.`;
  }
  if (near(item.slips.inverted, 0.012)) {
    return `Hlutfallið snýr öfugt: n(${baseForm}) stendur fyrir ofan strik og n(${acidForm}) fyrir neðan.`;
  }
  return `Finndu fyrst mólin eftir viðbótina: ${change} um jafnmikið. Settu þau svo inn í pH = pKa + log( n(${baseForm}) / n(${acidForm}) ).`;
}

export function additionWhy(item: Addition): string {
  const pair = PAIRS[item.pair];
  return `Eftir viðbótina eru ${twoSig(item.acidAfter)} mól af ${pair.acidForm} og ${twoSig(item.baseAfter)} mól af ${pair.baseForm}. pH = ${ph(pair.spec.pKa)} + log(${twoSig(item.baseAfter)} / ${twoSig(item.acidAfter)}) = ${ph(item.answer)}.`;
}

// ───────────────────────── Stuðpúði eftir pöntun: three buffers ─────────────────────────

/** Three buffers of one pair and one pH, with different amounts, and one addition. */
const CAPACITY_SOURCE = {
  pair: 'acetate' as PairId,
  volume: 1,
  each: [0.01, 0.05, 0.3],
  names: ['A', 'B', 'C'],
  reagent: 'HCl' as Reagent,
  added: 0.01,
  limit: 0.1,
};

export interface CapacityRow {
  name: string;
  each: number;
  before: number;
  after: number;
  shift: number;
  holds: boolean;
}

export const CAPACITY_ROWS: CapacityRow[] = CAPACITY_SOURCE.each.map((each, index) => {
  const glass: Mixture = {
    volume: CAPACITY_SOURCE.volume,
    pair: PAIRS[CAPACITY_SOURCE.pair].spec,
    acidForm: each,
    baseForm: each,
  };
  const before = shown(pHOf(glass));
  const after = shown(pHOf(withAdded(glass, CAPACITY_SOURCE.reagent, CAPACITY_SOURCE.added)));
  const shift = shown(Math.abs(after - before));
  return {
    name: CAPACITY_SOURCE.names[index],
    each,
    before,
    after,
    shift,
    holds: shift <= CAPACITY_SOURCE.limit + 1e-9,
  };
});

const capacityAdded = `${twoSig(CAPACITY_SOURCE.added)} mól`;

/** The columns of the three buffers' table. */
export const CAPACITY_LABELS = {
  caption: 'Stuðpúðarnir þrír',
  name: 'Stuðpúði',
  before: 'pH í byrjun',
  after: `Eftir ${CAPACITY_SOURCE.reagent}`,
  shift: 'Breyting',
};

/** What the reason under the three buffers says of A and B, held by a test. */
export const CAPACITY_SHARES = CAPACITY_SOURCE.each.map((each) => CAPACITY_SOURCE.added / each);

const CAPACITY_OPTIONS: { id: string; label: string; holds: boolean[]; look: string }[] = [
  { id: 'c', label: 'Aðeins í C', holds: [false, false, true], look: '' },
  {
    id: 'bc',
    label: 'Í B og C',
    holds: [false, true, true],
    look: `Reiknaðu B: þar eru ${twoSig(CAPACITY_SOURCE.each[1])} mól af CH₃COO⁻ og H⁺ breytir ${twoSig(CAPACITY_SOURCE.added)} ${countForm(CAPACITY_SOURCE.added, 'móli', 'mólum')} af þeim í CH₃COOH. Hvert verður pH þá?`,
  },
  {
    id: 'abc',
    label: 'Í öllum þremur',
    holds: [true, true, true],
    look: `Skoðaðu A: þar eru ${twoSig(CAPACITY_SOURCE.each[0])} mól af CH₃COO⁻ og ${capacityAdded} af H⁺ bætast við. Hvað verður þá eftir af CH₃COO⁻?`,
  },
];

function capacityRight(): string {
  const holds = CAPACITY_ROWS.map((row) => row.holds);
  const right = CAPACITY_OPTIONS.find((option) =>
    option.holds.every((value, index) => value === holds[index])
  );
  if (!right) throw new Error('No option says which of the three buffers hold.');
  return right.id;
}

// ─────────────────────────── Stuðpúði eftir pöntun: the orders ───────────────────────────

/** How close a typed ratio has to be: the three per cent `engine/slips.ts` reads a slip by. */
export const RATIO_TOLERANCE = 0.03;

interface OrderSource {
  number: number;
  /** The pair that fills the order, and the three the student chooses between. */
  pair: PairId;
  choices: PairId[];
  volume: number;
  targetPH: number;
  window: number;
  reagent: Reagent;
  added: number;
  limit: number;
  cap: number;
}

export interface Order extends OrderSource {
  spec: OrderSpec;
  ratio: number;
  /** A recipe that fills the order, and what its test shows. */
  model: { acid: number; base: number };
  modelTest: RecipeTest;
  /** The order as its card states it. */
  title: string;
  lines: string[];
}

function orderOf(source: OrderSource): Order {
  const spec: OrderSpec = {
    pair: PAIRS[source.pair].spec,
    volume: source.volume,
    targetPH: source.targetPH,
    window: source.window,
    reagent: source.reagent,
    added: source.added,
    limit: source.limit,
    cap: source.cap,
  };
  // The pair that fills the order is the one nearest its pH, and the only one of the
  // three within a unit of it: a choice with two defensible answers cannot ship.
  const distance = (id: PairId) => Math.abs(source.targetPH - PAIRS[id].spec.pKa);
  for (const id of source.choices) {
    if (id === source.pair ? distance(id) > 1 : distance(id) <= 1) {
      throw new Error(`Pöntun ${source.number}: ${id} makes the choice of pair unclear.`);
    }
  }
  const model = modelRecipe(spec);
  return {
    ...source,
    spec,
    ratio: orderRatio(spec),
    model,
    modelTest: testRecipe(spec, model.acid, model.base),
    title: `Pöntun ${source.number}`,
    lines: [
      `${twoSig(source.volume)} L af stuðpúða með pH ${ph(source.targetPH)} (± ${ph(source.window)})`,
      `Þolir ${twoSig(source.added)} mól af ${source.reagent}: pH breytist í mesta lagi um ${ph(source.limit)}`,
      `Í mesta lagi ${twoSig(source.cap)} mól af efnum samtals`,
    ],
  };
}

export const ORDERS: Order[] = [
  orderOf({
    number: 1,
    pair: 'acetate',
    choices: ['formate', 'acetate', 'phosphate'],
    volume: 1,
    targetPH: 5,
    window: 0.05,
    reagent: 'HCl',
    added: 0.01,
    limit: 0.1,
    cap: 0.5,
  }),
  orderOf({
    number: 2,
    pair: 'phosphate',
    choices: ['ammonium', 'acetate', 'phosphate'],
    volume: 0.5,
    targetPH: 7.4,
    window: 0.05,
    reagent: 'NaOH',
    added: 0.005,
    limit: 0.1,
    cap: 0.25,
  }),
];

/** The orders of the second time through: another pair in each. */
export const ORDERS_AGAIN: Order[] = [
  orderOf({
    number: 1,
    pair: 'formate',
    choices: ['phosphate', 'acetate', 'formate'],
    volume: 1,
    targetPH: 3.5,
    window: 0.05,
    reagent: 'HCl',
    added: 0.01,
    limit: 0.1,
    cap: 0.5,
  }),
  orderOf({
    number: 2,
    pair: 'ammonium',
    choices: ['phosphate', 'ammonium', 'acetate'],
    volume: 0.5,
    targetPH: 9,
    window: 0.05,
    reagent: 'NaOH',
    added: 0.005,
    limit: 0.1,
    cap: 0.25,
  }),
];

export const gradeRatio = (order: Order, value: number): boolean =>
  Number.isFinite(value) &&
  value > 0 &&
  Math.abs(value - order.ratio) / order.ratio <= RATIO_TOLERANCE;

/** What a wrong ratio is told: the slip `engine/slips.ts` reads it as, or else the method. */
export function ratioVerdict(order: Order, value: number): string {
  const slip = ratioSlip(value, order.targetPH, PAIRS[order.pair].spec.pKa);
  return slip ? RATIO_SLIP_TEXT[slip] : RATIO_METHOD;
}

/** What a recipe's test showed, as the table under its verdict reads. */
export const RECIPE_LABELS = {
  /** Whose recipe the table tests: the student's own, or the one printed as an answer. */
  own: 'Þín uppskrift prófuð',
  model: 'Uppskriftin í svarinu prófuð',
  before: 'pH í byrjun',
  after: (order: Order) => `Eftir ${twoSig(order.added)} mól af ${order.reagent}`,
  shift: 'Breyting',
};

/** What a recipe that does not fill the order is told: what its own test showed. */
export function recipeVerdict(order: Order, test: RecipeTest): string {
  const said: string[] = [];
  const moved = `${ph(test.shift)}, meira en ${ph(order.limit)}`;
  if (!test.startsRight) {
    said.push(
      `pH uppskriftarinnar er ${ph(test.before)}, en pöntunin biður um ${ph(order.targetPH)} (± ${ph(order.window)}).`,
      test.before < order.targetPH
        ? 'Það þarf meira af basanum á móti sýrunni.'
        : 'Það þarf minna af basanum á móti sýrunni.'
    );
    if (!test.holds) {
      said.push(`Við ${twoSig(order.added)} mól af ${order.reagent} breytist pH líka um ${moved}.`);
    }
  } else if (!test.holds) {
    said.push(
      `pH byrjar í ${ph(test.before)} og fer í ${ph(test.after)} við ${twoSig(order.added)} mól af ${order.reagent}. Það er breyting um ${moved}.`,
      'Hlutfallið er rétt, en það þarf fleiri mól af báðum efnum.'
    );
  }
  if (!test.withinCap) {
    said.push(
      `Uppskriftin notar ${written(test.total)} mól, en nota má í mesta lagi ${twoSig(order.cap)} mól.`
    );
  }
  return said.join(' ');
}

/** The model recipe, printed where a second wrong try has to print one. */
export function modelWords(order: Order): string {
  const pair = PAIRS[order.pair];
  return `${twoSig(order.model.acid)} mól af ${pair.acidDative} og ${twoSig(order.model.base)} mól af ${pair.baseDative}`;
}

/** Many recipes fill an order, so the one printed is an example. */
export const modelAnswer = (order: Order): string => `Rétt svar, til dæmis: ${modelWords(order)}`;

export const RECIPE_WHY =
  'Hlutfallið stillir pH. Magnið ræður því hvað stuðpúðinn þolir: því fleiri mól af báðum formum, því minna hreyfist pH.';

export const RECIPE_EMPTY = 'Sláðu inn mól af báðum efnum, t.d. 0,12.';
export const RECIPE_UNREADABLE =
  'Þetta er ekki hægt að lesa sem tvær tölur. Skrifaðu mólin með kommu, t.d. 0,12.';
export const ENTRY_EMPTY = 'Sláðu töluna inn í reitinn, t.d. 4,25.';
export const ENTRY_UNREADABLE =
  'Þetta er ekki hægt að lesa sem tölu. Skrifaðu töluna með kommu, t.d. 4,25.';

// ───────────────────────────────────── the items ─────────────────────────────────────

export interface ChoiceOption {
  id: string;
  label: string;
  /** What a first wrong pick of this option is told. */
  look: string;
}

export type OrderItem =
  | { kind: 'addition'; id: string; item: Addition }
  | {
      kind: 'choice';
      id: string;
      order?: Order;
      lead: string;
      list?: string[];
      after?: string;
      question: string;
      options: ChoiceOption[];
      right: string;
      why: string;
      /** The three buffers' readings, shown once the answer is out. */
      rows?: CapacityRow[];
    }
  | { kind: 'ratio'; id: string; order: Order; lead: string; question: string }
  | { kind: 'recipe'; id: string; order: Order; lead: string; question: string };

const capacityItem: OrderItem = {
  kind: 'choice',
  id: 'capacity',
  lead: `Þrír stuðpúðar úr ediksýru og natríumasetati, hver í ${twoSig(CAPACITY_SOURCE.volume)} L og allir með pH ${ph(CAPACITY_ROWS[0].before)}:`,
  list: CAPACITY_ROWS.map((row) => `${row.name}: ${twoSig(row.each)} mól af hvoru formi`),
  after: `Út í hvern þeirra er bætt ${twoSig(CAPACITY_SOURCE.added)} ${countForm(CAPACITY_SOURCE.added, 'móli', 'mólum')} af ${CAPACITY_SOURCE.reagent}.`,
  question: `Í hverjum þeirra breytist pH um ${ph(CAPACITY_SOURCE.limit)} eða minna?`,
  options: CAPACITY_OPTIONS.map(({ id, label, look }) => ({ id, label, look })),
  right: capacityRight(),
  why: 'Allir þrír byrja í sama pH, en stuðpúðagetan er ólík. Í A eyðir saltsýran öllum basanum og stuðpúðinn er búinn. Í B fer fimmtungur hans. Í C er svo mikið af báðum formum að pH hreyfist varla.',
  rows: CAPACITY_ROWS,
};

function pairLead(order: Order): string {
  const pair = PAIRS[order.pair];
  return `Parið: ${pair.words}, pKa ${ph(pair.spec.pKa)}.`;
}

function orderItems(order: Order): OrderItem[] {
  const pair = PAIRS[order.pair];
  const away = (id: PairId) => ph(Math.abs(order.targetPH - PAIRS[id].spec.pKa));
  return [
    {
      kind: 'choice',
      id: `pair-${order.number}`,
      order,
      lead: '',
      question: 'Hvaða par hentar í pöntunina?',
      options: order.choices.map((id) => ({
        id,
        label: `${capital(PAIRS[id].words)} (pKa ${ph(PAIRS[id].spec.pKa)})`,
        look: `pKa þessa pars er ${ph(PAIRS[id].spec.pKa)}, sem er ${away(id)} frá ${ph(order.targetPH)}. Stuðpúði heldur pH aðeins innan við eina einingu frá pKa.`,
      })),
      right: order.pair,
      why: `pKa parsins er ${ph(pair.spec.pKa)}, aðeins ${away(order.pair)} frá ${ph(order.targetPH)}. Þá er nóg af báðum formum í lausninni til að taka við bæði sýru og basa.`,
    },
    {
      kind: 'ratio',
      id: `ratio-${order.number}`,
      order,
      lead: pairLead(order),
      question: 'Hvert á hlutfallið [Basi]/[Sýra] að vera?',
    },
    {
      kind: 'recipe',
      id: `recipe-${order.number}`,
      order,
      lead: `${pairLead(order)} Hlutfallið [Basi]/[Sýra] á að vera ${ph(order.ratio)}.`,
      question: `Hve mörg mól af hvoru efni fara í ${twoSig(order.volume)} L?`,
    },
  ];
}

export const RATIO_LABEL = '[Basi]/[Sýra]';
export const RATIO_FIELD = 'Hlutfall [Basi]/[Sýra]';

export function ratioWhy(order: Order): string {
  const { pKa } = PAIRS[order.pair].spec;
  const diff = order.targetPH - pKa;
  return `[Basi]/[Sýra] = 10^(${ph(order.targetPH)} − ${ph(pKa)}) = 10^(${ph(diff)}) = ${ph(order.ratio)}. Það þarf ${ph(order.ratio)} mól af basanum á móti hverju móli af sýrunni.`;
}

export const recipeFields = (order: Order): { acid: string; base: string } => ({
  acid: `Mól af ${PAIRS[order.pair].acidDative}`,
  base: `Mól af ${PAIRS[order.pair].baseDative}`,
});

const roundOf = (additions: Addition[], orders: Order[]): OrderItem[] => [
  ...additions.map((item): OrderItem => ({ kind: 'addition', id: item.id, item })),
  capacityItem,
  ...orders.flatMap(orderItems),
];

/** What the practice poses, the first time through and the next; the three buffers stay. */
export const ORDER_ROUNDS: OrderItem[][] = [
  roundOf(ADDITIONS, ORDERS),
  roundOf(ADDITIONS_AGAIN, ORDERS_AGAIN),
];
export const ORDER_ITEMS: OrderItem[] = ORDER_ROUNDS[0];

/** The teaching page that stands before the item at an index, if one does. */
export const ORDER_TEACHING: Record<number, TeachPage> = {
  0: {
    title: 'Hvað þolir stuðpúði?',
    blocks: [
      {
        kind: 'text',
        text: 'Þegar sterkri sýru er bætt í stuðpúða tekur samoka basinn við öllu H⁺. Mólum hans fækkar um það sem bætt var í og mólum sýrunnar fjölgar um jafnmikið. Sterkur basi verkar á hinn veginn: veika sýran eyðir öllu OH⁻, mólum hennar fækkar og mólum basans fjölgar um jafnmikið.',
      },
      { kind: 'formula', lines: ['A⁻ + H⁺ → HA', 'HA + OH⁻ → A⁻ + H₂O'] },
      {
        kind: 'text',
        text: 'Nýja pH-gildið fæst svo úr nýju mólunum. Rúmmálið er það sama fyrir bæði formin, svo mólin má nota beint:',
      },
      { kind: 'formula', lines: ['pH = pKa + log( n(A⁻) / n(HA) )'] },
      {
        kind: 'text',
        text: 'Stuðpúðageta segir hve miklu af sýru eða basa má bæta í stuðpúða áður en pH breytist verulega. Hún fer eftir magni formanna tveggja: því meira sem er af báðum, því minna hreyfist pH. Þegar annað formið klárast er stuðpúðinn búinn.',
      },
    ],
  },
  [ADDITIONS.length + 1]: {
    title: 'Stuðpúði eftir pöntun',
    blocks: [
      {
        kind: 'text',
        text: 'Sá sem pantar stuðpúða segir hvaða pH hann á að hafa og hvað hann á að þola. Þá þarf að ákveða þrennt:',
      },
      {
        kind: 'list',
        items: [
          'Parið: veik sýra með pKa sem næst pH-gildinu og aldrei lengra en eina einingu frá því.',
          'Hlutfallið: [Basi]/[Sýra] = 10^(pH − pKa) stillir pH.',
          'Magnið: því fleiri mól af báðum formum, því meiri stuðpúðageta.',
        ],
      },
      {
        kind: 'text',
        text: 'Uppskriftin þín er svo prófuð: pH hennar er reiknað, sýrunni eða basanum er bætt í og pH reiknað aftur.',
      },
    ],
  },
};

/** The menu card's line under the title. */
export const ORDER_SUBTITLE =
  'Reiknaðu pH eftir að sýru eða basa er bætt í stuðpúða og settu svo saman tvo stuðpúða eftir pöntun. Uppskriftirnar þínar eru svo prófaðar.';

export const ORDER_CLOSING =
  'Hlutfall formanna stillir pH stuðpúða og magn þeirra ræður stuðpúðagetunni. Hvort tveggja þarf til að afgreiða pöntun.';
