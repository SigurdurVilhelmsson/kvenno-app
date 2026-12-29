/**
 * Hraðatilraunin: Tilraun 2 of EFNA2EH05, Hraði efnahvarfa, at the bench.
 *
 * Þíósúlfat and saltsýra give a precipitate of sulfur. A beaker of Na₂S₂O₃
 * stands on a cross drawn on paper, 20 mL of saltsýra is poured in, and the
 * clock runs until the cross can no longer be seen. There are five mixtures,
 * as the class's worksheet tables them: three with the acid the same, then two
 * more with the þíósúlfat the same. From the times come 1/t, the order in each
 * reactant, the hraðalögmál and k.
 *
 * The only thing stored is what is read off the clock, as the clock shows it.
 * 1/t, the ratios, both orders, the law, k and its mean are worked out here
 * from the values as the Mæliblað prints them, so every line on screen can be
 * redone by hand. The five times are this game's own, since no class data was
 * at hand (`docs/REVIEW-QUEUE.md` C39). They give what the experiment gives in
 * a school laboratory: 1/t doubles with [S₂O₃²⁻] and hardly moves with [H⁺].
 *
 * Concentrations are the worksheet's, those of the solutions before they are
 * mixed. 1/t stands for the rate, as on the worksheet, so k has the unit
 * M⁻¹s⁻¹ here and not the s⁻¹ of a first-order rate constant. Siggi kept all
 * three as built on 2026-12-23, with one line added where k is worked out: two
 * equal portions are mixed, so the glass holds half of each concentration.
 */
import { formatDecimal, parseStudentNumber, type InvalidReason } from '@shared/utils';

import { formatSignificant } from '../utils/format';

const num = parseStudentNumber;
const d = formatDecimal;
const round = (value: number, decimals: number) => Number(value.toFixed(decimals));
const figures = (value: number, count = 3) => Number(value.toPrecision(count));

// ------------------------------------------------------------- what is given

export const EQUATION = 'S₂O₃²⁻(aq) + H⁺(aq) → S(s) + HSO₃⁻(aq)';

export type Reactant = 'thio' | 'acid';

/** The ion the hraðalögmál names, and the solution it comes in. */
export const REACTANTS: Record<Reactant, { ion: string; solution: string; exponent: string }> = {
  thio: { ion: 'S₂O₃²⁻', solution: 'Na₂S₂O₃', exponent: 'ᵐ' },
  acid: { ion: 'H⁺', solution: 'saltsýru', exponent: 'ⁿ' },
};

/** The six solutions, numbered as on the worksheet, with their mólstyrkur as it prints them. */
export const SOLUTIONS = {
  1: { reactant: 'thio', molarity: '0,2' },
  2: { reactant: 'thio', molarity: '0,1' },
  3: { reactant: 'thio', molarity: '0,05' },
  4: { reactant: 'acid', molarity: '2,0' },
  5: { reactant: 'acid', molarity: '1,0' },
  6: { reactant: 'acid', molarity: '0,5' },
} as const satisfies Record<number, { reactant: Reactant; molarity: string }>;

/** How much of each solution goes into every run, in mL. */
export const VOLUME = 20;

/**
 * What the table's concentrations are, said where k is worked out from them:
 * those of the bottles. Equal portions are mixed, so each is halved in the glass.
 */
export const HALVED_NOTE = `Í glasinu er styrkur hvors efnis helmingi lægri, því að ${VOLUME} mL af hvorri lausn er hellt saman.`;

export type Line = 1 | 2 | 3 | 4 | 5;

/** One line of the worksheet's table: which two solutions, and the clock. */
export interface Row {
  line: Line;
  thio: 1 | 2 | 3;
  acid: 4 | 5 | 6;
  /** The clock when the cross can no longer be seen: whole seconds, as it shows. */
  time: string;
}

export const ROWS: Row[] = [
  { line: 1, thio: 3, acid: 6, time: '138' },
  { line: 2, thio: 2, acid: 6, time: '71' },
  { line: 3, thio: 1, acid: 6, time: '34' },
  { line: 4, thio: 2, acid: 5, time: '68' },
  { line: 5, thio: 2, acid: 4, time: '66' },
];

export const rowByLine = (line: Line): Row => ROWS.find((row) => row.line === line)!;

/** The number of the solution a line takes of one reactant. */
export const solutionOf = (row: Row, reactant: Reactant): keyof typeof SOLUTIONS => row[reactant];
/** That solution's mólstyrkur as the worksheet prints it, and as a number. */
export const molarityText = (row: Row, reactant: Reactant): string =>
  SOLUTIONS[solutionOf(row, reactant)].molarity;
export const molarity = (row: Row, reactant: Reactant): number => num(molarityText(row, reactant));

// ------------------------------------------------- what the readings give

export const seconds = (row: Row): number => num(row.time);

/**
 * The bench does not make the student wait out the clock: a run takes this many
 * milliseconds for each second it stands for, and the screen says so.
 */
export const RUN_MS_PER_SECOND = 15;
export const runMs = (row: Row): number => seconds(row) * RUN_MS_PER_SECOND;

/** How far the clock's bar reaches, in s: past the slowest line, to a whole half minute. */
export const clockSpan = (): number => Math.ceil(Math.max(...ROWS.map(seconds)) / 30) * 30;

/** 1/t in s⁻¹, the measure of the rate, to the three figures the Mæliblað prints. */
export const inverse = (row: Row): number => figures(1 / seconds(row));
export const inverseText = (row: Row): string => formatSignificant(inverse(row), 3);

const other = (reactant: Reactant): Reactant => (reactant === 'thio' ? 'acid' : 'thio');

/**
 * The lines that show what one reactant does: the largest set in which the
 * other solution is the same, from the weakest to the strongest.
 */
export function seriesFor(reactant: Reactant): Row[] {
  const held = other(reactant);
  const groups = ROWS.map((row) => ROWS.filter((peer) => peer[held] === row[held]));
  const largest = groups.reduce((best, group) => (group.length > best.length ? group : best));
  return [...largest].sort((a, b) => molarity(a, reactant) - molarity(b, reactant));
}

/** How many times higher 1/t is in one line than in another, to the two decimals printed. */
export const rateRatio = (from: Row, to: Row): number => round(inverse(to) / inverse(from), 2);

/** The power of the concentration ratio that gives the ratio of 1/t between two lines. */
export const apparentOrder = (reactant: Reactant, from: Row, to: Row): number =>
  Math.log(inverse(to) / inverse(from)) /
  Math.log(molarity(to, reactant) / molarity(from, reactant));

/** Stig efnahvarfsins með tilliti til one reactant: the whole number its lines come nearest. */
export function order(reactant: Reactant): number {
  const series = seriesFor(reactant);
  const steps = series.slice(1).map((row, i) => apparentOrder(reactant, series[i], row));
  return Math.round(steps.reduce((sum, step) => sum + step, 0) / steps.length);
}

export const overallOrder = (): number => order('thio') + order('acid');

const POWERS = ['⁰', '¹', '²'];
/** A hraðalögmál with the given orders, as the screen writes it. */
export function lawText(orders: Record<Reactant, number>): string {
  const term = (reactant: Reactant) =>
    orders[reactant] === 0
      ? ''
      : `[${REACTANTS[reactant].ion}]${orders[reactant] === 1 ? '' : POWERS[orders[reactant]]}`;
  return `hraði = k${term('thio')}${term('acid')}`;
}

/** The order the lines give for each reactant. */
export const foundOrders = (): Record<Reactant, number> => ({
  thio: order('thio'),
  acid: order('acid'),
});
/** The law the measurements give. */
export const law = (): string => lawText(foundOrders());

/**
 * k for one line: 1/t divided by the concentrations the law names, each to its
 * order, from the 1/t the Mæliblað prints, to three figures.
 */
export function rateConstant(row: Row): number {
  const found = foundOrders();
  const divisor = molarity(row, 'thio') ** found.thio * molarity(row, 'acid') ** found.acid;
  return figures(inverse(row) / divisor);
}
export const rateConstantText = (row: Row): string => d(rateConstant(row), 3);

/** The unit of k where 1/t stands for the rate and the law is first order overall. */
export const K_UNIT = 'M⁻¹s⁻¹';

const constantSum = (): number => ROWS.reduce((sum, row) => sum + rateConstant(row), 0);
/** k meðaltal: the mean of the five lines' k as printed, to three figures. */
export const meanConstant = (): number => figures(constantSum() / ROWS.length);
export const meanConstantText = (): string => d(meanConstant(), 3);

// ------------------------------------------------------------------ printing

/** "1, 2 og 3". */
const listed = (parts: (string | number)[]): string =>
  parts.length < 2
    ? parts.join('')
    : `${parts.slice(0, -1).join(', ')} og ${parts[parts.length - 1]}`;

/** The numbers of some lines of the table, as a sentence lists them: "1, 2 og 3". */
export const linesOf = (rows: Row[]): string => listed(rows.map((row) => row.line));

/** What goes into the beaker in one line, as the task card says it. */
export const mixText = (row: Row): string =>
  `${VOLUME} mL af ${molarityText(row, 'thio')} M Na₂S₂O₃ (lausn ${row.thio}) og ${VOLUME} mL af ${molarityText(row, 'acid')} M saltsýru (lausn ${row.acid})`;

// -------------------------------------------------------------------- items

/** One answer of a multiple-choice item. `explanation` says what is wrong with it, or why it is right. */
export interface ChoiceOption {
  id: string;
  text: string;
  correct: boolean;
  explanation: string;
}

export type ItemType = 'inverse' | 'orderThio' | 'rows' | 'orderAcid' | 'law' | 'constant' | 'mean';

export interface BenchItem {
  type: ItemType;
  /** The line the item runs on the bench before it is answered. */
  measures?: Row;
  /** The line a typed item calculates for. */
  row?: Row;
  prompt: string;
  /** Braces keep a formula on one line. */
  note?: string;
  /** A multiple-choice item's answers, in the order shown. A typed item has none. */
  options?: ChoiceOption[];
}

const ORDINAL = ['núllta', 'fyrsta', 'annars'];
const ORDER_OPTION = ['Núllta stigs', 'Fyrsta stigs', 'Annars stigs'];
/** What the rate does when a concentration doubles, at each order. */
const DOUBLING = ['breytist ekki', 'tvöfaldast', 'fjórfaldast'];
const DOUBLING_PAST = ['ekki breyst', 'tvöfaldast', 'fjórfaldast'];
const DOUBLING_RULE = [
  'Í núllta stigs hvarfi breytist hraðinn ekki þegar styrkurinn tvöfaldast.',
  'Í fyrsta stigs hvarfi tvöfaldast hraðinn þegar styrkurinn tvöfaldast.',
  'Í annars stigs hvarfi fjórfaldast hraðinn þegar styrkurinn tvöfaldast.',
];
const LETTERS = ['a', 'b', 'c', 'd'];

/**
 * Why the lines give the order they give. The table of the series stands beside
 * the verdict with each concentration, time and 1/t, so this says only what to
 * read off it: which concentration changes, the two ratios and what they mean.
 */
export function orderAnswer(reactant: Reactant): string {
  const series = seriesFor(reactant);
  const { ion, exponent } = REACTANTS[reactant];
  const found = order(reactant);
  const letter = reactant === 'thio' ? 'm' : 'n';
  const [first, second, third] = series;
  const opening = `Í línum ${linesOf(series)} breytist aðeins [${ion}] og tvöfaldast frá einni línu til næstu.`;
  const ratios = `Þá verður 1/t ${found === 0 ? 'aðeins ' : ''}${d(rateRatio(first, second), 2)} og ${d(rateRatio(second, third), 2)} sinnum hærra.`;
  const conclusion =
    found === 0
      ? `Hraðinn breytist því nánast ekkert þegar styrkurinn tvöfaldast: 2${exponent} = 1 gefur ${letter} = 0. Stig efnahvarfs finnst með tilraun, ekki út frá stuðlum efnajöfnunnar.`
      : `Hraðinn ${DOUBLING[found]} því um það bil þegar styrkurinn tvöfaldast: 2${exponent} = ${2 ** found} gefur ${letter} = ${found}.`;
  return `${opening} ${ratios} ${conclusion}`;
}

function orderOptions(reactant: Reactant): ChoiceOption[] {
  const [first, second] = seriesFor(reactant);
  const found = order(reactant);
  return ORDER_OPTION.map((text, n) => ({
    id: LETTERS[n],
    text,
    correct: n === found,
    explanation:
      n === found
        ? orderAnswer(reactant)
        : `${DOUBLING_RULE[n]} Berðu saman 1/t í línum ${first.line} og ${second.line}.`,
  }));
}

/**
 * Which lines show what H⁺ does: the acid's own series among three other sets.
 * In the order of their lines, which puts the answer third of four.
 */
function rowsOptions(): ChoiceOption[] {
  const thio = seriesFor('thio');
  const acid = seriesFor('acid');
  const tail = acid.slice(1);
  const sets: { rows: Row[]; correct: boolean; explanation: string }[] = [
    {
      rows: thio,
      correct: false,
      explanation: `Í þessum línum er [H⁺] alltaf ${molarityText(thio[0], 'acid')} M. Þær sýna áhrif S₂O₃²⁻, ekki áhrif H⁺.`,
    },
    {
      rows: acid,
      correct: true,
      explanation: `Í línum ${linesOf(acid)} er [S₂O₃²⁻] alltaf ${molarityText(acid[0], 'thio')} M og aðeins [H⁺] breytist: ${listed(acid.map((row) => `${molarityText(row, 'acid')} M`))}. Þegar aðeins eitt breytist í einu sést hvað það gerir.`,
    },
    ...thio
      .filter((row) => !acid.includes(row))
      .map((row) => ({
        rows: [row, ...tail].sort((a, b) => a.line - b.line),
        correct: false,
        explanation: `Frá línu ${row.line} til línu ${tail[0].line} breytist styrkur beggja hvarfefna. Þá sést ekki hvort þeirra veldur breytingunni á hraðanum.`,
      })),
  ];
  const key = (rows: Row[]) => rows.map((row) => row.line).join('');
  return sets
    .sort((a, b) => key(a.rows).localeCompare(key(b.rows)))
    .map((set, i) => ({
      id: LETTERS[i],
      text: `Línur ${linesOf(set.rows)}`,
      correct: set.correct,
      explanation: set.explanation,
    }));
}

/** The four laws offered, by the orders each gives S₂O₃²⁻ and H⁺. */
const LAW_CANDIDATES: Record<Reactant, number>[] = [
  { thio: 1, acid: 1 },
  { thio: 2, acid: 0 },
  { thio: 1, acid: 0 },
  { thio: 0, acid: 1 },
];

function lawOptions(): ChoiceOption[] {
  const found = foundOrders();
  return LAW_CANDIDATES.map((orders, i) => {
    const correct = orders.thio === found.thio && orders.acid === found.acid;
    const off: Reactant = orders.thio === found.thio ? 'acid' : 'thio';
    const [first, second] = seriesFor(off);
    return {
      id: LETTERS[i],
      text: lawText(orders),
      correct,
      explanation: correct
        ? `Hvarfið er ${ORDINAL[found.thio]} stigs með tilliti til S₂O₃²⁻ og ${ORDINAL[found.acid]} stigs með tilliti til H⁺: hraði = k[S₂O₃²⁻]${POWERS[found.thio]}[H⁺]${POWERS[found.acid]}. Þar sem [H⁺]⁰ = 1 stendur eftir ${law()}. Heildarstig efnahvarfsins er ${found.thio} + ${found.acid} = ${overallOrder()}.`
        : `Þetta lögmál er ${ORDINAL[orders[off]]} stigs með tilliti til ${REACTANTS[off].ion}. Þá hefði hraðinn ${DOUBLING_PAST[orders[off]]} frá línu ${first.line} til línu ${second.line}.`,
    };
  });
}

/** What doubling a concentration did to 1/t, at each order found. */
const FINDING = [
  'breytti 1/t nánast ekkert',
  'gaf um það bil tvöfalt hærra 1/t',
  'gaf um það bil fjórfalt hærra 1/t',
];

/**
 * What the two series showed, one sentence a reactant: set beside the law item,
 * which is answered from them. From the orders found, so it cannot disagree
 * with the answers before it.
 */
export const findings = (): string[] =>
  (['thio', 'acid'] as Reactant[]).map(
    (reactant) => `Tvöfalt hærri styrkur ${REACTANTS[reactant].ion} ${FINDING[order(reactant)]}.`
  );

/** The line whose k the student works out; the bench then fills in the others. */
export const CONSTANT_ROW = rowByLine(2);

const [, , THIO_LAST] = seriesFor('thio');
const [, , ACID_LAST] = seriesFor('acid');

export const BENCH_ITEMS: BenchItem[] = [
  {
    type: 'inverse',
    measures: rowByLine(1),
    row: rowByLine(1),
    prompt:
      'Helltu lausnunum saman og taktu tímann þar til krossinn sést ekki lengur. Reiknaðu svo 1/t.',
    note: `Lína 1: ${mixText(rowByLine(1))}. Hvarfið er {${EQUATION.replace(/\((aq|s)\)/g, '')}}. Brennisteinninn, S, gerir lausnina skýjaða svo að krossinn hverfur. Því hraðar sem hvarfið gengur, því styttri er tíminn t og því hærra 1/t.`,
  },
  {
    type: 'orderThio',
    measures: THIO_LAST,
    prompt: `Mældu línu ${THIO_LAST.line}. Af hvaða stigi er hvarfið með tilliti til S₂O₃²⁻?`,
    note: `Lína ${THIO_LAST.line}: ${mixText(THIO_LAST)}.`,
    options: orderOptions('thio'),
  },
  {
    type: 'rows',
    prompt: 'Næst á að finna áhrif H⁺ á hraðann. Hvaða línur töflunnar sýna þau?',
    options: rowsOptions(),
  },
  {
    type: 'orderAcid',
    measures: ACID_LAST,
    prompt: `Mældu línu ${ACID_LAST.line}. Af hvaða stigi er hvarfið með tilliti til H⁺?`,
    note: `Lína ${ACID_LAST.line}: ${mixText(ACID_LAST)}.`,
    options: orderOptions('acid'),
  },
  {
    type: 'law',
    prompt: 'Hvert er hraðalögmál hvarfsins?',
    options: lawOptions(),
  },
  {
    type: 'constant',
    row: CONSTANT_ROW,
    prompt: `Reiknaðu hraðafastann k fyrir línu ${CONSTANT_ROW.line}.`,
    note: `Hraðalögmálið er ${law()}. Hér stendur 1/t fyrir hraðann, því að það hækkar í réttu hlutfalli við hann. Styrkurinn er tekinn úr töflunni, eins og á vinnublaðinu. ${HALVED_NOTE} Einingin er s⁻¹/M = ${K_UNIT}, því að 1/t er í s⁻¹.`,
  },
  {
    type: 'mean',
    prompt: 'Reiknaðu meðaltal k-gildanna fimm, með þremur aukastöfum.',
  },
];

export const itemIndex = (type: ItemType): number =>
  BENCH_ITEMS.findIndex((item) => item.type === type);

// -------------------------------------------------------------- predictions

export type PredictionOutcome = 'styttri' | 'svipad' | 'lengri';

/** A prediction, made before the item it stands in front of. Never counted. */
export interface Prediction {
  id: 'thiosulfat' | 'syra';
  before: number;
  /** The line the outcome runs, and the line it is compared with. */
  reveals: Row;
  against: Row;
  question: string;
  options: { id: PredictionOutcome; label: string }[];
  outcome: PredictionOutcome;
  explanation: string;
}

const PREDICTION_OPTIONS: Prediction['options'] = [
  { id: 'styttri', label: 'Krossinn hverfur eftir um það bil helmingi styttri tíma' },
  { id: 'svipad', label: 'Krossinn hverfur eftir svipaðan tíma' },
  { id: 'lengri', label: 'Krossinn hverfur eftir um það bil tvöfalt lengri tíma' },
];

/** What the clock does between two lines: about half, about the same, or about double. */
export function outcomeOf(against: Row, reveals: Row): PredictionOutcome {
  const ratio = seconds(reveals) / seconds(against);
  if (ratio < 0.7) return 'styttri';
  return ratio > 1.4 ? 'lengri' : 'svipad';
}

const [THIO_FIRST, THIO_SECOND] = seriesFor('thio');
const [ACID_FIRST, ACID_SECOND] = seriesFor('acid');

export const PREDICTIONS: Prediction[] = [
  {
    id: 'thiosulfat',
    before: itemIndex('orderThio'),
    reveals: THIO_SECOND,
    against: THIO_FIRST,
    question: `Í línu ${THIO_SECOND.line} er styrkur Na₂S₂O₃ tvöfalt hærri en í línu ${THIO_FIRST.line}, ${molarityText(THIO_SECOND, 'thio')} M í stað ${molarityText(THIO_FIRST, 'thio')} M. Saltsýran er sú sama. Hvað gerist nú?`,
    options: PREDICTION_OPTIONS,
    outcome: outcomeOf(THIO_FIRST, THIO_SECOND),
    explanation: `Krossinn hvarf eftir ${THIO_SECOND.time} s í stað ${THIO_FIRST.time} s: tíminn styttist um það bil um helming. Tvöfalt hærri styrkur S₂O₃²⁻ gaf því um það bil tvöfalt hraðara hvarf.`,
  },
  {
    id: 'syra',
    before: itemIndex('orderAcid'),
    reveals: ACID_SECOND,
    against: ACID_FIRST,
    question: `Í línu ${ACID_SECOND.line} er styrkur saltsýrunnar tvöfalt hærri en í línu ${ACID_FIRST.line}, ${molarityText(ACID_SECOND, 'acid')} M í stað ${molarityText(ACID_FIRST, 'acid')} M. Styrkur Na₂S₂O₃ er sá sami. Hvað gerist nú?`,
    options: PREDICTION_OPTIONS,
    outcome: outcomeOf(ACID_FIRST, ACID_SECOND),
    explanation: `Krossinn hvarf eftir ${ACID_SECOND.time} s, nánast jafn fljótt og í línu ${ACID_FIRST.line}, þar sem hann hvarf eftir ${ACID_FIRST.time} s. Tvöfalt hærri styrkur H⁺ breytti hraðanum nánast ekkert, þótt H⁺ sé hvarfefni í efnajöfnunni.`,
  },
];

/**
 * The lines on the Mæliblað where the student stands: those the items before
 * measured, those the predictions before revealed, and what this step has
 * given so far: its prediction's line once the prediction is in, and its own
 * line once it has been run.
 */
export function measuredLines(
  index: number,
  here: { predicted: boolean; measured: boolean }
): Line[] {
  const lines = new Set<Line>();
  BENCH_ITEMS.forEach((item, i) => {
    if (item.measures && (i < index || (i === index && here.measured))) {
      lines.add(item.measures.line);
    }
  });
  PREDICTIONS.forEach((prediction) => {
    if (prediction.before < index || (prediction.before === index && here.predicted)) {
      lines.add(prediction.reveals.line);
    }
  });
  return [...lines].sort((a, b) => a - b);
}

// ------------------------------------------------------------------ grading

export interface Verdict {
  right: boolean;
  /** Said after a first wrong try: what to look at, never the answer. */
  hint: string;
  /**
   * The entry is no answer at all (not a number, or not above zero, which
   * every quantity asked for here is): it is asked for again and no try is
   * used (docs/game-ux-standard.md).
   */
  invalid?: InvalidReason;
}

/**
 * How far a calculated answer may be from the bench's. Rounding 1/t to two
 * figures moves it 0,6 %, and the nearest wrong answers are another line's k,
 * 2,9 % off, and 1/t to one figure, 3,4 % off. `hradabekkur.test.ts` holds both
 * sides.
 */
export const TOLERANCE = 0.02;

const RIGHT: Verdict = { right: true, hint: '' };
const wrong = (hint: string): Verdict => ({ right: false, hint });
/** Said under the field when what was typed is not a number. */
export const UNREADABLE =
  'Ég gat ekki lesið töluna. Skrifaðu hana sem tugabrot með kommu, til dæmis 0,025.';
/** What was typed cannot be marked: `null` when it can. */
const unmarkable = (value: number): Verdict | null => {
  if (!Number.isFinite(value)) return { right: false, hint: UNREADABLE, invalid: 'olaesilegt' };
  if (value <= 0) return { right: false, hint: '', invalid: 'ekki-jakvaett' };
  return null;
};
const MISPLACED = 'Tölustafirnir eru réttir en komman er ekki á réttum stað.';

const near = (value: number, target: number, tolerance = TOLERANCE): boolean =>
  Number.isFinite(value) && Math.abs(value - target) <= Math.abs(target) * tolerance;
/** A value the Mæliblað prints: right to half its last digit. */
const same = (value: number, target: number, decimals: number): boolean =>
  Number.isFinite(value) && Math.abs(value - target) <= 0.5 * 10 ** -decimals + 1e-9;
/** The right digits with the comma a place or two off. */
const shifted = (value: number, target: number): boolean =>
  [-2, -1, 1, 2].some((power) => near(value * 10 ** power, target));

export function judgeInverse(row: Row, typed: string): Verdict {
  const value = num(typed);
  const refused = unmarkable(value);
  if (refused) return refused;
  const target = 1 / seconds(row);
  if (near(value, target)) return RIGHT;
  if (near(value, seconds(row))) {
    return wrong('Þetta er tíminn sjálfur. 1/t er einn deilt með tímanum, í s⁻¹.');
  }
  if (value > 0 && figures(value, 1) === value && figures(target, 1) === value) {
    return wrong(
      'Þetta er of gróft námundað. Skráðu 1/t með þremur markverðum stöfum, eins og það kemur á mæliblaðið.'
    );
  }
  if (shifted(value, target)) return wrong(MISPLACED);
  if (near(value, 60 / seconds(row))) {
    return wrong(
      'Tíminn er í sekúndum. Deildu einum með fjölda sekúndna, án þess að breyta í mínútur.'
    );
  }
  return wrong('Deildu einum með tímanum í sekúndum. Því styttri sem tíminn er, því hærra er 1/t.');
}

export function judgeConstant(row: Row, typed: string): Verdict {
  const value = num(typed);
  const refused = unmarkable(value);
  if (refused) return refused;
  const target = rateConstant(row);
  if (near(value, target)) return RIGHT;
  const concentration = molarity(row, 'thio');
  if (near(value, inverse(row))) {
    return wrong('Þetta er 1/t. Deildu því með [S₂O₃²⁻] til að fá k.');
  }
  if (near(value, inverse(row) * concentration)) {
    return wrong(
      'Hér er margfaldað með styrknum. Leystu hraðalögmálið með tilliti til k: þá er deilt.'
    );
  }
  if (near(value, concentration / inverse(row))) {
    return wrong('Þetta er öfugt: deildu 1/t með styrknum, ekki styrknum með 1/t.');
  }
  if (near(value, inverse(row) / (concentration * molarity(row, 'acid')))) {
    return wrong(
      `Í hraðalögmálinu er aðeins [S₂O₃²⁻], með styrkinn úr töflunni, ${molarityText(row, 'thio')} M. H⁺ kemur ekki fyrir í því.`
    );
  }
  const peer = ROWS.find((line) => line !== row && same(value, rateConstant(line), 3));
  if (peer) {
    return wrong(`Þetta er k fyrir línu ${peer.line}. Notaðu tölurnar úr línu ${row.line}.`);
  }
  if (shifted(value, target)) return wrong(MISPLACED);
  return wrong(
    `Leystu hraðalögmálið með tilliti til k: k = hraði / [S₂O₃²⁻], þar sem 1/t úr línu ${row.line} stendur fyrir hraðann.`
  );
}

export function judgeMean(typed: string): Verdict {
  const value = num(typed);
  const refused = unmarkable(value);
  if (refused) return refused;
  const target = meanConstant();
  // To the digit the Mæliblað prints: the five values lie within 4 % of their
  // mean, so nothing wider would tell the mean from one of them.
  if (same(value, target, 3)) return RIGHT;
  if (ROWS.some((row) => same(value, rateConstant(row), 3))) {
    return wrong('Þetta er k úr einni línu. Meðaltalið tekur allar fimm línurnar með.');
  }
  if (near(value, constantSum(), 0.01)) {
    return wrong('Þetta er summan. Deildu henni með fjölda línanna.');
  }
  if (same(value, target, 2)) {
    return wrong(
      'Meðaltalið er of gróft námundað. Skráðu það með þremur aukastöfum, eins og k-gildin á mæliblaðinu.'
    );
  }
  if (shifted(value, target)) return wrong(MISPLACED);
  return wrong('Leggðu k-gildin fimm saman og deildu með fimm.');
}

// ---------------------------------------------------------- worked answers

/** What the feedback prints once a typed item is right, or after the second wrong try. */
export function answerText(item: BenchItem): string {
  switch (item.type) {
    case 'inverse': {
      const row = item.row!;
      return `1/t = 1 / ${row.time} s = ${inverseText(row)} s⁻¹. Því styttri sem tíminn er, því hærra er 1/t. Það er mælikvarði á hraða hvarfsins.`;
    }
    case 'constant': {
      const row = item.row!;
      return `k = (1/t) / [S₂O₃²⁻] = ${inverseText(row)} s⁻¹ / ${molarityText(row, 'thio')} M = ${rateConstantText(row)} ${K_UNIT}. Einingin er ${K_UNIT} af því að 1/t stendur hér fyrir hraðann. Mæliblaðið sýnir nú k fyrir allar línurnar.`;
    }
    case 'mean':
      return `Meðaltal = (${ROWS.map(rateConstantText).join(' + ')}) / ${ROWS.length} = ${meanConstantText()} ${K_UNIT}. Hraðalögmál hvarfsins er því hraði = ${meanConstantText()} ${K_UNIT} × [S₂O₃²⁻], þar sem 1/t stendur fyrir hraðann. Gildi k er nánast það sama í öllum fimm línunum, eins og hraðafasti á að vera.`;
    default:
      return item.options?.find((option) => option.correct)?.explanation ?? '';
  }
}
