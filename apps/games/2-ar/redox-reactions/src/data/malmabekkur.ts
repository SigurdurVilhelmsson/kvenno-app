/**
 * Málmatilraunin: the class lab Tilraun 3, "Oxunar-afoxunarhvörf og spennuröð
 * málma", as a bench.
 *
 * The bench follows the worksheet's three parts with its substances and tools.
 * In part 1 the group makes up 100 mL of a 0,1 M solution of one of the two
 * salts. In part 2 a piece of magnesium goes into each salt solution, and in
 * part 3 magnesium, zinc and copper go into 2,0 M hydrochloric acid. What is
 * seen in a glass is stored here, as something read off the bench; whether a
 * glass reacts is worked out from the book's electrode potentials
 * (`engine/malmabekkur.ts`), and `malmabekkur.test.ts` holds the two together.
 */
import { formatDecimal, parseStudentNumber } from '@shared/utils';

import {
  CONCENTRATION,
  dryMolarMass,
  gramsNeeded,
  molarMass,
  molesNeeded,
  partsOf,
  reacts,
  SALT_FORMULA,
  SERIES,
  VOLUME_ML,
  WEIGHED_FORMULA,
  type FormulaPart,
  type SaltId,
  type SeriesEntry,
} from '../engine/malmabekkur';
import { parseWholeNumber } from '../utils/answers';

export const MALMABEKKUR_TITLE = 'Málmatilraunin';

/**
 * The row of metals by name. `ordabok.md` gives this word; the class worksheet
 * calls the same row "spennuröð málma", which the bench says once beside it.
 * Every sentence takes the word from here, so a ruling changes one place.
 */
export const ROD = {
  title: 'Virkniröð málma',
  dative: 'virkniröðinni',
  worksheet: 'spennuröð málma',
};

/** The arrow under the row, in the worksheet's words. It points towards Li. */
export const ROD_ARROW = 'Afoxunarhæfni eykst';

/** The worksheet's rule, with the row's name as the bench says it. */
export const RULE = `Málmur sem er fast efni getur gefið jónum sem eru hægra megin við hann í ${ROD.dative} rafeindir. Hann verður þá að jón en jónirnar verða fast efni sem myndar botnfall.`;

/** What the arrow's word and the bracket in the row mean, under the rule on the opening page. */
export const ROD_NOTE =
  'Því meiri sem afoxunarhæfni málms er, því auðveldar gefur hann frá sér rafeindir og afoxar annað efni. [H] stendur fyrir vetni. Það er ekki málmur en er haft með til samanburðar.';

/** The row read out: its name, its entries in order, the arrow, and what is marked. */
export function seriesLabel(marked: readonly SeriesEntry[] = []): string {
  const row = `${ROD.title}: ${SERIES.join(', ')}. ${ROD_ARROW} til vinstri.`;
  return marked.length ? `${row} Merkt: ${marked.join(', ')}.` : row;
}

// ------------------------------------------------------------------ printing

/** A number as the bench prints it: the value it rounds to, and its text. */
export interface Printed {
  value: number;
  decimals: number;
  text: string;
}

/** Half-way values round up, as on paper; a float holds them a hair under. */
const NUDGE = 1 + 1e-12;

function fixed(value: number, decimals: number): Printed {
  const rounded = Number((value * NUDGE).toFixed(decimals));
  return { value: rounded, decimals, text: formatDecimal(rounded, decimals) };
}

// ------------------------------------------------------------------ the salts

export interface Salt {
  id: SaltId;
  /** As the worksheet and the equations write it. */
  formula: string;
  name: string;
  /** As the jar holds it and the balance weighs it: with its crystal water. */
  weighed: string;
  /** The solution in its glass and in the flask. */
  solution: string;
}

export const SALTS: Salt[] = [
  {
    id: 'bacl2',
    formula: SALT_FORMULA.bacl2,
    name: 'baríumklóríð',
    weighed: WEIGHED_FORMULA.bacl2,
    solution: 'BaCl₂(aq)',
  },
  {
    id: 'cucl2',
    formula: SALT_FORMULA.cucl2,
    name: 'kopar(II)klóríð',
    weighed: WEIGHED_FORMULA.cucl2,
    solution: 'CuCl₂(aq)',
  },
];

export const saltById = (id: SaltId): Salt => SALTS.find((salt) => salt.id === id)!;

/** g/mól, to the two decimals the atomic masses are given to. */
export const molarMassShown = (salt: SaltId): Printed => fixed(molarMass(salt), 2);
/** Grams, to the 0,01 g the balance shows. */
export const gramsShown = (salt: SaltId): Printed => fixed(gramsNeeded(salt), 2);
/** "0,010": the mól in the flask, to the figures of the grams. */
export const molesShown = (): Printed => fixed(molesNeeded(), 3);
/** "0,1": the worksheet's concentration. */
export const CONCENTRATION_TEXT = formatDecimal(CONCENTRATION, 1);
/** "0,100": the flask's volume in litres. */
export const LITRES_TEXT = formatDecimal(VOLUME_ML / 1000, 3);

/**
 * An atomic mass as a periodic table prints it: two decimals, and three for an
 * element lighter than 10 g/mól, so that hydrogen is 1,008 and not 1,01. The
 * sum of the printed masses is then the molar mass the bench prints, which
 * `malmabekkur.test.ts` holds.
 */
export const atomicMassShown = (mass: number): Printed => fixed(mass, mass < 10 ? 3 : 2);

const partSum = ({ atoms }: FormulaPart): string =>
  atoms
    .map(({ count, mass }) =>
      count === 1 ? atomicMassShown(mass).text : `${count} × ${atomicMassShown(mass).text}`
    )
    .join(' + ');

/** "137,33 + 2 × 35,45 + 2 × (2 × 1,008 + 16,00)": the sum a molar mass is, the water in brackets. */
export const molarSum = (salt: SaltId): string =>
  partsOf(salt)
    .map((part) => (part.times === 1 ? partSum(part) : `${part.times} × (${partSum(part)})`))
    .join(' + ');

/** The atomic masses a molar mass is summed from, as the bench prints them: each element once. */
export const atomicMassRows = (salt: SaltId): { symbol: string; text: string }[] => {
  const rows: { symbol: string; text: string }[] = [];
  for (const { atoms } of partsOf(salt)) {
    for (const { symbol, mass } of atoms) {
      if (!rows.some((row) => row.symbol === symbol)) {
        rows.push({ symbol, text: atomicMassShown(mass).text });
      }
    }
  }
  return rows;
};

/** The opening page: the group picks the salt it was given. */
export const OPENING = {
  pick: 'Veldu saltið sem hópurinn þinn fékk.',
  note: `Hver hópur býr til ${VOLUME_ML} mL af ${CONCENTRATION_TEXT} M lausn af öðru saltinu. Í 2. hluta eru báðar lausnirnar notaðar.`,
  sheet: 'Af vinnuseðlinum',
};

// ---------------------------------------------------------------- the glasses

/** What is seen in a glass: nothing, copper on the metal, or bubbles of gas. */
export type Sign = 'engin' | 'kopar' | 'margar-bolur' | 'faar-bolur';

export interface Glass {
  key: string;
  part: 2 | 3;
  number: 1 | 2 | 3;
  metal: SeriesEntry;
  /** The entry of the row whose ions are in the liquid. */
  ion: SeriesEntry;
  /** "Mg í CuCl₂(aq)". */
  contents: string;
  /** The line for the Mæliblað: what the group would write down. */
  observation: string;
  sign: Sign;
}

export const ACID = 'saltsýru';

export const GLASSES: Glass[] = [
  {
    key: '2-1',
    part: 2,
    number: 1,
    metal: 'Mg',
    ion: 'Ba',
    contents: 'Mg í BaCl₂(aq)',
    observation: 'Engin breyting',
    sign: 'engin',
  },
  {
    key: '2-2',
    part: 2,
    number: 2,
    metal: 'Mg',
    ion: 'Cu',
    contents: 'Mg í CuCl₂(aq)',
    observation: 'Dökkt efni sest á bútinn, blái liturinn dofnar og loftbólur myndast',
    sign: 'kopar',
  },
  {
    key: '3-1',
    part: 3,
    number: 1,
    metal: 'Mg',
    ion: '[H]',
    contents: `Mg í ${ACID}`,
    observation: 'Margar loftbólur og búturinn eyðist',
    sign: 'margar-bolur',
  },
  {
    key: '3-2',
    part: 3,
    number: 2,
    metal: 'Zn',
    ion: '[H]',
    contents: `Zn í ${ACID}`,
    observation: 'Loftbólur myndast hægt',
    sign: 'faar-bolur',
  },
  {
    key: '3-3',
    part: 3,
    number: 3,
    metal: 'Cu',
    ion: '[H]',
    contents: `Cu í ${ACID}`,
    observation: 'Engin breyting',
    sign: 'engin',
  },
];

export const glassesOf = (part: 2 | 3): Glass[] => GLASSES.filter((glass) => glass.part === part);

/**
 * A glass read out. Before, part 2's glasses hold their solutions and part 3's
 * their metals: the magnesium and the acid are what is then added.
 */
export function glassLabel(glass: Glass, after: boolean): string {
  if (after) return `Glas ${glass.number}: ${glass.contents}. ${glass.observation}.`;
  const [metal, liquid] = glass.contents.split(' í ');
  return `Glas ${glass.number}: ${glass.part === 2 ? liquid : `${metal}-bútur`}.`;
}

/** The numbers of the glasses of a part in which a reaction happens, by the potentials. */
export const reacting = (part: 2 | 3): number[] =>
  glassesOf(part)
    .filter((glass) => reacts(glass.metal, glass.ion))
    .map((glass) => glass.number);

// ------------------------------------------------------------ part 1, the lab

/** The three acts of making up the solution, as the buttons name them. */
export const LAB_ACTIONS = ['Vigta saltið', 'Leysa saltið upp', 'Fylla að strikinu'];

/** What the bench says after each act. */
export function labStatus(salt: SaltId, done: number): string {
  const { weighed } = saltById(salt);
  if (done <= 0) return 'Mæliflaskan er tóm og merkt.';
  if (done === 1) return `Vogin sýnir ${gramsShown(salt).text} g af ${weighed}.`;
  if (done === 2) {
    return 'Saltið er komið í mæliflöskuna með um 50 mL af afjónuðu vatni. Flaskan var hrist með tappanum í þar til allt leystist upp.';
  }
  return `Fyllt var að ${VOLUME_ML} mL strikinu með afjónuðu vatni og flöskunni hvolft nokkrum sinnum.`;
}

// ---------------------------------------------------------------- the items

export interface Field {
  key: string;
  /** The quantity alone; the unit stands beside the field. */
  label: string;
  unit: string;
  /** The worksheet's line the field belongs to. */
  group?: string;
}

export interface Option {
  id: string;
  text: string;
  correct: boolean;
  /** Said after this option as a first wrong try: what to look at, never the answer. */
  look?: string;
}

export type ItemId =
  | 'molmassi'
  | 'massi'
  | 'markid'
  | 'skyring-2'
  | 'jafna-2'
  | 'oxast-2'
  | 'oxunartolur'
  | 'skyring-3'
  | 'jafna-3'
  | 'oxast-3'
  | 'yfirfaersla';

export interface BenchItem {
  id: ItemId;
  part: 1 | 2 | 3;
  prompt: string;
  /** A typed item's fields. */
  fields?: Field[];
  /** A choice item's options, in the order shown. */
  options?: Option[];
  /** Said after any wrong option that has no `look` of its own. */
  look?: string;
  /** Said with a right answer, and with the answer after a second wrong try. */
  answer: string;
  /** The solution is made up at the bench before this item's question opens. */
  lab?: boolean;
}

const R = ROD.dative;

const GIVES = 'Oxun er að gefa frá sér rafeindir. Hvort efnið gefur rafeindir hér?';
const CHLORIDE_TAKES =
  'Klóríðjónin er Cl⁻ bæði fyrir og eftir hvarfið. Hvaða efni tekur við rafeindunum?';
const CHLORIDE_GIVES =
  'Klóríðjónin er Cl⁻ bæði fyrir og eftir hvarfið. Hvaða efni gefur rafeindirnar?';
const STATES = 'Skoðaðu ástandstáknin: hvaða efni er uppleyst eftir hvarfið og hvað ekki?';

/** Where the transfer item's two metals are put, and whether each reacts. */
const TRANSFER: { metal: SeriesEntry; ion: SeriesEntry }[] = [
  { metal: 'Fe', ion: 'Cu' },
  { metal: 'Cu', ion: 'Zn' },
];
const TRANSFER_REACTS = TRANSFER.map(({ metal, ion }) => reacts(metal, ion));
const transfers = (first: boolean, second: boolean): boolean =>
  TRANSFER_REACTS[0] === first && TRANSFER_REACTS[1] === second;

export function itemsFor(saltId: SaltId): BenchItem[] {
  const salt = saltById(saltId);
  const M = molarMassShown(saltId);
  const grams = gramsShown(saltId);
  return [
    {
      id: 'molmassi',
      part: 1,
      prompt: `Hópurinn býr til ${VOLUME_ML} mL af ${CONCENTRATION_TEXT} M ${salt.solution}. Saltið í krukkunni er með kristalvatni: ${salt.weighed}. Hver er mólmassi þess?`,
      fields: [{ key: 'M', label: `Mólmassi ${salt.weighed}`, unit: 'g/mól' }],
      answer: `M(${salt.weighed}) = ${molarSum(saltId)} = ${M.text} g/mól. Kristalvatnið er vigtað með saltinu og telst því með.`,
    },
    {
      id: 'massi',
      part: 1,
      prompt: `Hve mörg grömm af ${salt.weighed} þarf að vigta til að útbúa ${VOLUME_ML} mL af ${CONCENTRATION_TEXT} M ${salt.solution}?`,
      fields: [{ key: 'm', label: `Massi ${salt.weighed}`, unit: 'g' }],
      answer: `n = ${CONCENTRATION_TEXT} mól/L × ${LITRES_TEXT} L = ${molesShown().text} mól og m = ${molesShown().text} mól × ${M.text} g/mól = ${grams.text} g. Í hverju móli af ${salt.weighed} er eitt mól af ${salt.formula}, svo lausnin verður ${CONCENTRATION_TEXT} M ${salt.solution}.`,
    },
    {
      id: 'markid',
      part: 1,
      lab: true,
      prompt: `Saltið var leyst upp í minna vatni og svo fyllt að strikinu. Hvers vegna er ${VOLUME_ML} mL af vatni ekki hellt beint á saltið?`,
      options: [
        { id: 'a', text: 'Saltið leysist ekki upp í svo miklu vatni.', correct: false },
        {
          id: 'b',
          text: 'Þá gufar hluti vatnsins upp áður en saltið leysist upp.',
          correct: false,
        },
        {
          id: 'c',
          text: `Mólstyrkur miðast við rúmmál lausnarinnar. Þegar fyllt er að strikinu er lausnin sjálf ${VOLUME_ML} mL.`,
          correct: true,
        },
        { id: 'd', text: `Þá þarf minna salt til að ná ${CONCENTRATION_TEXT} M.`, correct: false },
      ],
      look: 'Skoðaðu skilgreininguna á mólstyrk: mól af leystu efni í hverjum lítra af hverju?',
      answer: `Mólstyrkur er mól af leystu efni í hverjum lítra af lausn, ekki af vatni. Saltið tekur sjálft rúm, svo ${VOLUME_ML} mL af vatni gæfu ekki nákvæmlega ${VOLUME_ML} mL af lausn.`,
    },
    {
      id: 'skyring-2',
      part: 2,
      prompt: 'Hvað skýrir muninn á glösunum tveimur?',
      options: [
        {
          id: 'a',
          text: `Mg er hægra megin við Cu í ${R} og tekur því rafeindir frá Cu²⁺.`,
          correct: false,
          look: `Skoðaðu aftur hvoru megin við Mg koparinn stendur í ${R} og hvort efnið er málmur og hvort jón.`,
        },
        {
          id: 'b',
          text: `Cu er hægra megin við Mg í ${R}, svo Mg getur gefið Cu²⁺ rafeindir. Ba er vinstra megin við Mg, svo Ba²⁺ fær engar.`,
          correct: true,
        },
        {
          id: 'c',
          text: 'Klóríðjónirnar taka rafeindir frá magnesíuminu í glasi 2 en ekki í glasi 1.',
          correct: false,
          look: `Klóríðjónir eru í báðum glösunum. Finndu Mg, Ba og Cu í ${R}.`,
        },
        {
          id: 'd',
          text: 'Lausnin í glasi 2 hefur hærri styrk en lausnin í glasi 1.',
          correct: false,
          look: `Báðar lausnirnar eru ${CONCENTRATION_TEXT} M. Finndu Mg, Ba og Cu í ${R}.`,
        },
      ],
      answer: `Málmur getur gefið jónum málms sem er hægra megin við hann í ${R} rafeindir. Cu er hægra megin við Mg en Ba vinstra megin, svo efnahvarf verður aðeins í glasi 2.`,
    },
    {
      id: 'jafna-2',
      part: 2,
      prompt: 'Hver er stillt efnajafna hvarfsins í glasi 2, með ástandi allra efna?',
      options: [
        {
          id: 'a',
          text: 'Mg(s) + CuCl₂(aq) → MgCl(aq) + Cu(s)',
          correct: false,
          look: 'Teldu klóratómin beggja megin við örina.',
        },
        {
          id: 'b',
          text: 'Mg(s) + CuCl₂(aq) → MgCl₂(s) + Cu(aq)',
          correct: false,
          look: STATES,
        },
        { id: 'c', text: 'Mg(s) + CuCl₂(aq) → MgCl₂(aq) + Cu(s)', correct: true },
        {
          id: 'd',
          text: '2Mg(s) + CuCl₂(aq) → 2MgCl(aq) + Cu(s)',
          correct: false,
          look: 'Skoðaðu formúlu saltsins sem myndast: hver er hleðsla magnesíumjónar og hver er hleðsla klóríðjónar?',
        },
      ],
      answer:
        'Mg(s) + CuCl₂(aq) → MgCl₂(aq) + Cu(s). Magnesíumið leysist upp sem Mg²⁺ og koparinn fellur út sem fast efni.',
    },
    {
      id: 'oxast-2',
      part: 2,
      prompt: 'Hvaða efni oxast og hvaða efni afoxast í glasi 2?',
      options: [
        { id: 'a', text: 'Cu²⁺ oxast og Mg afoxast.', correct: false, look: GIVES },
        { id: 'b', text: 'Mg oxast og Cu²⁺ afoxast.', correct: true },
        { id: 'c', text: 'Mg oxast og Cl⁻ afoxast.', correct: false, look: CHLORIDE_TAKES },
        { id: 'd', text: 'Cl⁻ oxast og Cu²⁺ afoxast.', correct: false, look: CHLORIDE_GIVES },
      ],
      answer:
        'Mg gefur frá sér tvær rafeindir og oxast í Mg²⁺. Cu²⁺ tekur við þeim og afoxast í Cu. Cl⁻ breytist ekki: hún er meðjón.',
    },
    {
      id: 'oxunartolur',
      part: 2,
      prompt: 'Hverjar eru oxunartölur magnesíums og kopars fyrir og eftir hvarfið í glasi 2?',
      fields: [
        { key: 'mg-fyrir', label: 'Mg í Mg(s)', unit: '', group: 'Hvarfefni' },
        { key: 'cu-fyrir', label: 'Cu í CuCl₂(aq)', unit: '', group: 'Hvarfefni' },
        { key: 'mg-eftir', label: 'Mg í MgCl₂(aq)', unit: '', group: 'Myndefni' },
        { key: 'cu-eftir', label: 'Cu í Cu(s)', unit: '', group: 'Myndefni' },
      ],
      answer:
        'Mg fer úr 0 í +2 og oxast. Cu fer úr +2 í 0 og afoxast. Hreint frumefni hefur oxunartöluna 0 og í söltunum er klór −1.',
    },
    {
      id: 'skyring-3',
      part: 3,
      prompt: 'Hvað skýrir að koparinn hvarfast ekki við sýruna?',
      options: [
        {
          id: 'a',
          text: 'Kopar er of þungur málmur til að hvarfast við sýru.',
          correct: false,
          look: `Massi málmsins ræður þessu ekki. Finndu Cu og [H] í ${R}.`,
        },
        {
          id: 'b',
          text: 'Saltsýran er of þunn fyrir kopar.',
          correct: false,
          look: `Sama sýran er í öllum glösunum. Finndu Cu og [H] í ${R}.`,
        },
        {
          id: 'c',
          text: `Cu er vinstra megin við [H] í ${R}, svo H⁺ tekur ekki við rafeindum.`,
          correct: false,
          look: `Skoðaðu aftur hvoru megin við [H] koparinn stendur í ${R}.`,
        },
        {
          id: 'd',
          text: `Cu er hægra megin við [H] í ${R}, svo Cu getur ekki gefið H⁺ rafeindir.`,
          correct: true,
        },
      ],
      answer: `Mg og Zn eru vinstra megin við [H] í ${R} og geta gefið H⁺ rafeindir, svo vetnisgas myndast. Cu er hægra megin við [H] og hvarfast því ekki við saltsýru.`,
    },
    {
      id: 'jafna-3',
      part: 3,
      prompt: 'Hver er stillt efnajafna hvarfsins í glasi 1, með ástandi allra efna?',
      options: [
        { id: 'a', text: 'Mg(s) + 2HCl(aq) → MgCl₂(aq) + H₂(g)', correct: true },
        {
          id: 'b',
          text: 'Mg(s) + HCl(aq) → MgCl(aq) + H(g)',
          correct: false,
          look: 'Skoðaðu formúlur myndefnanna: hver er hleðsla magnesíumjónar og hvernig er vetnisgas skrifað?',
        },
        {
          id: 'c',
          text: 'Mg(s) + 2HCl(aq) → MgCl₂(aq) + 2H(g)',
          correct: false,
          look: 'Hvernig er vetnisgas skrifað? Það er ekki stök atóm.',
        },
        {
          id: 'd',
          text: 'Mg(s) + 2HCl(aq) → MgCl₂(s) + H₂(aq)',
          correct: false,
          look: STATES,
        },
      ],
      answer:
        'Mg(s) + 2HCl(aq) → MgCl₂(aq) + H₂(g). Loftbólurnar eru vetnisgas. Loftbólurnar í glasi 2 í 2. hluta voru líka vetnisgas, því að CuCl₂(aq) er örlítið súr lausn.',
    },
    {
      id: 'oxast-3',
      part: 3,
      prompt: 'Hvaða efni oxast og hvaða efni afoxast í glasi 2, þar sem sink er í saltsýru?',
      options: [
        { id: 'a', text: 'H⁺ oxast og Zn afoxast.', correct: false, look: GIVES },
        { id: 'b', text: 'Zn oxast og Cl⁻ afoxast.', correct: false, look: CHLORIDE_TAKES },
        { id: 'c', text: 'Zn oxast og H⁺ afoxast.', correct: true },
        { id: 'd', text: 'Cl⁻ oxast og H⁺ afoxast.', correct: false, look: CHLORIDE_GIVES },
      ],
      answer:
        'Zn gefur frá sér tvær rafeindir og oxast í Zn²⁺. Tvær H⁺ taka við þeim og afoxast í H₂. Jafnan er Zn(s) + 2HCl(aq) → ZnCl₂(aq) + H₂(g).',
    },
    {
      id: 'yfirfaersla',
      part: 3,
      prompt: 'Járnnagli er settur í CuCl₂(aq) og koparbútur í ZnCl₂(aq). Hvar verður efnahvarf?',
      options: [
        { id: 'a', text: 'Í báðum glösunum.', correct: transfers(true, true) },
        {
          id: 'b',
          text: 'Aðeins þar sem járnið er í CuCl₂(aq).',
          correct: transfers(true, false),
        },
        {
          id: 'c',
          text: 'Aðeins þar sem koparinn er í ZnCl₂(aq).',
          correct: transfers(false, true),
        },
        { id: 'd', text: 'Í hvorugu glasinu.', correct: transfers(false, false) },
      ],
      look: `Finndu Fe, Cu og Zn í ${R} og berðu hvorn málm saman við jónina í lausninni hans.`,
      answer: `Fe er vinstra megin við Cu í ${R}, svo járnið gefur Cu²⁺ rafeindir og kopar sest á naglann. Cu er hægra megin við Zn, svo koparinn getur ekki gefið Zn²⁺ rafeindir.`,
    },
  ];
}

// ------------------------------------------------------------ the predictions

export interface PredictionOption {
  id: string;
  label: string;
  /** The glasses in which this option says a reaction happens. */
  glasses: number[];
}

export interface Prediction {
  /** The prediction comes before the item at this place in `itemsFor`. */
  before: number;
  part: 2 | 3;
  setup: string;
  question: string;
  options: PredictionOption[];
  /** The option that names what happens, by the potentials. */
  outcome: string;
  explanation: string;
}

function outcomeOf(part: 2 | 3, options: PredictionOption[]): string {
  const real = reacting(part).join();
  const match = options.filter((option) => option.glasses.join() === real);
  if (match.length !== 1) {
    throw new Error(`Part ${part}: ${match.length} options name what happens (${real})`);
  }
  return match[0].id;
}

const PART_2_OPTIONS: PredictionOption[] = [
  { id: 'glas-1', label: 'Aðeins í glasi 1', glasses: [1] },
  { id: 'glas-2', label: 'Aðeins í glasi 2', glasses: [2] },
  { id: 'baedi', label: 'Í báðum glösunum', glasses: [1, 2] },
  { id: 'hvorugt', label: 'Í hvorugu glasinu', glasses: [] },
];

const PART_3_OPTIONS: PredictionOption[] = [
  { id: 'allir', label: 'Allir þrír', glasses: [1, 2, 3] },
  { id: 'mg-zn', label: 'Mg og Zn', glasses: [1, 2] },
  { id: 'mg', label: 'Aðeins Mg', glasses: [1] },
  { id: 'cu', label: 'Aðeins Cu', glasses: [3] },
];

const placeOf = (id: ItemId): number => itemsFor('bacl2').findIndex((item) => item.id === id);

export const PREDICTIONS: Prediction[] = [
  {
    before: placeOf('skyring-2'),
    part: 2,
    setup:
      'Í glasi 1 eru um 5 mL af BaCl₂(aq) og í glasi 2 um 5 mL af CuCl₂(aq). Magnesíumbútur fer í bæði glösin.',
    question: 'Í hvoru glasinu verður efnahvarf?',
    options: PART_2_OPTIONS,
    outcome: outcomeOf(2, PART_2_OPTIONS),
    explanation:
      'Í glasi 2 sest dökkt efni á magnesíumbútinn og blái liturinn dofnar. Þar sjást líka loftbólur, sem 3. hluti skýrir. Í glasi 1 sést engin breyting.',
  },
  {
    before: placeOf('skyring-3'),
    part: 3,
    setup:
      'Magnesíumbútur er í glasi 1, sinkbútur í glasi 2 og koparbútur í glasi 3. Um 1 mL af 2,0 M saltsýru fer í hvert glas.',
    question: 'Hvaða málmar hvarfast við sýruna?',
    options: PART_3_OPTIONS,
    outcome: outcomeOf(3, PART_3_OPTIONS),
    explanation:
      'Loftbólur streyma frá magnesíuminu og búturinn eyðist. Frá sinkinu koma loftbólur hægar. Við koparinn sést engin breyting.',
  },
];

/** Every step of the bench: the items and the two predictions. */
export const STEPS = itemsFor('bacl2').length + PREDICTIONS.length;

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
 * A molar mass is right within 0,25 %: that takes a sum of atomic masses
 * rounded to one decimal (208,3 for 208,23) and not a formula read wrong.
 */
export const MOLAR_TOLERANCE = 0.0025;
/**
 * The mass is right within 0,5 %. Working from a molar mass rounded to a whole
 * number or to one decimal moves it by at most 0,4 %; the nearest wrong
 * methods, a comma out of place and the mass of a whole mól, are ten times off
 * or more. `malmabekkur.test.ts` holds both sides.
 */
export const GRAM_TOLERANCE = 0.005;

const RIGHT: Verdict = { right: true, hint: '' };
const wrong = (hint: string): Verdict => ({ right: false, hint });
const ask = (hint: string): Verdict => ({ right: false, hint, ask: true });

export const UNREADABLE = 'Ég gat ekki lesið töluna. Skrifaðu hana með kommu, til dæmis 2,45.';
export const UNREADABLE_WHOLE =
  'Skrifaðu oxunartöluna sem heila tölu, til dæmis 0 eða 2. Formerki stendur á undan tölunni og plúsmerki má sleppa.';
const COARSE_MOLAR =
  'Talan er of gróft námunduð til að hægt sé að meta hana. Skráðu mólmassann með tveimur aukastöfum, eins og atómmassarnir eru gefnir.';
const COARSE_GRAMS =
  'Talan er of gróft námunduð til að hægt sé að meta hana. Vogin sýnir 0,01 g, svo skráðu massann með tveimur aukastöfum.';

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
  return value !== 0 && fixed(raw, decimals).value === value;
}

/** The typed answers of an item, by field key. */
export type Typed = Record<string, string>;

/**
 * Where the crystal water was left out or counted once, or where the small
 * number of the formula was left out or given to the wrong element.
 */
function molarSlip(saltId: SaltId, value: number): string | null {
  const { formula, weighed } = saltById(saltId);
  const [salt, ...water] = partsOf(saltId);
  const weigh = (part: FormulaPart) =>
    part.atoms.reduce((sum, atom) => sum + atom.mass * atom.count, 0);
  const waters = water.reduce((sum, part) => sum + part.times * weigh(part), 0);
  if (water.length > 0) {
    // Also as a whole number: 134 and 135 are CuCl₂ without its water, by two-decimal and by
    // one-decimal atomic masses, and neither is a rounding of the hydrate.
    const dry = dryMolarMass(saltId);
    if (
      near(value, dry, MOLAR_TOLERANCE) ||
      (Number.isInteger(value) && Math.abs(value - dry) < 1)
    ) {
      return `Þetta er mólmassi ${formula} án kristalvatnsins. Saltið er vigtað sem ${weighed}, svo vatnssameindirnar teljast með.`;
    }
    const once = water.find((part) => part.times > 1);
    if (
      once &&
      near(value, weigh(salt) + waters - (once.times - 1) * weigh(once), MOLAR_TOLERANCE)
    ) {
      return `Talan ${once.times} framan við ${once.formula} segir að vatnssameindirnar séu ${once.times}. Teldu mólmassa vatns jafnoft.`;
    }
  }
  const repeated = salt.atoms.find((atom) => atom.count > 1);
  if (!repeated) return null;
  const single = salt.atoms.reduce((sum, atom) => sum + atom.mass, 0);
  if (near(value, single + waters, MOLAR_TOLERANCE)) {
    return `Litla talan í ${weighed} segir hve mörg ${repeated.symbol}-atómin eru. Teldu atómmassa ${repeated.symbol} jafnoft.`;
  }
  const misplaced = salt.atoms.reduce(
    (sum, atom) => sum + atom.mass * (atom === repeated ? 1 : repeated.count),
    0
  );
  if (near(value, misplaced + waters, MOLAR_TOLERANCE)) {
    return `Litla talan á eftir ${repeated.symbol} í ${weighed} á við frumefnið sem stendur næst á undan henni, ${repeated.symbol}.`;
  }
  return null;
}

export function judgeMolarMass(saltId: SaltId, typed: Typed): Verdict {
  const entry = typed.M ?? '';
  const value = parseStudentNumber(entry);
  if (!Number.isFinite(value)) return ask(UNREADABLE);
  const target = molarMassShown(saltId);
  if (near(value, molarMass(saltId), MOLAR_TOLERANCE) || same(value, target)) return RIGHT;
  if (coarse(entry, value, molarMass(saltId), target)) return ask(COARSE_MOLAR);
  return wrong(
    molarSlip(saltId, value) ??
      `Mólmassi ${saltById(saltId).weighed} er summa atómmassa allra atómanna í formúlunni. Teldu hvert atóm jafnoft og formúlan segir.`
  );
}

export function judgeGrams(saltId: SaltId, typed: Typed): Verdict {
  const entry = typed.m ?? '';
  const value = parseStudentNumber(entry);
  if (!Number.isFinite(value)) return ask(UNREADABLE);
  const raw = gramsNeeded(saltId);
  const target = gramsShown(saltId);
  if (near(value, raw, GRAM_TOLERANCE) || same(value, target)) return RIGHT;
  if (coarse(entry, value, raw, target)) return ask(COARSE_GRAMS);
  if (near(value, molarMass(saltId), MOLAR_TOLERANCE)) {
    return wrong(
      'Þetta er massi eins móls. Í flöskunni er minna en eitt mól: finndu mólfjöldann fyrst.'
    );
  }
  if (near(value, molesNeeded() * dryMolarMass(saltId), GRAM_TOLERANCE)) {
    const { formula, weighed } = saltById(saltId);
    return wrong(
      `Þetta er massi ${formula} án kristalvatnsins. Saltið er vigtað sem ${weighed}: notaðu mólmassa þess af mæliblaðinu.`
    );
  }
  if (shifted(value, raw, GRAM_TOLERANCE)) {
    return wrong(
      `Tölustafirnir eru réttir en komman er ekki á réttum stað. Mundu að ${VOLUME_ML} mL eru ${LITRES_TEXT} L.`
    );
  }
  return wrong(
    'Finndu fyrst mólfjöldann í lausninni, n = c × V, með rúmmálið í lítrum. Massinn er svo m = n × M.'
  );
}

/** The oxidation numbers asked for, by field key. */
export const OXIDATION_NUMBERS: Record<string, number> = {
  'mg-fyrir': 0,
  'cu-fyrir': 2,
  'mg-eftir': 2,
  'cu-eftir': 0,
};

/** The fields where the metal stands alone as an element. */
const ELEMENTAL = ['mg-fyrir', 'cu-eftir'];

export function judgeOxidationNumbers(typed: Typed): Verdict {
  const keys = Object.keys(OXIDATION_NUMBERS);
  const values = Object.fromEntries(keys.map((key) => [key, parseWholeNumber(typed[key] ?? '')]));
  if (keys.some((key) => !Number.isFinite(values[key]))) return ask(UNREADABLE_WHOLE);
  if (keys.every((key) => values[key] === OXIDATION_NUMBERS[key])) return RIGHT;
  const swapped =
    values['mg-fyrir'] === OXIDATION_NUMBERS['mg-eftir'] &&
    values['mg-eftir'] === OXIDATION_NUMBERS['mg-fyrir'] &&
    values['cu-fyrir'] === OXIDATION_NUMBERS['cu-eftir'] &&
    values['cu-eftir'] === OXIDATION_NUMBERS['cu-fyrir'];
  if (swapped) {
    return wrong(
      'Tölurnar eru réttar en fyrir og eftir hafa víxlast. Skoðaðu hvar málmarnir standa einir sem frumefni.'
    );
  }
  if (ELEMENTAL.some((key) => values[key] !== OXIDATION_NUMBERS[key])) {
    return wrong(
      'Skoðaðu fyrst Mg(s) og Cu(s), þar sem málmarnir standa einir. Hver er oxunartala hreins frumefnis?'
    );
  }
  return wrong('Skoðaðu söltin. Klóríðjónin er Cl⁻ og summa oxunartalna í efnasambandi er 0.');
}

/** The verdict on a typed item. */
export function judge(saltId: SaltId, item: BenchItem, typed: Typed): Verdict {
  if (item.id === 'molmassi') return judgeMolarMass(saltId, typed);
  if (item.id === 'massi') return judgeGrams(saltId, typed);
  if (item.id === 'oxunartolur') return judgeOxidationNumbers(typed);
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

/** The right option of a choice item, as printed. */
export const rightText = (item: BenchItem): string =>
  item.options?.find((option) => option.correct)?.text ?? '';

/**
 * The entries of the row an item is about. They are marked only once the item
 * is settled: finding them is what the first hint asks for.
 */
export const MARKS: Partial<Record<ItemId, SeriesEntry[]>> = {
  'skyring-2': ['Ba', 'Mg', 'Cu'],
  'skyring-3': ['Mg', 'Zn', '[H]', 'Cu'],
  yfirfaersla: ['Zn', 'Fe', 'Cu'],
};

export const RESULT_NOTE = 'Spárnar tvær teljast ekki með.';

/** Over the glasses of a prediction: as they stood, and as they stand once it is shown. */
export const MOMENT = { before: 'Fyrir', after: 'Eftir' };

/** The sentence on the result screen. */
export function resultLine(saltId: SaltId): string {
  const salt = saltById(saltId);
  return `Hópurinn bjó til ${VOLUME_ML} mL af ${CONCENTRATION_TEXT} M ${salt.solution} úr ${gramsShown(saltId).text} g af ${salt.weighed}.`;
}
