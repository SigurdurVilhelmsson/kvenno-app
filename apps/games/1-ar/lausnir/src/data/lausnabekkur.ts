/**
 * Lausnatilraunin: the class lab "Blöndun lausna og fellingarhvarf" as a bench.
 *
 * The bench follows the worksheet with its salts, tools and words. A group
 * with worksheet A makes up 100 mL of 0,1 M CuCl₂ from the solid (lausn 1) and
 * dilutes part of it to 250 mL of 0,01 M (lausn 2); worksheet B does the same
 * with Fe(NO₃)₃, to 0,008 M. The worksheet's last part, the teacher's
 * precipitation of KI with Pb(NO₃)₂, belongs to the game Útfellingarhvörf and
 * the result screen says so.
 *
 * Every number printed here comes from `utils/lausnabekkur.ts`.
 */
import { formatDecimal, parseStudentNumber } from '@shared/utils';

import {
  anionMolarity,
  anionsPerUnit,
  atomDecimals,
  atomsOf,
  dryGrams,
  dryMolarMass,
  gramsNeeded,
  MASS_DECIMALS,
  misreadings,
  molarMass,
  partsOf,
  waterMass,
  waterOf,
  waterOnce,
  rounded,
  SHEETS,
  stockMoles,
  volumeTaken,
  type SheetId,
} from '../utils/lausnabekkur';

export const LAUSNABEKKUR_TITLE = 'Lausnatilraunin';

// ------------------------------------------------------------------ printing

/** A number as the bench prints it: the value it rounds to, and its text. */
export interface Printed {
  value: number;
  decimals: number;
  text: string;
}

function fixed(value: number, decimals: number): Printed {
  const shown = rounded(value, decimals);
  return { value: shown, decimals, text: formatDecimal(shown, decimals) };
}

/** A value the worksheet gives, printed with the decimals it is written with. */
function asWritten(value: number): Printed {
  for (let decimals = 0; decimals <= 6; decimals++) {
    if (Math.abs(rounded(value, decimals) - value) < 1e-9) return fixed(value, decimals);
  }
  throw new Error(`${value} has more than six decimals`);
}

// ------------------------------------------------------------- the worksheets

export interface Ion {
  symbol: string;
  /** "klóríðjón": nominative and accusative singular are alike. */
  one: string;
  /** "klóríðjónir": nominative and accusative plural are alike. */
  many: string;
  /** "klóríðjóna": genitive plural. */
  manyGenitive: string;
}

export interface Salt {
  id: SheetId;
  /** The worksheet's letter. */
  letter: string;
  /** The salt as the worksheet writes it and as it is in the solution. */
  formula: string;
  /** The salt as the jar holds it, with its crystal water: what is weighed. */
  weighed: string;
  name: string;
  /** The solution in its flask. */
  solution: string;
  ion: Ion;
  /** The colour of the salt in its jar, crystal water and all. */
  crystals: string;
  /** The colour of lausn 1 and of the thinner lausn 2. */
  liquid: { stock: string; diluted: string };
  /** "blárri": the colour of the solution in the dative, for a flask's label. */
  colour: string;
}

export const SALTS: Salt[] = [
  {
    id: 'a',
    letter: 'A',
    formula: SHEETS.a.formula,
    weighed: SHEETS.a.weighed,
    name: 'kopar(II)klóríð',
    solution: `${SHEETS.a.formula}(aq)`,
    ion: { symbol: 'Cl⁻', one: 'klóríðjón', many: 'klóríðjónir', manyGenitive: 'klóríðjóna' },
    crystals: '#5fb6b8',
    liquid: { stock: '#38bdf8', diluted: '#bae6fd' },
    colour: 'blárri',
  },
  {
    id: 'b',
    letter: 'B',
    formula: SHEETS.b.formula,
    weighed: SHEETS.b.weighed,
    name: 'járn(III)nítrat',
    solution: `${SHEETS.b.formula}(aq)`,
    ion: { symbol: 'NO₃⁻', one: 'nítratjón', many: 'nítratjónir', manyGenitive: 'nítratjóna' },
    crystals: '#cfc3e2',
    liquid: { stock: '#fbbf24', diluted: '#fde68a' },
    colour: 'gulbrúnni',
  },
];

export const saltById = (id: SheetId): Salt => SALTS.find((salt) => salt.id === id)!;

/** g/mól of the salt as it is weighed, to the two decimals the heavier atomic masses are given to. */
export const molarMassShown = (id: SheetId): Printed => fixed(molarMass(id), MASS_DECIMALS);
/** Grams, to the 0,01 g the balance shows. */
export const gramsShown = (id: SheetId): Printed => fixed(gramsNeeded(id), 2);
/** "0,010": the mól in lausn 1, to the figures of the grams. */
export const molesShown = (id: SheetId): Printed => fixed(stockMoles(id), 3);
/** "25": the mL of lausn 1 that lausn 2 is made from. */
export const volumeShown = (id: SheetId): Printed => asWritten(volumeTaken(id));
/** "0,02": the molarity of the anion in lausn 2. */
export const anionShown = (id: SheetId): Printed => asWritten(anionMolarity(id));

/** The worksheet's own figures, as it writes them. */
export const stockMText = (id: SheetId): string => asWritten(SHEETS[id].stockM).text;
export const dilutedMText = (id: SheetId): string => asWritten(SHEETS[id].dilutedM).text;
/** "0,100": the volume of lausn 1 in litres. */
export const stockLitres = (id: SheetId): string => formatDecimal(SHEETS[id].stockMl / 1000, 3);

/** "16,00", and "1,008" for hydrogen: an atomic mass as the table prints it. */
export const atomicMassShown = (mass: number): string => formatDecimal(mass, atomDecimals(mass));

/**
 * "63,55 + 2 × 35,45 + 2 × (2 × 1,008 + 16,00)": the sum a molar mass is, the
 * salt first and then its crystal water as many times as the formula says.
 */
export const molarSum = (id: SheetId): string =>
  partsOf(id)
    .map((part) => {
      const sum = part.atoms
        .map(({ count, mass }) => {
          const text = atomicMassShown(mass);
          return count === 1 ? text : `${count} × ${text}`;
        })
        .join(' + ');
      return part.times === 1 ? sum : `${part.times} × (${sum})`;
    })
    .join(' + ');

/** The atomic masses a molar mass is summed from, each element once, as the bench prints them. */
export const atomicMassRows = (id: SheetId): { symbol: string; text: string }[] => {
  const rows: { symbol: string; text: string }[] = [];
  for (const { symbol, mass } of partsOf(id).flatMap((part) => part.atoms)) {
    if (!rows.some((row) => row.symbol === symbol)) {
      rows.push({ symbol, text: atomicMassShown(mass) });
    }
  }
  return rows;
};

/** The worksheet's dilution equation, with its letters. */
export const DILUTION = 'M₁ × V₁ = M₂ × V₂';
export const DILUTION_KEY = 'M = mólstyrkur og V = rúmmál';

/** The opening page: the group picks the worksheet it was given. */
export const OPENING = {
  pick: 'Veldu vinnuseðilinn sem hópurinn þinn fékk.',
  note: 'Fyrst býr hópurinn til lausn 1 úr föstu salti. Svo er hluti af henni þynntur í lausn 2.',
  sheet: 'Af vinnuseðlinum',
  tools:
    'Tæki: vog, mæliflöskur, pípettur, belgir, dropateljari, spatúla, bikarglas, hanskar og öryggisgleraugu.',
};

/** What a worksheet's button says: "Vinnuseðill A" over "CuCl₂, kopar(II)klóríð". */
export const sheetLabel = (salt: Salt): { title: string; detail: string } => ({
  title: `Vinnuseðill ${salt.letter}`,
  detail: `${salt.formula}, ${salt.name}`,
});

// ------------------------------------------------------------------ the lab

/** The two times the group works at the bench before a question opens. */
export type LabId = 'lausn1' | 'lausn2';

export interface Lab {
  /** The acts, as the buttons name them. */
  actions: string[];
  /** What the bench asks for while the acts are being done. */
  task: (id: SheetId) => string;
  /**
   * What the bench says after each act; the first line stands before any. Null
   * where the question that opens says it.
   */
  status: (id: SheetId) => (string | null)[];
}

const FILLED =
  'Fyllt var að strikinu með afjónuðu vatni, síðustu droparnir með dropateljara og flöskunni hvolft nokkrum sinnum.';

export const LABS: Record<LabId, Lab> = {
  lausn1: {
    actions: ['Vigta saltið', 'Leysa saltið upp', 'Bæta vatni við'],
    task: (id) =>
      `Lausn 1: útbúðu ${SHEETS[id].stockMl} mL af ${stockMText(id)} M ${saltById(id).solution} í mæliflöskunni.`,
    status: (id) => [
      `Tóm ${SHEETS[id].stockMl} mL mæliflaska stendur á borðinu.`,
      `Vogin sýnir ${gramsShown(id).text} g af ${saltById(id).weighed}.`,
      'Saltið leystist upp þegar flaskan var hrist, um hálffull af afjónuðu vatni.',
      null,
    ],
  },
  lausn2: {
    actions: ['Taka lausn 1 með pípettunni', 'Tæma pípettuna í flöskuna', 'Fylla að strikinu'],
    task: (id) =>
      `Lausn 2: þynntu ${volumeShown(id).text} mL af lausn 1 í ${SHEETS[id].dilutedMl} mL mæliflöskunni.`,
    status: (id) => [
      `Lausn 1 er tilbúin og ${SHEETS[id].dilutedMl} mL mæliflaskan er tóm.`,
      `Í pípettunni eru ${volumeShown(id).text} mL af lausn 1.`,
      `${volumeShown(id).text} mL af lausn 1 eru komnir í ${SHEETS[id].dilutedMl} mL mæliflöskuna.`,
      FILLED,
    ],
  },
};

/** Said under the flask once the group has answered where the surface must stand. */
export const STOCK_FILLED = FILLED;

// ---------------------------------------------------------------- the items

export interface Field {
  key: string;
  /** The quantity alone; the unit stands beside the field. */
  label: string;
  unit: string;
}

/** Where the surface stands in the neck, for the drawn options of `strikid`. */
export type Surface = 'undir' | 'a' | 'yfir';

export interface Option {
  id: string;
  text: string;
  correct: boolean;
  /** Said after this option as a first wrong try: what to look at, never the answer. */
  look?: string;
  /** A drawing beside the text: the neck of the flask with the surface here. */
  surface?: Surface;
}

export type ItemId =
  'molmassi' | 'massi' | 'strikid' | 'vatnid' | 'rummal' | 'taeki' | 'jonir' | 'yfir';

export interface BenchItem {
  id: ItemId;
  part: 1 | 2;
  prompt: string;
  /** A typed item's fields. */
  fields?: Field[];
  /** A choice item's options, in the order shown. */
  options?: Option[];
  /** Said after any wrong option that has no `look` of its own. */
  look?: string;
  /** Said with a right answer, and with the answer after a second wrong try. */
  answer: string;
  /** The group works at the bench before this item's question opens. */
  lab?: LabId;
}

const WHICH_PART = 'Hvaða hluti skálarinnar á að sitja á strikinu?';

export function itemsFor(id: SheetId): BenchItem[] {
  const sheet = SHEETS[id];
  const salt = saltById(id);
  const { ion } = salt;
  const M = molarMassShown(id);
  const grams = gramsShown(id);
  const moles = molesShown(id);
  const taken = volumeShown(id);
  const anion = anionShown(id);
  const perUnit = anionsPerUnit(id);
  const stockM = stockMText(id);
  const dilutedM = dilutedMText(id);
  return [
    {
      id: 'molmassi',
      part: 1,
      prompt: `Lausn 1 á að vera ${sheet.stockMl} mL af ${stockM} M ${salt.solution}. Saltið í krukkunni er með kristalvatni: ${salt.weighed}. Hver er mólmassi þess?`,
      fields: [{ key: 'M', label: `Mólmassi ${salt.weighed}`, unit: 'g/mól' }],
      answer: `M(${salt.weighed}) = ${molarSum(id)} = ${M.text} g/mól. Kristalvatnið er vigtað með saltinu og telst því með.`,
    },
    {
      id: 'massi',
      part: 1,
      prompt: `Hvað þarf að vigta mörg grömm af ${salt.weighed} í ${sheet.stockMl} mL flöskuna?`,
      fields: [{ key: 'm', label: `Massi ${salt.weighed}`, unit: 'g' }],
      answer: `n = ${stockM} mól/L × ${stockLitres(id)} L = ${moles.text} mól og m = ${moles.text} mól × ${M.text} g/mól = ${grams.text} g. Í hverju móli af ${salt.weighed} er eitt mól af ${salt.formula}, svo lausnin verður ${stockM} M ${salt.solution}.`,
    },
    {
      id: 'strikid',
      part: 1,
      lab: 'lausn1',
      prompt:
        'Vatnið er komið upp í hálsinn og yfirborðið þar er skálarlaga. Hvar á skálin að standa þegar hætt er?',
      options: [
        {
          id: 'undir',
          text: 'Brúnir skálarinnar eru við strikið og botninn undir því.',
          correct: false,
          surface: 'undir',
          look: `Þá vantar upp á ${sheet.stockMl} mL í flöskunni. ${WHICH_PART}`,
        },
        {
          id: 'a',
          text: 'Botn skálarinnar situr á strikinu.',
          correct: true,
          surface: 'a',
        },
        {
          id: 'yfir',
          text: 'Öll skálin er ofan við strikið.',
          correct: false,
          surface: 'yfir',
          look: `Þá er meira en ${sheet.stockMl} mL í flöskunni. ${WHICH_PART}`,
        },
      ],
      answer: `Skálin heitir bjúgflötur. Lesið er af botni hennar með augað í hæð við strikið. Þegar botninn situr á strikinu eru ${sheet.stockMl} mL í flöskunni. Síðustu droparnir eru settir með dropateljara svo ekki sé farið yfir strikið.`,
    },
    {
      id: 'vatnid',
      part: 1,
      prompt: `Hvers vegna er fyllt að strikinu í stað þess að hella ${sheet.stockMl} mL af vatni á saltið?`,
      options: [
        { id: 'a', text: 'Saltið leysist ekki upp í svo miklu vatni.', correct: false },
        {
          id: 'b',
          text: 'Mólstyrkur miðast við rúmmál lausnarinnar, ekki vatnsins.',
          correct: true,
        },
        {
          id: 'c',
          text: 'Þá gufar hluti vatnsins upp áður en saltið leysist upp.',
          correct: false,
        },
        { id: 'd', text: `Þá þarf minna salt til að ná ${stockM} M.`, correct: false },
      ],
      look: 'Skoðaðu skilgreininguna á mólstyrk: mól af leystu efni í hverjum lítra af hverju?',
      answer: `Mólstyrkur er mól af leystu efni í hverjum lítra af lausn, ekki af vatni. Saltið tekur sjálft rúm, svo ${sheet.stockMl} mL af vatni gæfu ekki nákvæmlega ${sheet.stockMl} mL af lausn. Þegar fyllt er að strikinu er lausnin sjálf ${sheet.stockMl} mL.`,
    },
    {
      id: 'rummal',
      part: 2,
      prompt: `Lausn 2 á að vera ${sheet.dilutedMl} mL af ${dilutedM} M lausn. Hvað þarf að taka marga mL úr lausn 1 til að búa hana til?`,
      fields: [{ key: 'V1', label: 'Rúmmál úr lausn 1', unit: 'mL' }],
      answer: `${DILUTION}, svo V₁ = M₂ × V₂ / M₁ = ${dilutedM} M × ${sheet.dilutedMl} mL / ${stockM} M = ${taken.text} mL.`,
    },
    {
      id: 'taeki',
      part: 2,
      prompt: `Hvaða tæki af vinnuseðlinum mælir ${taken.text} mL af lausn 1 nákvæmast?`,
      options: [
        {
          id: 'a',
          text: 'Bikarglas',
          correct: false,
          look: 'Kvarðinn á bikarglasi er grófur og sýnir rúmmál aðeins um það bil. Hvaða tæki er gert til að mæla eitt rúmmál nákvæmlega?',
        },
        {
          id: 'b',
          text: 'Dropateljari',
          correct: false,
          look: 'Dropateljari hefur engan kvarða. Til hvers er hann notaður á vinnuseðlinum?',
        },
        { id: 'c', text: 'Pípetta með belg', correct: true },
        {
          id: 'd',
          text: `${sheet.stockMl} mL mæliflaska`,
          correct: false,
          look: 'Mæliflaska hefur eitt strik og mælir aðeins allt rúmmál sitt. Hvaða tæki skilar minna rúmmáli nákvæmlega?',
        },
      ],
      answer: `Pípetta skilar nákvæmlega því rúmmáli sem hún er gerð fyrir. Lausnin er sogin upp að striki pípettunnar með belg, aldrei með munninum, og látin renna í ${sheet.dilutedMl} mL mæliflöskuna.`,
    },
    {
      id: 'jonir',
      part: 2,
      lab: 'lausn2',
      prompt: `Hver er mólstyrkur ${ion.manyGenitive} (${ion.symbol}) í lausn 2?`,
      fields: [{ key: 'c', label: `Mólstyrkur ${ion.symbol} í lausn 2`, unit: 'M' }],
      answer: `Mólstyrkur saltsins í lausn 2 er ${dilutedM} M og hver formúlueining af ${salt.formula} gefur ${perUnit} ${ion.symbol}. Mólstyrkur ${ion.manyGenitive} er því ${perUnit} × ${dilutedM} M = ${anion.text} M.`,
    },
    {
      id: 'yfir',
      part: 2,
      prompt: `Hópur fyllir óvart upp fyrir strikið á ${sheet.dilutedMl} mL flöskunni. Hvað á hann að gera?`,
      options: [
        {
          id: 'a',
          text: 'Taka það sem er umfram úr flöskunni með dropateljara.',
          correct: false,
          look: 'Það sem tekið er úr flöskunni er ekki hreint vatn. Hvað fer með því?',
        },
        {
          id: 'b',
          text: 'Ekkert. Svo lítið umfram breytir engu.',
          correct: false,
          look: `Hvað verður um mólstyrkinn þegar rúmmálið er orðið meira en ${sheet.dilutedMl} mL?`,
        },
        { id: 'c', text: 'Búa lausn 2 til aftur.', correct: true },
        {
          id: 'd',
          text: 'Bæta salti út í til að vega upp á móti.',
          correct: false,
          look: 'Til þess þyrfti að vita nákvæmlega hve mikið vatn er umfram. Er hægt að lesa það af flöskunni?',
        },
      ],
      answer: `Lausnin er orðin þynnri en ${dilutedM} M og enginn veit hve miklu munar. Sé vökvi tekinn úr fer uppleyst salt með honum. Því er lausn 2 búin til aftur: ${taken.text} mL af lausn 1 í hreina flösku og fyllt varlega að strikinu.`,
    },
  ];
}

/** The items of either worksheet stand in the same places. */
const placeOf = (id: ItemId): number => itemsFor('a').findIndex((item) => item.id === id);

// ------------------------------------------------------------ the prediction

export interface PredictionOption {
  id: string;
  label: string;
}

export interface Prediction {
  /** The prediction comes before the item at this place in `itemsFor`. */
  before: number;
  setup: (id: SheetId) => string;
  question: string;
  options: PredictionOption[];
  /** The option that names what happens. */
  outcome: string;
  explanation: string;
}

/**
 * Before the dilution is worked out: what the added water does to the amount
 * of salt. It asks about the mól, never about the volume, which the next item
 * asks for.
 */
export const PREDICTION: Prediction = {
  before: placeOf('rummal'),
  setup: (id) =>
    `Hluti af lausn 1 er settur í ${SHEETS[id].dilutedMl} mL mæliflösku. Svo er afjónuðu vatni bætt við þar til flaskan er full að strikinu.`,
  question: 'Hvað verður um mólfjölda saltsins í flöskunni á meðan vatninu er bætt við?',
  options: [
    { id: 'minnkar', label: 'Hann minnkar' },
    { id: 'eins', label: 'Hann breytist ekki' },
    { id: 'eykst', label: 'Hann eykst' },
  ],
  outcome: 'eins',
  explanation: `Vatnið bætir engu salti við og tekur ekkert burt, svo mólfjöldinn er sá sami fyrir og eftir. Rúmmálið eykst og þess vegna lækkar mólstyrkurinn. Þaðan kemur jafnan á vinnuseðlinum: ${DILUTION}.`,
};

/** Over the flasks of the prediction: as it stood, and as it stands once shown. */
export const MOMENT = {
  before: 'Fyrir',
  after: 'Eftir',
  /** What a screen reader hears of the second flask once shown. */
  same: 'Í henni er jafnmikið salt og áður, dreift um alla lausnina.',
  /** What the balls in the flasks stand for. */
  key: 'Hver kúla stendur fyrir sama mólfjölda af saltinu.',
};

/** Every step of the bench: the items and the prediction. */
export const STEPS = itemsFor('a').length + 1;

// ------------------------------------------------------------------ grading

export interface Verdict {
  right: boolean;
  /** Said after a first wrong try: what to look at, never the answer. */
  hint: string;
  /**
   * The answer cannot be marked as it stands: it is not a number, or it is
   * rounded too far to tell right from wrong. The bench asks for it again and
   * no try is used.
   */
  ask?: boolean;
}

/**
 * A molar mass is right within 0,25 %: that takes the sum of atomic masses to
 * three decimals (403,99 for 404,02) or to one, and not a formula read wrong
 * or one water molecule too few.
 */
export const MOLAR_TOLERANCE = 0.0025;
/**
 * The mass is right within 0,5 %. Working from a molar mass rounded to a whole
 * number or to one decimal moves it by at most 0,4 %; the nearest wrong
 * methods, a comma out of place and the mass of a whole mól, are ten times off
 * or more. `lausnabekkur.test.ts` holds both sides.
 */
export const GRAM_TOLERANCE = 0.005;
/**
 * The volume and the ion's molarity come out even, so 0,5 % only forgives a
 * calculator's last digit. Every wrong method named below is 20 % off or more.
 */
export const EVEN_TOLERANCE = 0.005;

const RIGHT: Verdict = { right: true, hint: '' };
const wrong = (hint: string): Verdict => ({ right: false, hint });
const ask = (hint: string): Verdict => ({ right: false, hint, ask: true });

export const UNREADABLE = 'Ég gat ekki lesið töluna. Skrifaðu hana með kommu, til dæmis 2,45.';
const COARSE_MOLAR =
  'Talan er of gróft námunduð til að hægt sé að meta hana. Skráðu mólmassann með tveimur aukastöfum, eins og atómmassarnir eru gefnir.';
const COARSE_GRAMS =
  'Talan er of gróft námunduð til að hægt sé að meta hana. Vogin sýnir 0,01 g, svo skráðu massann með tveimur aukastöfum.';
const COARSE_ION =
  'Talan er of gróft námunduð til að hægt sé að meta hana. Skráðu mólstyrkinn með þremur aukastöfum.';
const COMMA = 'Tölustafirnir eru réttir en komman er ekki á réttum stað.';

const near = (value: number, target: number, tolerance: number): boolean =>
  Number.isFinite(value) && Math.abs(value - target) <= Math.abs(target) * tolerance;
/** A value the bench prints: right to half its last digit. */
const same = (value: number, printed: Printed): boolean =>
  Number.isFinite(value) && Math.abs(value - printed.value) <= 0.5 * 10 ** -printed.decimals + 1e-9;
/** The right digits with the comma a place or two off. */
const shifted = (value: number, target: number, tolerance: number): boolean =>
  [-2, -1, 1, 2].some((power) => near(value * 10 ** power, target, tolerance));

/** How many decimals a plainly written number carries, or null where it is written another way. */
function typedDecimals(typed: string): number | null {
  const match = typed.trim().match(/^[-+−]?\d+(?:[.,](\d+))?$/);
  return match ? (match[1] ?? '').length : null;
}

/** The right value, rounded further than the tolerance allows. */
function coarse(typed: string, value: number, raw: number, printed: Printed): boolean {
  const decimals = typedDecimals(typed);
  if (decimals === null || decimals >= printed.decimals) return false;
  return value !== 0 && rounded(raw, decimals) === value;
}

/** The typed answers of an item, by field key. */
export type Typed = Record<string, string>;

/**
 * Where the formula was read wrong: the crystal water left out or counted
 * once, a small number left out or misplaced, or a bracket not multiplied
 * through. The last three are slips in the salt's own part, with all the water
 * counted.
 */
function molarSlip(id: SheetId, value: number): string | null {
  const { formula, weighed } = saltById(id);
  const atoms = atomsOf(id);
  const water = waterOf(id);
  const dry = dryMolarMass(id);
  // Also as a whole number: 134 and 135 are CuCl₂ without its water, by two-decimal and by
  // one-decimal atomic masses, and neither is a rounding of the hydrate.
  if (near(value, dry, MOLAR_TOLERANCE) || (Number.isInteger(value) && Math.abs(value - dry) < 1)) {
    return `Þetta er mólmassi ${formula} án kristalvatnsins. Saltið er vigtað sem ${weighed}, svo vatnssameindirnar teljast með.`;
  }
  if (water.times > 1 && near(value, dry + waterOnce(id), MOLAR_TOLERANCE)) {
    return `Talan ${water.times} framan við ${water.formula} segir að vatnssameindirnar séu ${water.times}. Teldu mólmassa vatns jafnoft.`;
  }
  const withWater = (saltPart: number): boolean =>
    near(value, saltPart + waterMass(id), MOLAR_TOLERANCE);
  const { once, brackets } = misreadings(id);
  if (brackets.some(withWater)) {
    return `Talan utan við svigann í ${weighed} margfaldar allt sem stendur innan hans. Hve mörg atóm af hverju frumefni eru þá í sviganum?`;
  }
  const repeated = atoms.filter((atom) => atom.count > 1);
  if (withWater(once)) {
    return repeated.length === 1
      ? `Litla talan á eftir ${repeated[0].symbol} í ${weighed} segir hve mörg ${repeated[0].symbol}-atómin eru. Teldu atómmassa ${repeated[0].symbol} jafnoft.`
      : `Litlu tölurnar í ${weighed} segja hve mörg atóm eru af hverju frumefni. Teldu hvern atómmassa jafnoft og atómið kemur fyrir.`;
  }
  if (repeated.length === 1) {
    const misplaced = atoms.reduce(
      (sum, atom) => sum + atom.mass * (atom === repeated[0] ? 1 : repeated[0].count),
      0
    );
    if (withWater(misplaced)) {
      return `Litla talan á eftir ${repeated[0].symbol} í ${weighed} á við frumefnið sem stendur næst á undan henni, ${repeated[0].symbol}.`;
    }
  }
  return null;
}

export function judgeMolarMass(id: SheetId, typed: Typed): Verdict {
  const entry = typed.M ?? '';
  const value = parseStudentNumber(entry);
  if (!Number.isFinite(value)) return ask(UNREADABLE);
  const target = molarMassShown(id);
  if (near(value, molarMass(id), MOLAR_TOLERANCE) || same(value, target)) return RIGHT;
  if (coarse(entry, value, molarMass(id), target)) return ask(COARSE_MOLAR);
  return wrong(
    molarSlip(id, value) ??
      `Mólmassi ${saltById(id).weighed} er summa atómmassa allra atómanna í formúlunni. Teldu hvert atóm jafnoft og formúlan segir.`
  );
}

export function judgeGrams(id: SheetId, typed: Typed): Verdict {
  const entry = typed.m ?? '';
  const value = parseStudentNumber(entry);
  if (!Number.isFinite(value)) return ask(UNREADABLE);
  const raw = gramsNeeded(id);
  const target = gramsShown(id);
  if (near(value, raw, GRAM_TOLERANCE) || same(value, target)) return RIGHT;
  if (coarse(entry, value, raw, target)) return ask(COARSE_GRAMS);
  if (near(value, dryGrams(id), GRAM_TOLERANCE)) {
    const { formula, weighed } = saltById(id);
    return wrong(
      `Þetta er massi ${formula} án kristalvatnsins. Saltið er vigtað sem ${weighed}: notaðu mólmassa þess af mæliblaðinu.`
    );
  }
  if (near(value, molarMass(id), MOLAR_TOLERANCE)) {
    return wrong(
      'Þetta er massi eins móls. Í flöskunni er minna en eitt mól: finndu mólfjöldann fyrst.'
    );
  }
  if (shifted(value, raw, GRAM_TOLERANCE)) {
    return wrong(`${COMMA} Mundu að ${SHEETS[id].stockMl} mL eru ${stockLitres(id)} L.`);
  }
  return wrong(
    'Finndu fyrst mólfjöldann í lausninni, n = M × V, með rúmmálið í lítrum. Massinn er svo mólfjöldinn sinnum mólmassinn.'
  );
}

export function judgeVolume(id: SheetId, typed: Typed): Verdict {
  const entry = typed.V1 ?? '';
  const value = parseStudentNumber(entry);
  if (!Number.isFinite(value)) return ask(UNREADABLE);
  const { stockM, stockMl, dilutedM, dilutedMl } = SHEETS[id];
  const raw = volumeTaken(id);
  if (near(value, raw, EVEN_TOLERANCE)) return RIGHT;
  if (near(value, raw / 1000, EVEN_TOLERANCE)) {
    return wrong('Þetta er rúmmálið í lítrum. Hér er spurt um mL.');
  }
  if (near(value, (stockM * dilutedMl) / dilutedM, EVEN_TOLERANCE)) {
    return wrong(
      `Þetta er meira en öll lausn 2. Lausn 1 hefur hærri styrk, svo úr henni þarf aðeins hluta af ${dilutedMl} mL. Skoðaðu hvor mólstyrkurinn stendur með hvoru rúmmálinu í jöfnunni.`
    );
  }
  if (near(value, (dilutedM * stockMl) / stockM, EVEN_TOLERANCE)) {
    return wrong('V₂ er rúmmál lausnarinnar sem verið er að búa til, lausnar 2. Hvert er það?');
  }
  if (shifted(value, raw, EVEN_TOLERANCE)) return wrong(COMMA);
  return wrong(
    `Saltið sem tekið er úr lausn 1 er allt saltið í lausn 2: ${DILUTION}. Þrjár af stærðunum fjórum eru þekktar.`
  );
}

export function judgeAnion(id: SheetId, typed: Typed): Verdict {
  const entry = typed.c ?? '';
  const value = parseStudentNumber(entry);
  if (!Number.isFinite(value)) return ask(UNREADABLE);
  const { stockM, dilutedM } = SHEETS[id];
  const { formula, ion } = saltById(id);
  const perUnit = anionsPerUnit(id);
  const raw = anionMolarity(id);
  if (near(value, raw, EVEN_TOLERANCE)) return RIGHT;
  if (coarse(entry, value, raw, anionShown(id))) return ask(COARSE_ION);
  if (near(value, dilutedM, EVEN_TOLERANCE)) {
    return wrong(
      `Þetta er mólstyrkur saltsins í lausn 2. Hve margar ${ion.many} gefur hver formúlueining af ${formula}?`
    );
  }
  if (near(value, dilutedM / perUnit, EVEN_TOLERANCE)) {
    return wrong(
      `Hver formúlueining gefur fleiri en eina ${ion.one}. Styrkur jónanna er því hærri en styrkur saltsins, ekki lægri.`
    );
  }
  if (near(value, stockM * perUnit, EVEN_TOLERANCE) || near(value, stockM, EVEN_TOLERANCE)) {
    return wrong('Þetta á við lausn 1. Hér er spurt um lausn 2, þá þynntu.');
  }
  if (shifted(value, raw, EVEN_TOLERANCE)) return wrong(COMMA);
  return wrong(
    `Finndu fyrst mólstyrk saltsins í lausn 2. Skoðaðu svo formúluna: hve margar ${ion.many} eru í hverri formúlueiningu?`
  );
}

/** The verdict on a typed item. */
export function judge(id: SheetId, item: BenchItem, typed: Typed): Verdict {
  if (item.id === 'molmassi') return judgeMolarMass(id, typed);
  if (item.id === 'massi') return judgeGrams(id, typed);
  if (item.id === 'rummal') return judgeVolume(id, typed);
  if (item.id === 'jonir') return judgeAnion(id, typed);
  throw new Error(`${item.id} is not a typed item`);
}

/**
 * The reason under a choice item's verdict. A first wrong try says what to
 * look at; a right answer, or the second wrong try, gets the explanation.
 */
export function choiceReason(item: BenchItem, picked: string, showAnswer: boolean): string {
  const option = item.options?.find((candidate) => candidate.id === picked);
  if (!option) return '';
  if (option.correct || showAnswer) return item.answer;
  return option.look ?? item.look ?? '';
}

// ---------------------------------------------------------------- the result

export const RESULT_NOTE = 'Spáin telst ekki með.';

/** The sentence on the result screen: what the group made. */
export function resultLine(id: SheetId): string {
  const sheet = SHEETS[id];
  const salt = saltById(id);
  return `Hópurinn bjó til ${sheet.stockMl} mL af ${stockMText(id)} M ${salt.solution} úr ${gramsShown(id).text} g af ${salt.weighed} og þynnti ${volumeShown(id).text} mL af lausninni upp í ${sheet.dilutedMl} mL, svo úr varð ${dilutedMText(id)} M lausn.`;
}

/** Where the worksheet's last part is: the teacher's precipitation of KI with Pb(NO₃)₂. */
export const LAST_PART = {
  before:
    'Síðasti hluti vinnuseðilsins, útfellingarhvarfið með KI og Pb(NO₃)₂, er í viðfangsefninu ',
  game: 'Útfellingarhvörf',
  href: '/efnafraedi/1-ar/games/utfellingarhvorf.html',
  after: '.',
};
