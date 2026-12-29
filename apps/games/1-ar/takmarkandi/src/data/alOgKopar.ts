/**
 * Ál og kopar: the class lab "Verkleg æfing: Takmarkandi þáttur" of EFNA2MH03,
 * at the bench.
 *
 * Each group weighs out its own masses of ál and kopar(II)klóríð, dissolves the
 * salt in 100 mL of water and drops the ál in. Copper comes out on the ál, and
 * the worksheet's table then takes the group from grams to moles, to the
 * limiting reactant, and back to the grams left in the glass.
 *
 * The only numbers stored are the six groups' masses, as the balance shows
 * them. The coefficients are found from the formulas, the molar masses from the
 * shared atomic masses, and every later line from the values as the Mæliblað
 * prints them, so each line on screen can be redone by hand from the one above.
 *
 * The jar on the shelf holds the dihydrate, CuCl₂·2H₂O (Siggi, 2026-12-23,
 * `docs/REVIEW-QUEUE.md` C40), so that is what the balance weighs
 * (`WEIGHED_SALT`): its molar mass turns the grams into moles, and the grams
 * left over are counted the same way. The equation and the mole lines write
 * CuCl₂, as the worksheet does, since the crystal water goes into the solution.
 */
import { ATOMIC_MASSES, type ElementSymbol } from '@shared/data/elements';
import { formatDecimal, formulaParts, parseFormula, parseStudentNumber } from '@shared/utils';

const num = parseStudentNumber;

// ------------------------------------------------------------- what is given

/** The four substances of the equation, in the order it writes them. */
export type Species = 'al' | 'salt' | 'alcl3' | 'cu';
export type ReactantId = 'al' | 'salt';
export type ProductId = 'alcl3' | 'cu';

/**
 * What the group weighs out as kopar(II)klóríð: the salt as the jar holds it,
 * with its crystal water. A hydrate's name declines its last word only.
 */
export const WEIGHED_SALT = {
  formula: 'CuCl₂·2H₂O',
  name: 'kopar(II)klóríð díhýdrat',
  dative: 'kopar(II)klóríð díhýdrati',
};

/** The substances as the equation writes them: the salt as it is in the solution. */
export const SUBSTANCES: Record<Species, { formula: string; name: string }> = {
  al: { formula: 'Al', name: 'ál' },
  salt: { formula: 'CuCl₂', name: 'kopar(II)klóríð' },
  alcl3: { formula: 'AlCl₃', name: 'álklóríð' },
  cu: { formula: 'Cu', name: 'kopar' },
};

export const REACTANTS: ReactantId[] = ['al', 'salt'];
export const PRODUCTS: ProductId[] = ['alcl3', 'cu'];
export const SPECIES: Species[] = [...REACTANTS, ...PRODUCTS];

export const formulaOf = (species: Species): string => SUBSTANCES[species].formula;
/** A substance as the balance meets it: the salt with its crystal water, the rest as written. */
export const weighedFormulaOf = (species: Species): string =>
  species === 'salt' ? WEIGHED_SALT.formula : formulaOf(species);
const otherReactant = (reactant: ReactantId): ReactantId => (reactant === 'al' ? 'salt' : 'al');

/** How much water the salt is dissolved in, in mL. */
export const WATER_ML = 100;

export type GroupId = 1 | 2 | 3 | 4 | 5 | 6;

/** One line of the worksheet's table of groups: the two masses, as the balance shows them. */
export interface Group {
  id: GroupId;
  al: string;
  salt: string;
}

/**
 * The worksheet's table, but for the salt of hópur 3: 2,50 g where the sheet
 * printed before 2026-12-24 says 2,00 g (Siggi, 2026-12-24). The jar holds the
 * dihydrate, and at 2,00 g the salt ran out first in four groups of six. At
 * 2,50 g the ál does in hópur 3, so three groups have each kind.
 */
export const GROUPS: Group[] = [
  { id: 1, al: '1,00', salt: '2,00' },
  { id: 2, al: '0,50', salt: '2,00' },
  { id: 3, al: '0,25', salt: '2,50' },
  { id: 4, al: '0,50', salt: '6,00' },
  { id: 5, al: '1,00', salt: '5,00' },
  { id: 6, al: '0,25', salt: '6,00' },
];

export const groupById = (id: GroupId): Group => GROUPS.find((group) => group.id === id)!;

/** "Hópur 3: 0,25 g ál og 2,50 g kopar(II)klóríð díhýdrat", as a line of the table of groups reads. */
export const groupLabel = (group: Group): string =>
  `Hópur ${group.id}: ${group.al} g ál og ${group.salt} g ${WEIGHED_SALT.name}`;

/** The headings of the worksheet's table of groups. The salt stands as its formula, which says what the jar holds. */
export const GROUP_HEADINGS: [string, string, string] = [
  'Hópur',
  `Massi ${SUBSTANCES.al.name}s`,
  `Massi ${WEIGHED_SALT.formula}`,
];

/** A group's line under those headings. */
export const groupCells = (group: Group): [string, string, string] => [
  `Hópur ${group.id}`,
  `${group.al} g`,
  `${group.salt} g`,
];

// ------------------------------------------------------------------ printing

/** A number as the Mæliblað prints it: the value it rounds to, and its text. */
export interface Printed {
  value: number;
  decimals: number;
  text: string;
}

/**
 * Half-way values round up, as on paper: 0,02775 is 0,0278. A float holds such
 * a value a hair under or over, so it is nudged up by less than any digit shown
 * before it is rounded.
 */
const NUDGE = 1 + 1e-12;

function fixed(value: number, decimals: number): Printed {
  const rounded = Number((value * NUDGE).toFixed(decimals));
  return { value: rounded, decimals, text: formatDecimal(rounded, decimals) };
}

const ZERO: Printed = { value: 0, decimals: 0, text: '0' };

/** To three significant figures, as the worksheet's mole lines are kept. */
function significant(value: number, figures = 3): Printed {
  if (value === 0) return ZERO;
  const [, exponent] = (value * NUDGE).toExponential(figures - 1).split('e');
  return fixed(value, Math.max(0, figures - 1 - Number(exponent)));
}

/** A value read off the balance, with the decimals it shows. */
function reading(text: string): Printed {
  const decimals = (text.split(',')[1] ?? '').length;
  return { value: num(text), decimals, text };
}

/** "1, 2 og 3". */
const listed = (parts: (string | number)[]): string =>
  parts.length < 2
    ? parts.join('')
    : `${parts.slice(0, -1).join(', ')} og ${parts[parts.length - 1]}`;

// --------------------------------------------------------------- the equation

export type Coefficients = Record<Species, number>;

/** How many atoms of each element stand on each side with the given coefficients. */
export interface AtomCount {
  element: ElementSymbol;
  left: number;
  right: number;
}

const ATOMS: Record<Species, { symbol: ElementSymbol; count: number }[]> = {
  al: parseFormula(formulaOf('al')),
  salt: parseFormula(formulaOf('salt')),
  alcl3: parseFormula(formulaOf('alcl3')),
  cu: parseFormula(formulaOf('cu')),
};

/** The elements of the equation, in the order its formulas first name them. */
export const ELEMENTS: ElementSymbol[] = [
  ...new Set(SPECIES.flatMap((species) => ATOMS[species].map((atom) => atom.symbol))),
];

export function atomCounts(given: Coefficients): AtomCount[] {
  const side = (members: Species[], element: ElementSymbol) =>
    members.reduce(
      (sum, species) =>
        sum + given[species] * (ATOMS[species].find((atom) => atom.symbol === element)?.count ?? 0),
      0
    );
  return ELEMENTS.map((element) => ({
    element,
    left: side(REACTANTS, element),
    right: side(PRODUCTS, element),
  }));
}

const balanced = (given: Coefficients): boolean =>
  atomCounts(given).every((count) => count.left === count.right);

/** The highest coefficient the steppers offer. */
export const MAX_COEFFICIENT = 9;

/**
 * The lowest whole coefficients that balance the equation, found from the
 * formulas. Nothing balances a wrong formula, so that throws here and not at a
 * student.
 */
function balance(): Coefficients {
  let best: Coefficients | null = null;
  const sum = (given: Coefficients) =>
    SPECIES.reduce((total, species) => total + given[species], 0);
  for (let al = 1; al <= MAX_COEFFICIENT; al++) {
    for (let salt = 1; salt <= MAX_COEFFICIENT; salt++) {
      for (let alcl3 = 1; alcl3 <= MAX_COEFFICIENT; alcl3++) {
        for (let cu = 1; cu <= MAX_COEFFICIENT; cu++) {
          const given = { al, salt, alcl3, cu };
          if (balanced(given) && (best === null || sum(given) < sum(best))) best = given;
        }
      }
    }
  }
  if (best === null) {
    throw new Error(
      `No coefficients up to ${MAX_COEFFICIENT} balance ${SPECIES.map(formulaOf).join(', ')}`
    );
  }
  return best;
}

export const COEFFICIENTS: Coefficients = balance();

/** The equation as the game writes equations: "2Al + 3CuCl₂ → 2AlCl₃ + 3Cu". */
export function equationText(given: Coefficients = COEFFICIENTS): string {
  const term = (species: Species) =>
    `${given[species] === 1 ? '' : given[species]}${formulaOf(species)}`;
  return `${REACTANTS.map(term).join(' + ')} → ${PRODUCTS.map(term).join(' + ')}`;
}

// --------------------------------------------------------------- molar masses

/**
 * An atomic mass as the bench prints it, in g/mól: to four significant figures,
 * as a periodic table gives them, so hydrogen is 1,008 and oxygen 16,00.
 */
export const atomicMass = (element: ElementSymbol): Printed =>
  significant(ATOMIC_MASSES[element], 4);

type Atoms = { symbol: ElementSymbol; count: number }[];

/** The atoms weighed as the bench prints them, so a sum on screen can be redone by hand. */
const weigh = (atoms: Atoms, times: (atom: Atoms[number]) => number = (atom) => atom.count) =>
  atoms.reduce((sum, atom) => sum + atomicMass(atom.symbol).value * times(atom), 0);

/** The parts each substance is weighed in: the salt, and beside it its crystal water. */
const WEIGHED_PARTS = Object.fromEntries(
  SPECIES.map((species) => [species, formulaParts(weighedFormulaOf(species))])
) as Record<Species, ReturnType<typeof formulaParts>>;

/** The elements of the substances on the balance, in the order their formulas first name them. */
export const MASS_ELEMENTS: ElementSymbol[] = [
  ...new Set(
    SPECIES.flatMap((species) =>
      WEIGHED_PARTS[species].flatMap((part) => part.atoms.map((atom) => atom.symbol))
    )
  ),
];

/**
 * A molar mass as the Mæliblað prints it, in g/mól: the sum of the printed
 * atomic masses of the substance as it is weighed, so the salt's is the
 * dihydrate's.
 */
export const molarMass = (species: Species): Printed =>
  fixed(
    WEIGHED_PARTS[species].reduce((sum, part) => sum + part.times * weigh(part.atoms), 0),
    2
  );

/** The molar mass of the salt without its crystal water: what a sum that forgets the water gives. */
const dryMolarMass = (species: Species): number => weigh(WEIGHED_PARTS[species][0].atoms);

/** The crystal water in a mole of the salt as weighed, in g. */
const CRYSTAL_WATER = WEIGHED_PARTS.salt
  .slice(1)
  .reduce((sum, part) => sum + part.times * weigh(part.atoms), 0);

/** "63,55 + 2 × 35,45": the sum one part of a formula is, from the printed atomic masses. */
const partSum = (atoms: Atoms): string =>
  atoms
    .map(({ symbol, count }) =>
      count === 1 ? atomicMass(symbol).text : `${count} × ${atomicMass(symbol).text}`
    )
    .join(' + ');

/** "63,55 + 2 × 35,45 + 2 × (2 × 1,008 + 16,00)": the sum a molar mass is, the water in brackets. */
const molarSum = (species: Species): string =>
  WEIGHED_PARTS[species]
    .map((part) =>
      part.times === 1 ? partSum(part.atoms) : `${part.times} × (${partSum(part.atoms)})`
    )
    .join(' + ');

// ------------------------------------------------------------------ the chain

/**
 * A group's whole table. Each line is worked out from the printed values of
 * the line before, and kept both as printed and as it comes out before
 * rounding (`raw`), which is what a careful student's answer is held to.
 */
export interface Chain {
  group: Group;
  /** Massi í byrjun, g. */
  mass: Record<ReactantId, Printed>;
  /** Í byrjun, mól. */
  start: Record<ReactantId, Printed>;
  startRaw: Record<ReactantId, number>;
  /** Mól í byrjun divided by the coefficient: the lower one runs out first. */
  quotient: Record<ReactantId, Printed>;
  limiting: ReactantId;
  excess: ReactantId;
  /** Breyting, mól, without its sign: what is used up or formed. */
  change: Record<Species, Printed>;
  changeRaw: Record<Species, number>;
  /** Mól í lokin. */
  end: Record<Species, Printed>;
  endRaw: Record<Species, number>;
  /** Massi í lok, g. */
  endMass: Record<Species, Printed>;
  endMassRaw: Record<Species, number>;
}

export function chainFor(group: Group): Chain {
  const mass = { al: reading(group.al), salt: reading(group.salt) };
  const startRaw = {
    al: mass.al.value / molarMass('al').value,
    salt: mass.salt.value / molarMass('salt').value,
  };
  const start = { al: significant(startRaw.al), salt: significant(startRaw.salt) };

  const share = (reactant: ReactantId) => start[reactant].value / COEFFICIENTS[reactant];
  if (share('al') === share('salt')) {
    throw new Error(`Hópur ${group.id}: neither reactant limits, so the bench has no question`);
  }
  const limiting: ReactantId = share('al') < share('salt') ? 'al' : 'salt';
  const excess = otherReactant(limiting);
  const quotient = { al: significant(share('al')), salt: significant(share('salt')) };

  // What the limiting reactant's moles turn into, by the ratio of coefficients.
  const through = (species: Species) =>
    (start[limiting].value * COEFFICIENTS[species]) / COEFFICIENTS[limiting];
  const changeRaw = {} as Record<Species, number>;
  const change = {} as Record<Species, Printed>;
  for (const species of SPECIES) {
    changeRaw[species] = species === limiting ? start[limiting].value : through(species);
    change[species] = species === limiting ? start[limiting] : significant(changeRaw[species]);
  }

  // A difference keeps the decimals of the coarser of its two terms.
  const leftRaw = start[excess].value - change[excess].value;
  const left = fixed(leftRaw, Math.min(start[excess].decimals, change[excess].decimals));
  const endRaw = {} as Record<Species, number>;
  const end = {} as Record<Species, Printed>;
  const endMassRaw = {} as Record<Species, number>;
  const endMass = {} as Record<Species, Printed>;
  for (const species of SPECIES) {
    const gone = species === limiting;
    endRaw[species] = gone ? 0 : species === excess ? leftRaw : change[species].value;
    end[species] = gone ? ZERO : species === excess ? left : change[species];
    endMassRaw[species] = end[species].value * molarMass(species).value;
    endMass[species] = gone ? ZERO : fixed(endMassRaw[species], 2);
  }

  return {
    group,
    mass,
    start,
    startRaw,
    quotient,
    limiting,
    excess,
    change,
    changeRaw,
    end,
    endRaw,
    endMass,
    endMassRaw,
  };
}

/**
 * The masses weighed at the start and the masses of the table's last line, each
 * summed as printed, and the crystal water of the salt that reacted. That water
 * is weighed with the salt and stands in no column at the end: it is in the
 * solution. So the end falls short of the start by it, to within the rounding
 * of the lines above.
 */
export function massTotals(chain: Chain): { start: Printed; end: Printed; water: Printed } {
  const startSum = chain.mass.al.value + chain.mass.salt.value;
  const endSum = SPECIES.reduce((sum, species) => sum + chain.endMass[species].value, 0);
  return {
    start: fixed(startSum, 2),
    end: fixed(endSum, 2),
    water: fixed(chain.change.salt.value * CRYSTAL_WATER, 2),
  };
}

// -------------------------------------------------------------------- items

/** One answer of a multiple-choice item. `explanation` says what is wrong with it, or why it is right. */
export interface ChoiceOption {
  id: string;
  text: string;
  correct: boolean;
  explanation: string;
}

export type ItemType =
  | 'equation'
  | 'observe'
  | 'molarMass'
  | 'startMoles'
  | 'limiting'
  | 'used'
  | 'formed'
  | 'left'
  | 'endMasses';

/** A number the student types: the key its answer is kept under, and its row on the bench. */
export interface Field {
  key: string;
  species: Species;
  label: string;
  unit: string;
  /** The sign of a change, shown before the field. */
  prefix?: string;
}

export interface BenchItem {
  type: ItemType;
  prompt: string;
  note?: string;
  /** A multiple-choice item's answers, in the order shown. */
  options?: ChoiceOption[];
  /** A typed item's fields, in the order shown. */
  fields?: Field[];
}

const LETTERS = ['a', 'b', 'c', 'd'];

/** What the solid on the ál is. Each option says why it is or is not. */
function solidOptions(): ChoiceOption[] {
  const { al, salt, alcl3, cu } = SUBSTANCES;
  const options = [
    {
      text: `Álklóríð, ${alcl3.formula}`,
      correct: false,
      explanation:
        'Álklóríð leysist vel í vatni og lausn þess er litlaus. Það sést því ekki sem fast efni í glasinu.',
    },
    {
      text: `Kopar, ${cu.formula}`,
      correct: true,
      explanation: `Kopar er rauðbrúnn málmur. Hann var í lausninni sem ${salt.name} og sest nú á álið sem frumefnið kopar, ${cu.formula}. Ál fer í staðinn út í lausnina og myndar ${alcl3.name}, ${alcl3.formula}, sem er litlaust í vatni.`,
    },
    {
      text: `Kopar(II)klóríð, ${salt.formula}`,
      correct: false,
      explanation:
        'Kopar(II)klóríðið er uppleyst og gefur lausninni blágræna litinn. Fasta efnið sem sest á álið er annað efni.',
    },
    {
      text: `Ál, ${al.formula}`,
      correct: false,
      explanation: 'Ál er silfurgrár málmur. Rauðbrúna efnið sest utan á það.',
    },
  ];
  return options.map((option, i) => ({ id: LETTERS[i], ...option }));
}

/**
 * Which reactant runs out first. A wrong pick is told which comparison misleads
 * it; the right one prints both quotients.
 */
function limitingOptions(chain: Chain): ChoiceOption[] {
  const { limiting, excess, start, quotient, mass } = chain;
  const line = (reactant: ReactantId) =>
    `${formulaOf(reactant)}: ${start[reactant].text} mól ÷ ${COEFFICIENTS[reactant]} = ${quotient[reactant].text}.`;
  const right = `${line('al')} ${line('salt')} Lægri talan er hjá ${formulaOf(limiting)}. Það klárast því fyrst og er takmarkandi hvarfefnið. ${formulaOf(excess)} er í umframmagni.`;
  const method = 'Deildu mólfjölda hvors hvarfefnis með stuðli þess í jöfnunni og berðu saman.';
  const misled =
    start[excess].value < start[limiting].value
      ? `Færri mól eru af ${formulaOf(excess)}, en mólfjöldinn einn og sér segir ekki hvort efnið klárast fyrst. ${method}`
      : mass[excess].value < mass[limiting].value
        ? `Minni massi er af ${formulaOf(excess)}, en massinn segir ekki hvort efnið klárast fyrst. ${method}`
        : `Efnin hvarfast ekki í hlutföllunum 1 : 1. ${method}`;
  const reactantOption = (reactant: ReactantId, i: number): ChoiceOption => ({
    id: LETTERS[i],
    text: `${reactant === 'al' ? 'Ál' : 'Kopar(II)klóríð'}, ${formulaOf(reactant)}`,
    correct: reactant === limiting,
    explanation: reactant === limiting ? right : misled,
  });
  return [
    reactantOption('al', 0),
    reactantOption('salt', 1),
    {
      id: LETTERS[2],
      text: 'Hvorugt: þau klárast bæði samtímis',
      correct: false,
      explanation: `Þá þyrfti mólfjöldi deilt með stuðli að vera sá sami hjá báðum efnunum. ${method}`,
    },
  ];
}

const reactantField = (species: ReactantId, label: string, extra: Partial<Field> = {}): Field => ({
  key: species,
  species,
  label: `${formulaOf(species)} ${label}`,
  unit: 'mól',
  ...extra,
});

/** The nine graded steps of a group's bench, in the order of the worksheet. */
export function itemsFor(chain: Chain): BenchItem[] {
  const { group, limiting, excess } = chain;
  const { salt, alcl3, cu } = SUBSTANCES;
  return [
    {
      type: 'equation',
      prompt: 'Stilltu efnajöfnu hvarfsins.',
      note: `Ál hvarfast við ${salt.name} í vatnslausn. Þá myndast ${cu.name} og ${alcl3.name}.`,
    },
    {
      type: 'observe',
      prompt:
        'Vigtaðu efnin, leystu kopar(II)klóríðið upp og settu álið út í. Hvaða efni er það sem sest á álið?',
      note: `Hópur ${group.id}: ${group.salt} g af ${WEIGHED_SALT.dative}, ${WATER_ML} mL af afjónuðu vatni og ${group.al} g af áli.`,
      options: solidOptions(),
    },
    {
      type: 'molarMass',
      prompt: 'Reiknaðu mólmassa efnasambandanna tveggja.',
      note: `Saltið í krukkunni er með kristalvatni, ${WEIGHED_SALT.formula}: vatnssameindir eru bundnar í kristöllunum. Vatnið var vigtað með og telst því með í mólmassanum. Mólmassar áls og kopars eru þegar á mæliblaðinu.`,
      fields: (['salt', 'alcl3'] as Species[]).map((species) => ({
        key: species,
        species,
        label: `Mólmassi ${weighedFormulaOf(species)}`,
        unit: 'g/mól',
      })),
    },
    {
      type: 'startMoles',
      prompt: 'Hve mörg mól af hvoru hvarfefni voru í glasinu í byrjun?',
      fields: REACTANTS.map((species) => reactantField(species, 'í byrjun')),
    },
    {
      type: 'limiting',
      prompt: 'Hvort hvarfefnið er takmarkandi?',
      options: limitingOptions(chain),
    },
    {
      type: 'used',
      prompt: 'Hve mörg mól af hvoru hvarfefni eyðast í hvarfinu?',
      note: `${formulaOf(limiting)} er takmarkandi hvarfefnið.`,
      fields: REACTANTS.map((species) => reactantField(species, 'sem eyðist', { prefix: '−' })),
    },
    {
      type: 'formed',
      prompt: 'Hve mörg mól af hvoru myndefni myndast?',
      note: `Stillta jafnan er ${equationText()}.`,
      fields: PRODUCTS.map((species) => ({
        key: species,
        species,
        label: `${formulaOf(species)} sem myndast`,
        unit: 'mól',
        prefix: '+',
      })),
    },
    {
      type: 'left',
      prompt: `Hve mörg mól af ${formulaOf(excess)} eru eftir þegar hvarfinu er lokið?`,
      note: `${formulaOf(excess)} er í umframmagni, svo hluti þess hvarfast ekki.`,
      fields: [reactantField(excess, 'í lokin')],
    },
    {
      type: 'endMasses',
      prompt: 'Reiknaðu massa efnanna sem eru í glasinu í lokin.',
      note:
        `Massi ${alcl3.formula} í lokin er fræðilegar heimtur þess: það mesta sem getur myndast.` +
        (excess === 'salt'
          ? ` Afgangurinn af saltinu er talinn eins og það var vigtað, sem ${WEIGHED_SALT.formula}.`
          : ''),
      fields: ([...PRODUCTS, excess] as Species[]).map((species) => ({
        key: species,
        species,
        label: `${weighedFormulaOf(species)} í lokin`,
        unit: 'g',
      })),
    },
  ];
}

/** How many graded steps the bench has, whatever the group. */
export const ITEM_COUNT = itemsFor(chainFor(GROUPS[0])).length;

/** Where an item stands among the nine. */
export const ITEM_TYPES: ItemType[] = itemsFor(chainFor(GROUPS[0])).map((item) => item.type);
export const itemIndex = (type: ItemType): number => ITEM_TYPES.indexOf(type);

/** A full stop where a text has none, so another sentence can follow it. */
const sentence = (text: string): string => (/[.!?]$/.test(text) ? text : `${text}.`);

/**
 * The reason under the verdict of a multiple-choice item. A right answer and a
 * first wrong one get the chosen option's own reason, which says what is wrong
 * with it and no more. A second wrong one prints the answer too.
 */
export function choiceReason(item: BenchItem, picked: string, showAnswer: boolean): string {
  const options = item.options ?? [];
  const chosen = options.find((option) => option.id === picked);
  const right = options.find((option) => option.correct);
  if (!chosen || !right) return '';
  if (chosen.correct || !showAnswer) return chosen.explanation;
  return `${sentence(chosen.explanation)} Rétt svar: ${sentence(right.text)} ${right.explanation}`;
}

// --------------------------------------------------------------- the bench

/** What the student does at the bench, in the worksheet's order. */
export type LabStep = 'weighSalt' | 'dissolve' | 'weighAl' | 'react';
export const LAB_STEPS: LabStep[] = ['weighSalt', 'dissolve', 'weighAl', 'react'];

/** The button of each step, and what the bench says once it is done. */
export const LAB_ACTIONS: Record<LabStep, string> = {
  weighSalt: 'Vigta kopar(II)klóríðið',
  dissolve: 'Leysa upp í vatninu',
  weighAl: 'Vigta álið',
  react: 'Setja álið út í lausnina',
};

/** The line under the bench after so many steps: what the student would see. */
export function labStatus(group: Group, done: number): string {
  switch (done) {
    case 0:
      return 'Vogin er tóm og bikarglasið líka.';
    case 1:
      return `Vogin sýnir ${group.salt} g af ${WEIGHED_SALT.dative}.`;
    case 2:
      return `Kopar(II)klóríðið er uppleyst í ${WATER_ML} mL af vatni. Lausnin er blágræn.`;
    case 3:
      return `Vogin sýnir ${group.al} g af áli.`;
    default:
      return 'Rauðbrúnt efni sest á álið og lausnin hitnar.';
  }
}

// -------------------------------------------------------------- the prediction

export type GlassOutcome =
  'litlaus-al' | 'blagraen-ekkert-al' | 'litlaus-ekkert-al' | 'blagraen-al';

/** The one prediction: what the glass shows next lesson. Never counted. */
export interface Prediction {
  /** The index of the item it stands before. */
  before: number;
  /** What the question is about, said before it. */
  setup: string;
  question: string;
  options: { id: GlassOutcome; label: string }[];
  outcome: GlassOutcome;
  explanation: string;
}

/**
 * Under a tenth of the salt left: the glass is so pale that it can pass for
 * colourless, and the prediction's explanation says so (hópur 3).
 */
const FAINT_SHARE = 0.1;

export function predictionFor(chain: Chain): Prediction {
  const { limiting, excess, start, end } = chain;
  const saltLeft = excess === 'salt';
  const share = saltLeft ? end.salt.value / start.salt.value : 0;
  const stillThere =
    share < FAINT_SHARE
      ? `Af því eru þó aðeins um ${Math.round(100 * share)} % eftir í lausninni. Hún er því enn blágræn en mjög ljós og getur virst nærri litlaus.`
      : 'Hluti þess er því enn í lausninni og hún er áfram blágræn, en ljósari en í byrjun.';
  return {
    before: itemIndex('used'),
    setup: `Glasið fær að standa til næstu kennslustundar. ${formulaOf(limiting)} er takmarkandi hvarfefnið.`,
    question: 'Hvernig lítur glasið út ef hvarfið gengur til enda?',
    options: [
      { id: 'litlaus-al', label: 'Lausnin er orðin litlaus og ál er eftir í glasinu' },
      { id: 'blagraen-ekkert-al', label: 'Lausnin er enn blágræn og allt álið er horfið' },
      { id: 'litlaus-ekkert-al', label: 'Lausnin er orðin litlaus og allt álið er horfið' },
      { id: 'blagraen-al', label: 'Lausnin er enn blágræn og ál er eftir í glasinu' },
    ],
    outcome: saltLeft ? 'blagraen-ekkert-al' : 'litlaus-al',
    explanation: saltLeft
      ? `Álið klárast, svo á botninum er aðeins koparinn sem myndaðist. Kopar(II)klóríð er í umframmagni. ${stillThere} Berðu þetta saman við glasið ykkar í næstu kennslustund.`
      : 'Kopar(II)klóríðið klárast og það gaf lausninni litinn. Lausnin verður því litlaus. Ál er í umframmagni, svo hluti þess er eftir í glasinu, þakinn kopar. Berðu þetta saman við glasið ykkar í næstu kennslustund.',
  };
}

// ------------------------------------------------------------------ grading

export interface Verdict {
  right: boolean;
  /** Said after a first wrong try: what to look at, never the answer. */
  hint: string;
  /**
   * The answer cannot be marked as it stands: it is not a number, it is
   * rounded too far to tell right from wrong, or it is a difference of numbers
   * rounded before they were subtracted. The bench asks for it again and no try
   * is used.
   */
  ask?: boolean;
}

/**
 * How far a calculated answer may be from the bench's. Carrying every digit
 * through the table moves an answer by up to 0,5 %, and a line rounded to two
 * figures moves it further. The nearest wrong method, the yield worked from the
 * reactant in excess, is 5,7 % off: in hópur 3, where the two reactants are
 * nearly in the ratio of the equation. What is left of the salt there is the
 * one answer this does not hold (`judgeEndMasses`). `al-og-kopar.test.ts` holds
 * all of it.
 */
export const TOLERANCE = 0.03;
/**
 * A molar mass is held closer: 0,25 % takes a sum rounded to one decimal, or
 * made from atomic masses with fewer digits, and is far inside the nearest
 * slip, a chlorine atom or a water molecule too few.
 */
export const MOLAR_TOLERANCE = 0.0025;

const RIGHT: Verdict = { right: true, hint: '' };
const wrong = (hint: string): Verdict => ({ right: false, hint });
const ask = (hint: string): Verdict => ({ right: false, hint, ask: true });

export const UNREADABLE = 'Ég gat ekki lesið töluna. Skrifaðu hana með kommu, til dæmis 0,025.';
const MISPLACED = 'Tölustafirnir eru réttir en komman er ekki á réttum stað.';
const SWAPPED = 'Tölurnar eru réttar en hafa víxlast á milli reitanna.';
const ONE_TO_ONE = 'Efnin hvarfast ekki í hlutföllunum 1 : 1. Notaðu stuðlana úr stilltu jöfnunni.';

const near = (value: number, target: number, tolerance = TOLERANCE): boolean =>
  Number.isFinite(value) && Math.abs(value - target) <= Math.abs(target) * tolerance;
/** A value the Mæliblað prints: right to half its last digit. */
const same = (value: number, target: number, decimals: number): boolean =>
  Number.isFinite(value) && Math.abs(value - target) <= 0.5 * 10 ** -decimals + 1e-9;
/** The right digits with the comma a place or two off. */
const shifted = (value: number, target: number): boolean =>
  [-2, -1, 1, 2].some((power) => near(value * 10 ** power, target));

/** Right where it is the careful answer within the tolerance, or the value as printed. */
const accepts = (value: number, raw: number, printed: Printed, tolerance = TOLERANCE): boolean =>
  near(value, raw, tolerance) || same(value, printed.value, printed.decimals);

/** How many decimals a plainly written number carries, or null where it is written another way. */
function typedDecimals(typed: string): number | null {
  const match = typed.trim().match(/^[-+−]?\d+(?:[.,](\d+))?$/);
  return match ? (match[1] ?? '').length : null;
}

/**
 * A right value rounded further than the tolerance allows: written with fewer
 * decimals than the Mæliblað prints, and what an answer inside the tolerance
 * rounds to at that many. The band matters where little is left of a reactant
 * (hópur 3: 0,0008 mól of the salt), since a student who writes 0,001 has
 * written what a right answer rounds to, which the printed value alone would
 * not own.
 */
function coarse(
  typed: string,
  value: number,
  raw: number,
  printed: Printed,
  tolerance = TOLERANCE
): boolean {
  const decimals = typedDecimals(typed);
  if (decimals === null || decimals >= printed.decimals || value === 0) return false;
  return Math.abs(value - raw) <= Math.abs(raw) * tolerance + 0.5 * 10 ** -decimals + 1e-9;
}

const COARSE_MOLES =
  'Þetta er of gróft námundað til að meta það. Skráðu mólfjöldann með þremur markverðum stöfum.';
const COARSE_GRAMS =
  'Þetta er of gróft námundað til að meta það. Skráðu massann með tveimur aukastöfum.';
const COARSE_MOLAR =
  'Þetta er of gróft námundað til að meta það. Skráðu mólmassann með tveimur aukastöfum, eins og atómmassarnir eru gefnir.';

/**
 * What is left when a term of the difference was rounded to two figures before
 * the subtraction. Where the two terms are close the answer then moves by far
 * more than the tolerance: hópur 3 has 0,0147 − 0,0139 = 0,0008 mól, and with
 * the amount used rounded to 0,014 it is 0,0007. Such an answer is the right
 * method with the rounding done a line too soon, so it is asked for again and
 * no try is used (Siggi, 2026-12-24, `docs/REVIEW-QUEUE.md` C40).
 */
function roundedEarly(value: number, chain: Chain): boolean {
  const { excess, start, startRaw, change, changeRaw, end } = chain;
  const twoFigures = (...values: number[]) => values.map((each) => significant(each, 2).value);
  const starts = [start[excess].value, ...twoFigures(start[excess].value, startRaw[excess])];
  const changes = [change[excess].value, ...twoFigures(change[excess].value, changeRaw[excess])];
  const decimals = end[excess].decimals;
  // The first of each list is the term as printed: that pair is the table's own line.
  return starts.some((from, i) =>
    changes.some((used, j) => (i > 0 || j > 0) && from > used && same(value, from - used, decimals))
  );
}

export const ROUNDED_EARLY =
  'Hér var námundað áður en dregið var frá og þá skekkist svarið. Dragðu frá með tölunum eins og mæliblaðið sýnir þær, með þremur markverðum stöfum.';

/** The typed answers of an item, by field key. */
export type Typed = Record<string, string>;

/** The answers as numbers, sign dropped: a change is typed beside its sign. */
function read(fields: Field[], typed: Typed): Record<string, number> | null {
  const values: Record<string, number> = {};
  for (const field of fields) {
    const value = num(typed[field.key] ?? '');
    if (!Number.isFinite(value)) return null;
    values[field.key] = Math.abs(value);
  }
  return values;
}

/** "Talan fyrir Al er rétt. " before the hint for a later field, so the student knows where to look. */
const settled = (done: Species[], named: (species: Species) => string = formulaOf): string =>
  done.length === 0
    ? ''
    : done.length === 1
      ? `Talan fyrir ${named(done[0])} er rétt. `
      : `Tölurnar fyrir ${listed(done.map(named))} eru réttar. `;

export function judgeEquation(given: Coefficients): Verdict {
  const off = atomCounts(given).filter((count) => count.left !== count.right);
  if (off.length > 0) {
    const where = off.map(
      (count) => `${count.element} (${count.left} vinstra megin, ${count.right} hægra megin)`
    );
    return wrong(
      `Jafnan er ekki stillt: ${listed(where)}. Breyttu stuðlunum þar til jafn mörg atóm eru beggja megin við örina.`
    );
  }
  if (SPECIES.every((species) => given[species] === COEFFICIENTS[species])) return RIGHT;
  return wrong(
    'Jafn mörg atóm eru beggja megin við örina, en stuðlarnir eru ekki lægstu heilu tölurnar. Deildu þeim öllum með sömu tölu.'
  );
}

/** "tvisvar", "9 sinnum": how often a part counted so many times is weighed. */
const sinnum = (times: number): string => (times === 2 ? 'tvisvar' : `${times} sinnum`);

/**
 * Where the crystal water was left out or counted once, or the subscript of a
 * formula was left out or given to the wrong element.
 */
function molarSlip(species: Species, value: number): string | null {
  const [salt, ...waters] = WEIGHED_PARTS[species];
  const formula = weighedFormulaOf(species);
  const water = waters.reduce((sum, part) => sum + part.times * weigh(part.atoms), 0);
  for (const part of waters) {
    if (near(value, weigh(salt.atoms), MOLAR_TOLERANCE)) {
      return `Þetta er mólmassi ${salt.formula} án kristalvatnsins. Saltið var vigtað sem ${formula}, svo vatnssameindirnar teljast með.`;
    }
    if (part.times > 1 && near(value, weigh(salt.atoms) + weigh(part.atoms), MOLAR_TOLERANCE)) {
      return `Talan ${part.times} framan við ${part.formula} segir að vatnssameindirnar séu ${part.times}. Mólmassi vatns telst því ${sinnum(part.times)}.`;
    }
  }
  const repeated = salt.atoms.find((atom) => atom.count > 1);
  if (!repeated) return null;
  const once = weigh(salt.atoms, () => 1) + water;
  if (near(value, once, MOLAR_TOLERANCE)) {
    return `Litla talan í ${formula} segir að ${repeated.symbol}-atómin séu ${repeated.count}. Atómmassi ${repeated.symbol} telst því ${sinnum(repeated.count)}.`;
  }
  const misplaced = weigh(salt.atoms, (atom) => (atom === repeated ? 1 : repeated.count)) + water;
  if (near(value, misplaced, MOLAR_TOLERANCE)) {
    return `Litla talan í ${formula} á við frumefnið sem stendur næst á undan henni, ${repeated.symbol}.`;
  }
  return null;
}

export function judgeMolarMass(item: BenchItem, typed: Typed): Verdict {
  const fields = item.fields!;
  const values = read(fields, typed);
  if (!values) return ask(UNREADABLE);
  const target = (field: Field) => molarMass(field.species);
  const right = (field: Field, value: number) => near(value, target(field).value, MOLAR_TOLERANCE);
  if (fields.every((field) => right(field, values[field.key]))) return RIGHT;
  const [first, second] = fields;
  if (right(first, values[second.key]) && right(second, values[first.key])) return wrong(SWAPPED);
  const done: Species[] = [];
  for (const field of fields) {
    const value = values[field.key];
    if (right(field, value)) {
      done.push(field.species);
      continue;
    }
    if (coarse(typed[field.key], value, target(field).value, target(field), MOLAR_TOLERANCE)) {
      return ask(COARSE_MOLAR);
    }
    const slip = molarSlip(field.species, value);
    return wrong(
      `${settled(done, weighedFormulaOf)}${slip ?? `Mólmassi ${weighedFormulaOf(field.species)} er summa atómmassa allra atómanna í formúlunni. Teldu hvert atóm jafn oft og formúlan segir.`}`
    );
  }
  return RIGHT;
}

export function judgeStartMoles(chain: Chain, item: BenchItem, typed: Typed): Verdict {
  const fields = item.fields!;
  const values = read(fields, typed);
  if (!values) return ask(UNREADABLE);
  const right = (reactant: ReactantId, value: number) =>
    accepts(value, chain.startRaw[reactant], chain.start[reactant]);
  if (REACTANTS.every((reactant) => right(reactant, values[reactant]))) return RIGHT;
  if (right('al', values.salt) && right('salt', values.al)) return wrong(SWAPPED);
  const done: Species[] = [];
  for (const reactant of REACTANTS) {
    const value = values[reactant];
    if (right(reactant, value)) {
      done.push(reactant);
      continue;
    }
    const mass = chain.mass[reactant].value;
    const molar = molarMass(reactant).value;
    const formula = formulaOf(reactant);
    const say = (hint: string) => wrong(`${settled(done)}${hint}`);
    if (near(value, mass * molar)) {
      return say(`Hér er margfaldað. Mólfjöldi ${formula} er massinn deilt með mólmassanum.`);
    }
    if (near(value, molar / mass)) {
      return say(`Þetta er öfugt hjá ${formula}: deildu massanum með mólmassanum.`);
    }
    if (near(value, mass / molarMass(otherReactant(reactant)).value)) {
      return say(`Notaðu mólmassa efnisins sjálfs, ${weighedFormulaOf(reactant)}.`);
    }
    if (weighedFormulaOf(reactant) !== formula && near(value, mass / dryMolarMass(reactant))) {
      return say(
        `Saltið var vigtað með kristalvatninu. Deildu massanum með mólmassa ${weighedFormulaOf(reactant)} af mæliblaðinu.`
      );
    }
    if (near(value, mass)) {
      return say(
        `Þetta er massi ${weighedFormulaOf(reactant)} í grömmum. Deildu honum með mólmassanum.`
      );
    }
    if (coarse(typed[reactant], value, chain.startRaw[reactant], chain.start[reactant])) {
      return ask(COARSE_MOLES);
    }
    if (shifted(value, chain.startRaw[reactant])) return say(MISPLACED);
    return say(
      `Mólfjöldi ${formula} er massinn af voginni deilt með mólmassa ${weighedFormulaOf(reactant)} af mæliblaðinu.`
    );
  }
  return RIGHT;
}

export function judgeUsed(chain: Chain, item: BenchItem, typed: Typed): Verdict {
  const values = read(item.fields!, typed);
  if (!values) return ask(UNREADABLE);
  const { limiting, excess, start, change, changeRaw } = chain;
  const lim = formulaOf(limiting);
  const exc = formulaOf(excess);

  const used = values[limiting];
  if (!accepts(used, changeRaw[limiting], change[limiting])) {
    if (coarse(typed[limiting], used, changeRaw[limiting], change[limiting])) {
      return ask(COARSE_MOLES);
    }
    return wrong(
      `${lim} er takmarkandi hvarfefnið og klárast. Hve mörg mól af því eyðast þá, miðað við það sem var í byrjun?`
    );
  }

  const value = values[excess];
  if (accepts(value, changeRaw[excess], change[excess])) return RIGHT;
  const say = (hint: string) => wrong(`${settled([limiting])}${hint}`);
  const ratio = COEFFICIENTS[excess] / COEFFICIENTS[limiting];
  if (near(value, start[excess].value)) {
    return say(
      `${exc} er í umframmagni og klárast ekki. Af því eyðist aðeins það sem ${lim} nær að hvarfast við.`
    );
  }
  if (near(value, start[limiting].value)) return say(ONE_TO_ONE);
  if (near(value, start[limiting].value / ratio)) {
    return say(
      `Hlutfall stuðlanna snýr öfugt. Stuðull efnisins sem þú reiknar, ${exc}, á að standa fyrir ofan strik.`
    );
  }
  if (coarse(typed[excess], value, changeRaw[excess], change[excess])) return ask(COARSE_MOLES);
  if (shifted(value, changeRaw[excess])) return say(MISPLACED);
  return say(
    `Margfaldaðu mólfjölda ${lim} með hlutfalli stuðlanna í jöfnunni: stuðull ${exc} deilt með stuðli ${lim}.`
  );
}

export function judgeFormed(chain: Chain, item: BenchItem, typed: Typed): Verdict {
  const values = read(item.fields!, typed);
  if (!values) return ask(UNREADABLE);
  const { limiting, excess, start, change, changeRaw } = chain;
  const right = (product: ProductId, value: number) =>
    accepts(value, changeRaw[product], change[product]);
  if (PRODUCTS.every((product) => right(product, values[product]))) return RIGHT;
  if (right('alcl3', values.cu) && right('cu', values.alcl3)) return wrong(SWAPPED);
  const lim = formulaOf(limiting);
  const done: Species[] = [];
  for (const product of PRODUCTS) {
    const value = values[product];
    if (right(product, value)) {
      done.push(product);
      continue;
    }
    const formula = formulaOf(product);
    const say = (hint: string) => wrong(`${settled(done)}${hint}`);
    const ratio = COEFFICIENTS[product] / COEFFICIENTS[limiting];
    if (ratio !== 1 && near(value, start[limiting].value)) return say(ONE_TO_ONE);
    if (ratio !== 1 && near(value, start[limiting].value / ratio)) {
      return say(
        `Hlutfall stuðlanna snýr öfugt hjá ${formula}. Stuðull efnisins sem myndast á að standa fyrir ofan strik.`
      );
    }
    if (near(value, (start[excess].value * COEFFICIENTS[product]) / COEFFICIENTS[excess])) {
      return say(
        `Svona mikið af ${formula} myndaðist ef allt ${formulaOf(excess)} næði að hvarfast, en það er í umframmagni. Reiknaðu út frá ${lim}.`
      );
    }
    if (coarse(typed[product], value, changeRaw[product], change[product])) {
      return ask(COARSE_MOLES);
    }
    if (shifted(value, changeRaw[product])) return say(MISPLACED);
    return say(
      `Margfaldaðu mólfjölda ${lim} sem eyðist með hlutfalli stuðlanna: stuðull ${formula} deilt með stuðli ${lim}.`
    );
  }
  return RIGHT;
}

export function judgeLeft(chain: Chain, item: BenchItem, typed: Typed): Verdict {
  const values = read(item.fields!, typed);
  if (!values) return ask(UNREADABLE);
  const { limiting, excess, start, change, end, endRaw } = chain;
  const value = values[excess];
  if (accepts(value, endRaw[excess], end[excess])) return RIGHT;
  const formula = formulaOf(excess);
  if (near(value, start[excess].value)) {
    return wrong(`Þetta er mólfjöldi ${formula} í byrjun. Dragðu frá það sem eyddist.`);
  }
  if (near(value, change[excess].value)) {
    return wrong(
      `Þetta er það sem eyddist af ${formula}. Hve mikið er þá eftir af því sem var í byrjun?`
    );
  }
  if (near(value, start[excess].value + change[excess].value)) {
    return wrong(`${formula} er hvarfefni og eyðist. Breytingin er því dregin frá, ekki lögð við.`);
  }
  if (near(value, Math.abs(start[excess].value - start[limiting].value))) {
    return wrong(
      `Dragðu frá það sem eyddist af ${formula} sjálfu, ekki mólfjölda ${formulaOf(limiting)}.`
    );
  }
  if (coarse(typed[excess], value, endRaw[excess], end[excess])) return ask(COARSE_MOLES);
  if (roundedEarly(value, chain)) return ask(ROUNDED_EARLY);
  if (shifted(value, endRaw[excess])) return wrong(MISPLACED);
  return wrong(`Mól í lokin eru mól í byrjun að frádregnu því sem eyddist af ${formula}.`);
}

export function judgeEndMasses(chain: Chain, item: BenchItem, typed: Typed): Verdict {
  const fields = item.fields!;
  const values = read(fields, typed);
  if (!values) return ask(UNREADABLE);
  const { excess, mass, change, end, endMass, endMassRaw } = chain;
  const done: Species[] = [];
  for (const { species, key } of fields) {
    const value = values[key];
    const molar = molarMass(species).value;
    // What is left is a difference of two rounded numbers. Where they are close
    // (hópur 3: 0,0147 − 0,0139 = 0,0008 mól) a student who carried every digit
    // has 0,00077 mól and 0,13 g against the table's 0,14 g, more than the
    // tolerance apart. So a mass is also right where it is the mass of an
    // amount that the line above takes as what is left.
    const ofLeftover =
      species === excess && same(value / molar, end[excess].value, end[excess].decimals);
    if (accepts(value, endMassRaw[species], endMass[species]) || ofLeftover) {
      done.push(species);
      continue;
    }
    const formula = weighedFormulaOf(species);
    const moles = end[species].value;
    const say = (hint: string) => wrong(`${settled(done, weighedFormulaOf)}${hint}`);
    if (near(value, moles)) {
      return say(
        `Þetta er mólfjöldi ${formula}. Margfaldaðu hann með mólmassanum til að fá massann í grömmum.`
      );
    }
    if (near(value, moles / molar)) {
      return say(`Hér er deilt hjá ${formula}. Massi er mólfjöldi margfaldaður með mólmassa.`);
    }
    if (species === excess && near(value, mass[excess].value)) {
      return say(`Þetta er massi ${formula} í byrjun. Hluti efnisins eyddist í hvarfinu.`);
    }
    if (species === excess && near(value, change[excess].value * molar)) {
      return say(
        `Þetta er massinn sem eyddist af ${formula}. Notaðu mólfjöldann sem er eftir í lokin.`
      );
    }
    if (formula !== formulaOf(species) && near(value, moles * dryMolarMass(species))) {
      return say(
        `Afgangurinn af saltinu er talinn eins og það var vigtað. Notaðu mólmassa ${formula} af mæliblaðinu.`
      );
    }
    if (SPECIES.some((peer) => peer !== species && near(value, moles * molarMass(peer).value))) {
      return say(`Notaðu mólmassa efnisins sjálfs, ${formula}.`);
    }
    if (coarse(typed[key], value, endMassRaw[species], endMass[species])) {
      return ask(COARSE_GRAMS);
    }
    if (shifted(value, endMassRaw[species])) return say(MISPLACED);
    return say(
      `Massi ${formula} er mólfjöldinn í lokin margfaldaður með mólmassa ${formula}. Báðar tölurnar eru á mæliblaðinu.`
    );
  }
  return RIGHT;
}

/** The verdict on a typed item. */
export function judge(chain: Chain, item: BenchItem, typed: Typed): Verdict {
  switch (item.type) {
    case 'molarMass':
      return judgeMolarMass(item, typed);
    case 'startMoles':
      return judgeStartMoles(chain, item, typed);
    case 'used':
      return judgeUsed(chain, item, typed);
    case 'formed':
      return judgeFormed(chain, item, typed);
    case 'left':
      return judgeLeft(chain, item, typed);
    case 'endMasses':
      return judgeEndMasses(chain, item, typed);
    default:
      throw new Error(`${item.type} is not a typed item`);
  }
}

// ---------------------------------------------------------- worked answers

/** "0,0149 mól × 2/3 = 0,00993 mól": a mole count carried over by the ratio of coefficients. */
const carried = (chain: Chain, species: Species): string =>
  `${chain.start[chain.limiting].text} mól × ${COEFFICIENTS[species]}/${COEFFICIENTS[chain.limiting]} = ${chain.change[species].text} mól`;

/** What the feedback prints once an item is right, or after the second wrong try. */
export function answerText(chain: Chain, item: BenchItem): string {
  const { limiting, excess, mass, start, change, end, endMass } = chain;
  const lim = formulaOf(limiting);
  const exc = formulaOf(excess);
  switch (item.type) {
    case 'equation': {
      const atoms = atomCounts(COEFFICIENTS).map((count) => `${count.left} ${count.element}`);
      return `${equationText()}. Þá eru ${listed(atoms)} beggja megin við örina.`;
    }
    case 'molarMass':
      return item
        .fields!.map(
          ({ species }) =>
            `M(${weighedFormulaOf(species)}) = ${molarSum(species)} = ${molarMass(species).text} g/mól.`
        )
        .join(' ');
    case 'startMoles':
      return `${REACTANTS.map(
        (reactant) =>
          `n(${weighedFormulaOf(reactant)}) = ${mass[reactant].text} g ÷ ${molarMass(reactant).text} g/mól = ${start[reactant].text} mól.`
      ).join(
        ' '
      )} Í hverju móli af ${WEIGHED_SALT.formula} er eitt mól af ${formulaOf('salt')}, svo mólfjöldinn er sá sami.`;
    case 'used':
      return `${lim} er takmarkandi og klárast: ${change[limiting].text} mól eyðast. Af ${exc} eyðast ${carried(chain, excess)}.`;
    case 'formed':
      return `${PRODUCTS.map((product) => `${formulaOf(product)}: ${carried(chain, product)}.`).join(' ')} Hlutföllin eru stuðlarnir í stilltu jöfnunni.`;
    case 'left':
      return `${exc} í lokin: ${start[excess].text} mól − ${change[excess].text} mól = ${end[excess].text} mól. ${lim} klárast, svo af því eru 0 mól eftir.`;
    case 'endMasses': {
      const lines = item.fields!.map(
        ({ species }) =>
          `${weighedFormulaOf(species)}: ${end[species].text} mól × ${molarMass(species).text} g/mól = ${endMass[species].text} g.`
      );
      const totals = massTotals(chain);
      return `${lines.join(' ')} Fræðilegar heimtur álklóríðs eru því ${endMass.alcl3.text} g. Samtals eru þetta ${totals.end.text} g af þeim ${totals.start.text} g sem voru vigtuð. Það sem vantar er kristalvatnið úr saltinu sem hvarfaðist.`;
    }
    default:
      return item.options?.find((option) => option.correct)?.explanation ?? '';
  }
}
