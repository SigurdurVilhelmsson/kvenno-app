import { formatDecimal } from '@shared/utils';

import { PERCENT_ITEMS, PERCENT_ROUNDS, type PercentItem } from '../data/percent';
import { PROBLEMS, PROBLEM_ROUNDS, type EmpiricalProblem } from '../data/problems';
import { deriveEmpirical, type Derivation } from '../engine/empirical';

/**
 * What part 2 asks, as data: every item is a table the student fills one column
 * at a time. The three percent-composition compounds come first, the book's
 * order (`ch03/m68702`, decision 3 of 2026-11-15), then the empirical
 * formulas. `AefaScreen` runs them as one practice.
 */

export interface TableColumn {
  key: string;
  /** Names the fields (`Mól fyrir H`), the step (`dálkur 1 af 3: Mól`) and the fields' heading. */
  label: string;
  prompt: string;
  /** Beside each field: what its answer is worked out from. */
  given?: (element: string) => string;
  /** What stands over those numbers. */
  givenLabel: string;
  expected: (element: string) => number;
  /** Decimals a right value is printed with, after a second wrong try. */
  decimals: number;
  unit?: string;
  /** Said under a wrong verdict: how this column is worked out. */
  hint: string;
  /** The column divides by the elements' molar masses, so the screen lists them. */
  needsMasses?: boolean;
}

export interface TableItem {
  id: string;
  part: 'percent' | 'empirical';
  /** The part's name, on the step line. */
  partName: string;
  name: string;
  /**
   * What is given about the compound: its formula, or what analysis measured,
   * one entry per element so that none breaks across two lines.
   */
  given: string[];
  /** Said before `given` where it is a weighed sample. */
  lead?: string;
  /** Element symbols, one per row. */
  rows: string[];
  columns: TableColumn[];
  /** Relative tolerance on every entry. */
  tolerance: number;
  /** The reason under `Rétt!` once the last column is right: the result and its context. */
  solved: string;
}

const fmt = (n: number, dp: number) => formatDecimal(n, dp);

/**
 * The Lágstafur column's hint, built from the compound on screen. It used to say
 * `1,5 námundað í 2` for every compound, Kalíumdíkrómat's 3,5 included, and said
 * nothing at all where no multiplier was needed.
 */
export function subscriptHint(derived: Derivation): string {
  if (derived.multiplier === 1) {
    return 'Hlutföllin hér eru þegar heilar tölur eða mjög nálægt þeim. Lágstafirnir eru hlutföllin sjálf, námunduð að næstu heilu tölu.';
  }
  const off = derived.rows.find((r) => Math.abs(r.ratio - Math.round(r.ratio)) > 0.1);
  const example = off
    ? ` ${fmt(off.ratio, 1)} námundað í ${Math.round(off.ratio)} gefur ranga formúlu.`
    : '';
  return `Hlutföllin hér eru ekki heil. Margfaldaðu þau öll með sömu tölu, ${derived.multiplier} dugar, í stað þess að námunda hvert fyrir sig.${example}`;
}

/**
 * `82,24 % N og 17,76 % H`, with `og` before the last as a sentence lists them.
 * Joined by hand: the old screen looked for the last comma to put `og` there,
 * and found the decimal comma inside the last percentage, so it never did.
 */
const listed = (parts: string[]): string =>
  parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} og ${parts.at(-1)}`;

/** Percent composition: the grams of each element in one mole, then each as a percent. */
function percentTable(item: PercentItem): TableItem {
  const row = (element: string) => item.rows.find((r) => r.element === element)!;
  const total = item.rows.reduce((sum, r) => sum + Number(r.percent.toFixed(2)), 0);
  return {
    id: item.id,
    part: 'percent',
    partName: 'Prósentusamsetning',
    name: item.name,
    given: [item.formula],
    rows: item.rows.map((r) => r.element),
    // The masses and percentages are exact sums and quotients.
    tolerance: 0.01,
    columns: [
      {
        key: 'mass',
        label: 'Massi í 1 móli',
        prompt:
          'Hve mörg grömm af hverju frumefni eru í einu móli af efninu? Margfaldaðu fjölda atómanna í formúlunni með mólmassa frumefnisins.',
        given: (el) => `${row(el).subscript} × ${fmt(row(el).atomicMass, 3)}`,
        givenLabel: 'Fjöldi × g/mól',
        expected: (el) => row(el).mass,
        decimals: 2,
        unit: 'g',
        hint: 'Lágstafurinn segir hve mörg atóm frumefnisins eru í formúlunni; margfaldaðu mólmassa frumefnisins með honum.',
      },
      {
        key: 'percent',
        label: 'Massaprósenta',
        prompt: `Mólmassi efnisins er ${fmt(item.molarMass, 2)} g/mól. Deildu massa hvers frumefnis með honum og margfaldaðu með 100.`,
        given: (el) => `${fmt(row(el).mass, 2)} g`,
        givenLabel: 'Massi',
        expected: (el) => row(el).percent,
        decimals: 2,
        unit: '%',
        hint: 'Deildu með mólmassa alls efnisins, ekki frumefnisins, og mundu að margfalda með 100.',
      },
    ],
    solved: `${listed(item.rows.map((r) => `${fmt(r.percent, 2)} % ${r.element}`))}. Samtals ${fmt(total, 2)} %.\n${item.context}`,
  };
}

/** The empirical formula: moles, ratios, subscripts. */
function empiricalTable(problem: EmpiricalProblem): TableItem {
  const grams = problem.basis === 'grams';
  const derived = deriveEmpirical(
    Object.fromEntries(problem.percentages.map((p) => [p.element, p.percent])),
    { grams }
  );
  const row = (element: string) => derived.rows.find((r) => r.element === element)!;
  const measured = problem.percentages.map((p) =>
    grams ? `${fmt(p.percent, 2)} g ${p.element}` : `${p.element} ${fmt(p.percent, 2)} %`
  );
  return {
    id: problem.id,
    part: 'empirical',
    partName: 'Reynsluformúla',
    name: problem.name,
    given: measured,
    lead: grams ? 'sýni sem inniheldur ' : undefined,
    rows: derived.rows.map((r) => r.element),
    // Looser than the engine's own rounding.
    tolerance: 0.02,
    columns: [
      {
        key: 'moles',
        label: 'Mól',
        // A problem given in grams has no 100 g sample to assume: the masses are divided as they are.
        prompt: grams
          ? 'Massarnir eru mældir í grömmum. Deildu hverjum massa með mólmassa frumefnisins.'
          : 'Hugsaðu þér 100 g sýni. Þá er hvert prósent eitt gramm. Deildu grömmunum með mólmassa frumefnisins.',
        given: (el) => `${fmt(row(el).percent, 2)} g`,
        givenLabel: 'Massi',
        unit: 'mól',
        needsMasses: true,
        expected: (el) => row(el).moles,
        decimals: 3,
        hint: 'Deildu grömmunum með mólmassa sama frumefnis. Grömm deilt með g/mól gefa mól.',
      },
      {
        key: 'ratio',
        label: 'Hlutfall',
        prompt:
          'Deildu öllum mólfjöldunum með þeim minnsta. Þá sést hve mörg atóm koma á móti einu.',
        given: (el) => fmt(row(el).moles, 3),
        givenLabel: 'Mól',
        expected: (el) => row(el).ratio,
        decimals: 2,
        hint: 'Deildu öllum tölunum með þeirri minnstu. Minnsta talan verður þá nákvæmlega 1.',
      },
      {
        key: 'subscript',
        label: 'Lágstafur',
        prompt:
          'Eru allar tölurnar heilar eða mjög nálægt því? Ef ekki, margfaldaðu þær allar með sömu tölu. Heilu tölurnar eru lágstafirnir í formúlunni.',
        given: (el) => fmt(row(el).ratio, 2),
        givenLabel: 'Hlutfall',
        expected: (el) => row(el).subscript,
        decimals: 0,
        hint: subscriptHint(derived),
      },
    ],
    solved: [
      [
        `Reynsluformúlan er ${problem.answer}.`,
        problem.multiplier > 1 && `Hlutföllin voru margfölduð með ${problem.multiplier}.`,
        derived.rows.some((r) => r.subscript === 1) && 'Talan 1 er ekki skrifuð í formúlu.',
      ]
        .filter(Boolean)
        .join(' '),
      problem.context,
    ].join('\n'),
  };
}

export const PERCENT_TABLES: TableItem[] = PERCENT_ITEMS.map(percentTable);
export const EMPIRICAL_TABLES: TableItem[] = PROBLEMS.map(empiricalTable);

/** Part 2's run: percent composition first, then the empirical formulas. */
export const AEFA_ITEMS: TableItem[] = [...PERCENT_TABLES, ...EMPIRICAL_TABLES];

/** The same run with other compounds: one list for each round, and round again. */
export const AEFA_ROUNDS: TableItem[][] = PERCENT_ROUNDS.map((percent, i) => [
  ...percent.map(percentTable),
  ...PROBLEM_ROUNDS[i].map(empiricalTable),
]);
