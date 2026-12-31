/**
 * Byrjun, breyting, lok: the mole table the class fills in for a limiting reactant.
 *
 * A problem is an equation and the moles at the start. The limiting reactant, both later rows and
 * the grams are worked out from those, so nothing can disagree. The tests of EFNA2MH03 hold tables
 * of this kind; they are confidential, so no reaction with its numbers may be taken from one.
 */
import { formatDecimal, molarMassOf, parseStudentNumber } from '@shared/utils';
import { fixed, share, type Slip, type Target } from '@shared/utils/labRun';

export const MOLTAFLA_TITLE = 'Byrjun, breyting, lok';
export const MOLTAFLA_CARD =
  'Fylltu út töfluna í mólum: hvað er til í byrjun, hvað breytist og hvað er eftir í lokin.';

export interface TableSpecies {
  formula: string;
  coeff: number;
  product: boolean;
  /** Moles at the start, how many are used or made, and moles at the end. */
  start: number;
  change: number;
  end: number;
}

export interface TableProblem {
  id: string;
  equation: string;
  species: TableSpecies[];
  limiting: TableSpecies;
  /** The reactant that is left over. */
  excess: TableSpecies;
  /** The product weighed in the last step. */
  weighed: TableSpecies;
}

type Side = [formula: string, coeff: number][];

const written = (side: Side) =>
  side.map(([formula, coeff]) => `${coeff > 1 ? coeff : ''}${formula}`).join(' + ');

/** Moles to a tenth, without the last bit a floating-point product leaves behind. */
const tenth = (value: number) => Math.round(value * 10) / 10;

export function tableOf(
  id: string,
  reactants: Side,
  products: Side,
  start: [number, number],
  weighed: string
): TableProblem {
  const extent = Math.min(...reactants.map(([, coeff], index) => start[index] / coeff));
  const species = [...reactants, ...products].map(([formula, coeff], index): TableSpecies => {
    const product = index >= reactants.length;
    const from = product ? 0 : start[index];
    const change = coeff * extent;
    if (Math.abs(change - tenth(change)) > 1e-9) {
      throw new RangeError(`${id}: ${formula} changes by ${change} mol, not a whole tenth`);
    }
    return {
      formula,
      coeff,
      product,
      start: from,
      change: tenth(change),
      end: tenth(product ? change : from - change),
    };
  });
  const [first, second] = species;
  if ((first.end === 0) === (second.end === 0)) {
    throw new RangeError(`${id}: one reactant has to run out and the other not`);
  }
  return {
    id,
    equation: `${written(reactants)} → ${written(products)}`,
    species,
    limiting: first.end === 0 ? first : second,
    excess: first.end === 0 ? second : first,
    weighed: species.find(({ formula }) => formula === weighed)!,
  };
}

/** The table filled in on the page before the practice. It is none of the problems. */
export const TABLE_EXAMPLE = tableOf(
  'daemi',
  [
    ['Al', 2],
    ['Cl₂', 3],
  ],
  [['AlCl₃', 2]],
  [3, 3],
  'AlCl₃'
);

/** The fewer moles run out in the second and the fourth, the more in the other two. */
export const TABLE_PROBLEMS: TableProblem[] = [
  tableOf(
    'co',
    [
      ['CO', 2],
      ['O₂', 1],
    ],
    [['CO₂', 2]],
    [3, 2],
    'CO₂'
  ),
  tableOf(
    'al',
    [
      ['Al', 4],
      ['O₂', 3],
    ],
    [['Al₂O₃', 2]],
    [2, 1.2],
    'Al₂O₃'
  ),
  tableOf(
    'metan',
    [
      ['CH₄', 1],
      ['O₂', 2],
    ],
    [
      ['CO₂', 1],
      ['H₂O', 2],
    ],
    [0.5, 0.8],
    'H₂O'
  ),
  tableOf(
    'propan',
    [
      ['C₃H₈', 1],
      ['O₂', 5],
    ],
    [
      ['CO₂', 3],
      ['H₂O', 4],
    ],
    [0.3, 2],
    'CO₂'
  ),
];

/** The steps of a problem, one item each. */
export const TABLE_STEPS = ['takmarkandi', 'breyting', 'lok', 'gromm'] as const;
export type TableStep = (typeof TABLE_STEPS)[number];

/** Moles as the table writes them. Nothing at all is a plain 0. */
export const moles = (value: number): string => (value === 0 ? '0' : formatDecimal(value, 1));
/** A change with its sign: a reactant is used up, a product is made. */
export const signed = ({ change, product }: TableSpecies): string =>
  `${product ? '+' : '−'}${moles(change)}`;

export const stepQuestion = (problem: TableProblem, step: TableStep): string =>
  ({
    takmarkandi: 'Hvort hvarfefnið er takmarkandi, og hvernig sést það?',
    breyting: `${problem.limiting.formula} er takmarkandi. Hve mörg mól eyðast og myndast?`,
    lok: 'Hve mörg mól eru af hverju efni í lokin?',
    gromm: `Hve mörg grömm myndast af ${problem.weighed.formula}?`,
  })[step];

// ------------------------------------------------------- hvort er takmarkandi

/** Moles of one reactant that would be needed to use up all of the other. */
const neededWith = (one: TableSpecies, other: TableSpecies) =>
  (other.start / other.coeff) * one.coeff;

/**
 * Four reasons, not two names, so that a guess is one in four and the answer is a reason. The
 * wrong one with numbers has them right: it is the comparison with the start that is missing.
 */
export function limitingOptions({ limiting, excess, species }: TableProblem) {
  const needed = (one: TableSpecies, other: TableSpecies) =>
    `{${formatDecimal(neededWith(one, other), 1)} mól} af ${one.formula} á móti {${moles(other.start)} mólum} af ${other.formula}`;
  const [first, second] = species;
  const fewer = first.start < second.start ? first : second;
  const higher = first.coeff > second.coeff ? first : second;
  const picked = (one: TableSpecies) =>
    one === limiting ? 'Efnið er rétt valið en ástæðan ekki. ' : '';
  return [
    {
      id: 'right',
      text: `${limiting.formula}, því það þarf ${needed(limiting, excess)}.`,
      why: `Það þarf ${needed(limiting, excess)}, en aðeins {${moles(limiting.start)} mól} eru til.`,
      correct: true,
    },
    {
      id: 'excess',
      text: `${excess.formula}, því það þarf ${needed(excess, limiting)}.`,
      why: `Talan er rétt reiknuð. Berðu hana saman við það sem er til af ${excess.formula} í byrjun.`,
    },
    {
      id: 'fewer',
      text: `${fewer.formula}, því það eru færri mól af því í byrjun.`,
      why: `${picked(fewer)}Fjöldi móla dugar ekki einn. Það skiptir líka máli hve mikið eyðist, og það sést á stuðlunum.`,
    },
    {
      id: 'higher',
      text: `${higher.formula}, því stuðullinn er hærri.`,
      why: `${picked(higher)}Stuðullinn dugar ekki einn. Það skiptir líka máli hve mörg mól eru til.`,
    },
  ];
}

// ------------------------------------------------------------- a row of the table

export type TableRow = 'breyting' | 'lok';

export const ROW_UNREADABLE =
  'Skrifaðu tölu í hvern reit, til dæmis 1,5. Ef ekkert er eftir skrifar þú 0.';

const rowValue = (one: TableSpecies, row: TableRow) => (row === 'breyting' ? one.change : one.end);

/** The table prints the sign of a change itself, so one typed before the number says no more. */
const readCell = (typed: string) => parseStudentNumber(typed.replace(/^\s*[-−+]\s*/, ''));
const isSame = (one: number, other: number) => Math.abs(one - other) < 0.011;

export const rowReadable = (typed: readonly string[]): boolean =>
  typed.every((entry) => Number.isFinite(readCell(entry)));

export const rowRight = (
  { species }: TableProblem,
  row: TableRow,
  typed: readonly string[]
): boolean => species.every((one, index) => isSame(readCell(typed[index]), rowValue(one, row)));

/** What a wrong row is told on the first try: the first slip it shows, never a number. */
export function rowSlip(problem: TableProblem, row: TableRow, typed: readonly string[]): string {
  const { species, limiting, excess } = problem;
  const of = (one: TableSpecies) => readCell(typed[species.indexOf(one)]);
  const wrong = species.filter((one) => !isSame(of(one), rowValue(one, row)));
  const again = `Skoðaðu aftur: ${wrong.map(({ formula }) => formula).join(', ')}.`;
  if (row === 'breyting') {
    if (wrong.includes(limiting)) {
      return `Byrjaðu á ${limiting.formula}. Það er takmarkandi, svo það klárast alveg.`;
    }
    if (isSame(of(excess), excess.start)) {
      return `${excess.formula} klárast ekki. Notaðu stuðlana til að finna hve mikið af því eyðist.`;
    }
    if (wrong.every((one) => isSame(of(one), limiting.change))) {
      return `Efnin eyðast og myndast í hlutfalli við stuðlana, ekki jafn mikið af öllum. ${again}`;
    }
    if (wrong.some((one) => isSame(of(one), (limiting.change * limiting.coeff) / one.coeff))) {
      return `Hlutfallið snýr öfugt. Deildu með stuðli ${limiting.formula} og margfaldaðu með stuðli hins efnisins. ${again}`;
    }
    return `Deildu mólum ${limiting.formula} með stuðli þess og margfaldaðu með stuðli hins efnisins. ${again}`;
  }
  if (wrong.some((one) => !one.product && isSame(of(one), one.start + one.change))) {
    return `Hvarfefnin eyðast, svo breytingin dregst frá því sem var í byrjun. ${again}`;
  }
  if (wrong.some((one) => !one.product && isSame(of(one), one.change))) {
    return `Þetta er það sem eyddist. Í lokin er það eftir sem ekki eyddist. ${again}`;
  }
  return `Leggðu breytinguna við það sem var í byrjun, með réttu formerki. ${again}`;
}

export const rowAnswer = ({ species }: TableProblem, row: TableRow): string =>
  species
    .map((one) => `{${one.formula}: ${row === 'breyting' ? signed(one) : moles(one.end)}}`)
    .join(', ') + ' mól.';

/** The working of a row, one line for each substance. */
export function rowWhy({ species, limiting }: TableProblem, row: TableRow): string {
  if (row === 'lok') {
    return species
      .map(
        (one) =>
          `${one.formula}: {${moles(one.start)} ${one.product ? '+' : '−'} ${moles(one.change)} = ${moles(one.end)} mól}`
      )
      .join('\n');
  }
  const rest = species.filter((one) => one !== limiting);
  return [
    `${limiting.formula} klárast: {${moles(limiting.start)} mól}`,
    ...rest.map(
      ({ formula, coeff, change }) =>
        `${formula}: {${moles(limiting.start)} ÷ ${limiting.coeff} × ${coeff} = ${moles(change)} mól}`
    ),
  ].join('\n');
}

// ---------------------------------------------------------------------- í grömm

/** The molar mass as the screen prints it, which is what the answer is worked from. */
export const printedMass = ({ formula }: TableSpecies): string =>
  formatDecimal(molarMassOf(formula), 2);

const GRAMS_TOLERANCE = 0.02;

export function gramsTarget({ weighed, excess }: TableProblem): Target {
  const mass = parseStudentNumber(printedMass(weighed));
  const raw = weighed.end * mass;
  const printed = fixed(raw, 1);
  const slips: Slip[] = [
    {
      value: (excess.start / excess.coeff) * weighed.coeff * mass,
      text: `Þetta fengist ef allt af ${excess.formula} eyddist. Lestu mólin í lokin úr töflunni.`,
    },
    { value: weighed.end / mass, text: 'Hér er deilt með mólmassanum. Á að deila eða margfalda?' },
    {
      value: raw * weighed.coeff,
      text: 'Stuðullinn er þegar kominn inn í mólin í töflunni. Ekki nota hann aftur.',
    },
  ];
  return {
    raw,
    printed,
    accepts: share(raw, printed, GRAMS_TOLERANCE),
    coarse: 'Skrifaðu töluna með einum aukastaf.',
    slips: slips.filter(({ value }) => Math.abs(value - raw) > raw * GRAMS_TOLERANCE),
    general: `Lestu mólin af ${weighed.formula} úr neðstu línu töflunnar og margfaldaðu með mólmassanum.`,
  };
}

export const gramsWhy = (problem: TableProblem): string =>
  `{${moles(problem.weighed.end)} mól × ${printedMass(problem.weighed)} g/mól = ${gramsTarget(problem).printed.text} g}`;
