import {
  molarMass,
  type PaperSlot,
  type PaperTask,
  toDecimals,
  toFigures,
} from '@shared/components/PaperTasks';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`), the calculations with two
 * or three versions, which come in turn as the student practises again. The numbers are this
 * game's own, and each step is worked out from the numbers printed before it. Never take a task
 * or a number from a class test, which is confidential.
 */

const m1 = (value: number) => toDecimals(value, 1).text;

// ---------------------------------------------------------- 1. the mole table

interface Substance {
  formula: string;
  coefficient: number;
}
interface Reactant extends Substance {
  /** What there is at the start, in moles or in grams. */
  start: number;
}

/** The student compares the first reactant's need with what there is of the second. */
const tableTask = (given: {
  id: string;
  /** The two reactants, `Ál og brennisteinn`. */
  names: string;
  equation: string;
  first: Reactant;
  second: Reactant;
  product: Substance;
}): { task: PaperTask; head: readonly string[]; rows: readonly (readonly string[])[] } => {
  const { first, second, product } = given;
  const extent = Math.min(first.start / first.coefficient, second.start / second.coefficient);
  const used = (substance: Substance) => m1(substance.coefficient * extent);
  const isFirst = first.start / first.coefficient < second.start / second.coefficient;
  const [limiting, other] = isFirst ? [first, second] : [second, first];
  const by = (to: Substance, from: Substance) => `${to.coefficient}/${from.coefficient}`;
  const need = m1((first.start * second.coefficient) / first.coefficient);
  const mass = molarMass(product.formula);
  return {
    head: ['Mól', first.formula, second.formula, product.formula],
    rows: [
      ['Byrjun', m1(first.start), m1(second.start), '0'],
      ['Breyting', `−${used(first)}`, `−${used(second)}`, `+${used(product)}`],
      [
        'Lok',
        m1(first.start - first.coefficient * extent),
        m1(second.start - second.coefficient * extent),
        used(product),
      ],
    ],
    task: {
      id: given.id,
      heading: 'Byrjun, breyting, lok',
      task: [
        `${given.names} hvarfast: {${given.equation}}.`,
        `Í byrjun eru ${m1(first.start)} mól af ${first.formula} og ${m1(second.start)} mól af ${second.formula}.`,
      ],
      parts: [
        'Hvort efnið er takmarkandi? Sýndu hvernig þú fannst það.',
        'Gerðu töflu með byrjun, breytingu og lokum í mólum.',
        `Hve mörg grömm af ${product.formula} myndast?`,
      ],
      solution: [
        `a) Til að eyða ${m1(first.start)} mól af ${first.formula} þarf {${m1(first.start)} × ${by(second, first)} = ${need} mól ${second.formula}}. ` +
          (isFirst
            ? `Til eru ${m1(second.start)} mól, svo nóg er af ${second.formula} og ${first.formula} er takmarkandi.`
            : `Aðeins ${m1(second.start)} mól eru til, svo ${second.formula} er takmarkandi.`),
        `b) ${limiting.formula} klárast. Þá eyðast {${m1(limiting.start)} × ${by(other, limiting)} = ${used(other)} mól ${other.formula}} og {${m1(limiting.start)} × ${by(product, limiting)} = ${used(product)} mól ${product.formula}} myndast. Taflan er efst í lausninni.`,
        `c) {${used(product)} mól × ${mass.text} g/mól} {= ${toFigures(product.coefficient * extent * mass.value, 2).text} g ${product.formula}}`,
      ],
      checks: [
        {
          id: 'tharf',
          text: 'Ég reiknaði hve mikið þarf af öðru efninu og bar það saman við það sem er til.',
        },
        {
          id: 'breyting',
          text: `Breytingin fylgir stuðlunum: ${first.coefficient} á móti ${second.coefficient} á móti ${product.coefficient}.`,
        },
        { id: 'formerki', text: 'Mínus er við hvarfefnin og plús við myndefnið.' },
        {
          id: 'lok',
          text: `Í lokin er 0 mól af ${limiting.formula} og afgangur af ${other.formula}.`,
        },
        {
          id: 'gromm',
          text: 'Ég reiknaði grömmin út frá mólunum í lokin og setti einingu við.',
        },
      ],
    },
  };
};

const TABLE_TASKS = [
  tableTask({
    id: 'tafla',
    names: 'Ál og brennisteinn',
    equation: '2Al + 3S → Al₂S₃',
    first: { formula: 'Al', coefficient: 2, start: 3 },
    second: { formula: 'S', coefficient: 3, start: 3.6 },
    product: { formula: 'Al₂S₃', coefficient: 1 },
  }),
  tableTask({
    id: 'tafla-2',
    names: 'Liþíum og nitur',
    equation: '6Li + N₂ → 2Li₃N',
    first: { formula: 'Li', coefficient: 6, start: 4.2 },
    second: { formula: 'N₂', coefficient: 1, start: 1 },
    product: { formula: 'Li₃N', coefficient: 2 },
  }),
  tableTask({
    id: 'tafla-3',
    names: 'Ál og kolefni',
    equation: '4Al + 3C → Al₄C₃',
    first: { formula: 'Al', coefficient: 4, start: 4.8 },
    second: { formula: 'C', coefficient: 3, start: 3 },
    product: { formula: 'Al₄C₃', coefficient: 1 },
  }),
];
const TAFLA = TABLE_TASKS.map(({ task }) => task);
/** The filled-in tables, by their task. */
export const TABLES = TABLE_TASKS.map(({ task, head, rows }) => ({ id: task.id, head, rows }));

// -------------------------------------------------- 2. grams and percent yield

const yieldTask = (given: {
  id: string;
  intro: string;
  /** Where the reactants are, after `Í`. */
  vessel: string;
  first: Reactant;
  second: Reactant;
  product: Substance;
  actual: number;
  coefficientCheck: string;
}): PaperTask => {
  const { first, second, product } = given;
  const [a, b] = [first, second].map((reactant) => {
    const mass = molarMass(reactant.formula);
    const grams = toDecimals(reactant.start, 1);
    return { ...reactant, mass, grams, moles: toFigures(grams.value / mass.value) };
  });
  /** `× 3`, or `× 3/2` where the first coefficient is not 1. */
  const by = (to: Substance, from: Substance) =>
    from.coefficient === 1 ? `${to.coefficient}` : `${to.coefficient}/${from.coefficient}`;
  const needed = toFigures((a.moles.value * b.coefficient) / a.coefficient);
  const enough = b.moles.value > needed.value;
  const limiting = enough ? a : b;
  const made = toFigures((limiting.moles.value * product.coefficient) / limiting.coefficient);
  const mass = molarMass(product.formula);
  const theoretical = toFigures(made.value * mass.value);
  const actual = toDecimals(given.actual, 1);
  const factor = by(product, limiting);
  return {
    id: given.id,
    heading: 'Frá grömmum að prósentuheimtum',
    task: [
      given.intro,
      `Í ${given.vessel} eru ${a.grams.text} g af ${a.formula} og ${b.grams.text} g af ${b.formula}. Eftir hvarfið mælast ${actual.text} g af ${product.formula}.`,
    ],
    parts: [
      'Finndu takmarkandi hvarfefni.',
      `Reiknaðu fræðilegar heimtur af ${product.formula} í grömmum.`,
      'Reiknaðu prósentuheimtur.',
    ],
    solution: [
      `a) {${a.grams.text} g / ${a.mass.text} g/mól = ${a.moles.text} mól ${a.formula}}`,
      `{${b.grams.text} g / ${b.mass.text} g/mól = ${b.moles.text} mól ${b.formula}}`,
      `Allt ${a.formula} þarf {${a.moles.text} × ${by(b, a)} = ${needed.text} mól ${b.formula}}. ` +
        (enough
          ? `Til eru ${b.moles.text} mól, svo nóg er af ${b.formula}. ${a.formula} er takmarkandi.`
          : `Aðeins ${b.moles.text} mól eru til, svo ${b.formula} er takmarkandi.`),
      `b) ` +
        (factor === '1'
          ? `Hlutfallið er 1 á móti 1, svo ${made.text} mól af ${product.formula} myndast.`
          : `{${limiting.moles.text} mól ${limiting.formula} × ${factor} = ${made.text} mól ${product.formula}}`),
      `{${made.text} mól × ${mass.text} g/mól = ${theoretical.text} g ${product.formula}}`,
      `c) {${actual.text} g / ${theoretical.text} g × 100%} {= ${toFigures((actual.value / theoretical.value) * 100).text}%}`,
    ],
    checks: [
      { id: 'mol', text: 'Ég breytti báðum hvarfefnum í mól áður en ég bar þau saman.' },
      { id: 'studlar', text: given.coefficientCheck },
      {
        id: 'takmarkandi',
        text: `Ég reiknaði ${product.formula} út frá takmarkandi hvarfefninu.`,
      },
      { id: 'heimtur', text: 'Ég deildi raunheimtum með fræðilegum heimtum, ekki öfugt.' },
      { id: 'undir', text: 'Ég gáði hvort prósentuheimturnar væru undir 100%.' },
    ],
  };
};

const HEIMTUR: readonly PaperTask[] = [
  yieldTask({
    id: 'heimtur',
    intro: 'Kolefnisdísúlfíð brennur: {CS₂ + 3O₂ → CO₂ + 2SO₂}.',
    vessel: 'hylki',
    first: { formula: 'CS₂', coefficient: 1, start: 20 },
    second: { formula: 'O₂', coefficient: 3, start: 30 },
    product: { formula: 'SO₂', coefficient: 2 },
    actual: 29.5,
    coefficientCheck: 'Stuðullinn 3 er í samanburðinum í a-lið.',
  }),
  yieldTask({
    id: 'heimtur-2',
    intro: 'Sinksúlfíð er hitað í súrefni: {2ZnS + 3O₂ → 2ZnO + 2SO₂}.',
    vessel: 'ofni',
    first: { formula: 'ZnS', coefficient: 2, start: 40 },
    second: { formula: 'O₂', coefficient: 3, start: 15 },
    product: { formula: 'ZnO', coefficient: 2 },
    actual: 22.9,
    coefficientCheck: 'Stuðlarnir 2 og 3 eru í samanburðinum í a-lið.',
  }),
  yieldTask({
    id: 'heimtur-3',
    intro: 'Títan er unnið með magnesíum: {TiCl₄ + 2Mg → Ti + 2MgCl₂}.',
    vessel: 'ofni',
    first: { formula: 'TiCl₄', coefficient: 1, start: 50 },
    second: { formula: 'Mg', coefficient: 2, start: 15 },
    product: { formula: 'Ti', coefficient: 1 },
    actual: 11.2,
    coefficientCheck: 'Stuðullinn 2 er í samanburðinum í a-lið.',
  }),
];

// --------------------------------------------------------- 3. a reason in words

const feMoles = toFigures(10 / molarMass('Fe').value);
const brMoles = toFigures(30 / molarMass('Br₂').value);
export const BROMINE = { feMoles, brMoles, needed: toFigures(feMoles.value * 1.5) };

const SKYRING: PaperTask = {
  id: 'skyring',
  heading: 'Útskýrðu með orðum',
  task: [
    'Járn og bróm hvarfast: {2Fe + 3Br₂ → 2FeBr₃}. Nemandi hefur 10,0 g af Fe og 30,0 g af Br₂. Hann segir: „Það eru færri grömm af járni, svo járn er takmarkandi.“',
  ],
  parts: [
    'Útskýrðu hvers vegna rökin standast ekki.',
    'Hvort efnið er takmarkandi? Sýndu það með útreikningi.',
  ],
  solution: [
    'a) Efnin hvarfast í ákveðnu hlutfalli eftir fjölda einda, ekki eftir grömmum. Br₂-sameind er næstum þrefalt þyngri en járnatóm, svo sameindirnar eru færri en grömmin gefa til kynna. Auk þess þarf 3 Br₂ á móti hverjum 2 Fe.',
    `b) {10,0 g / ${molarMass('Fe').text} g/mól = ${feMoles.text} mól Fe} og {30,0 g / ${molarMass('Br₂').text} g/mól = ${brMoles.text} mól Br₂}.`,
    `Allt járnið þarf {${feMoles.text} × 3/2 = ${BROMINE.needed.text} mól Br₂}, en aðeins ${brMoles.text} mól eru til. Bróm er takmarkandi, þótt þrefalt meira sé af því í grömmum.`,
  ],
  checks: [
    { id: 'eindir', text: 'Ég skrifaði að hlutfallið er á milli einda eða móla, ekki gramma.' },
    { id: 'thungt', text: 'Ég nefndi að Br₂-sameind er þyngri en járnatóm.' },
    { id: 'studlar', text: 'Ég notaði stuðlana 2 og 3 í útreikningnum.' },
    { id: 'svar', text: 'Svarið er bróm.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [TAFLA, HEIMTUR, SKYRING];
