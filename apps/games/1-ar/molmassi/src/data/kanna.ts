import { formatDecimal, formatScientific } from '@shared/utils';

import { AVOGADRO, COMPOUNDS, molarMassOf, type Compound, type CompoundElement } from './compounds';
import { getElementBySymbol } from './elements';

/**
 * Kanna: counting by weighing, met before Stig 1 names molar mass. Four
 * predictions carry one idea from a hardware shop to atoms, and a balance that
 * counts lets the student weigh out a mole.
 *
 *   1. A shop sells screws by weight: ten are weighed and the order scaled up.
 *   2. The same mass of a lighter thing is more things.
 *   3. Samples whose masses stand as their atoms' masses hold equally many atoms.
 *   4. Equal masses of two elements do not.
 *
 * Nothing is counted against the student (`docs/game-ux-standard.md`), and no
 * number below is typed in where it can be worked out: the masses of the
 * samples come from the game's own table of elements, so a step cannot
 * disagree with Stig 1.
 */

const round = (value: number, decimals: number): number => Number(value.toFixed(decimals));

/**
 * Two balances, and what follows from each. The predictions weigh to 0,1 g,
 * three figures, so their moles are given to three; Mólvogin weighs to 0,01 g
 * as every lab bench does, four figures, and shows moles to four. A count of
 * particles is given to three figures on both: every weighing Mólvogin reads
 * as 1,000 mól then counts 6,02 × 10²³, where a fourth figure would waver
 * with the last digit of the mass.
 */

/** Grams on the balance in the predictions, to 0,1 g. */
export const shopGrams = (grams: number): string => formatDecimal(grams, 1);
/**
 * Moles in a sample weighed to 0,1 g, to three figures: `1,00` and `0,157`. With two decimals
 * throughout, the copper read 0,16 mól beside 9,48 × 10²² atoms, which is 0,157.
 */
export const shownMoles = (moles: number): string =>
  formatDecimal(moles, Number(moles.toFixed(2)) >= 1 ? 2 : 3);
/** Particles in a sample: `6,02 × 10²³`. */
export const shownCount = (moles: number): string => formatScientific(moles * AVOGADRO, 3);

/** Grams on Mólvogin, to 0,01 g. */
export const labGrams = (grams: number): string => formatDecimal(grams, 2);
/** Moles as Mólvogin shows them. */
export const scaleMoles = (moles: number): string => formatDecimal(moles, 3);

/** One particle's mass in atomic mass units, to the three decimals the game's table has. */
export const shownAmu = (mass: number): string => formatDecimal(mass, 3);

// ---------------------------------------------------------------------------
// The hardware shop
// ---------------------------------------------------------------------------

/** What the shop weighs: a sample of ten, and an order of five hundred. */
export const SHOP = {
  sample: 10,
  order: 500,
  /** What ten screws weigh, g. */
  screwSampleG: 25.0,
  /** What ten nuts weigh, g. */
  nutSampleG: 10.0,
} as const;

export const oneScrewG = SHOP.screwSampleG / SHOP.sample;
export const oneNutG = SHOP.nutSampleG / SHOP.sample;
/** The order of screws on the balance, g. */
export const screwOrderG = SHOP.order * oneScrewG;
/** The order of nuts on the balance, g. */
export const nutOrderG = SHOP.order * oneNutG;
/** How many nuts weigh what the order of screws weighs. */
export const nutsInScrewOrderMass = screwOrderG / oneNutG;

// ---------------------------------------------------------------------------
// Samples of elements
// ---------------------------------------------------------------------------

export interface ElementSample {
  symbol: string;
  /** After `af`, which takes the dative, as the textbook writes it. */
  nameDative: string;
  /** One atom's mass in amu, which is the element's molar mass in g/mól. */
  atomMass: number;
  /** What is on the balance, g. */
  grams: number;
}

function atomMassOf(symbol: string): number {
  const element = getElementBySymbol(symbol);
  if (!element) throw new Error(`Kanna: no element ${symbol}`);
  return element.atomicMass;
}

/** A mole of an element, as near as the balance weighs it. */
const moleOf = (symbol: string, nameDative: string): ElementSample => {
  const atomMass = atomMassOf(symbol);
  return { symbol, nameDative, atomMass, grams: round(atomMass, 1) };
};

const gramsOf = (symbol: string, nameDative: string, grams: number): ElementSample => ({
  symbol,
  nameDative,
  atomMass: atomMassOf(symbol),
  grams,
});

/** Step 3: the two samples whose masses stand as their atoms' masses. */
export const EQUAL_COUNT: [ElementSample, ElementSample] = [
  moleOf('C', 'kolefni'),
  moleOf('Mg', 'magnesíum'),
];

/** Step 4: equal masses of a heavy atom and a light one. */
export const EQUAL_MASS: [ElementSample, ElementSample] = [
  gramsOf('Cu', 'kopar', 10.0),
  gramsOf('Al', 'áli', 10.0),
];

export const molesIn = (sample: ElementSample): number => sample.grams / sample.atomMass;

export interface CountRow {
  /** `12,0 g af kolefni` */
  sample: string;
  moles: string;
  atoms: string;
}

/** What a sample holds, as a row of the table shown once the prediction is in. */
export const countRow = (sample: ElementSample): CountRow => ({
  sample: `${shopGrams(sample.grams)} g af ${sample.nameDative}`,
  moles: `${shownMoles(molesIn(sample))} mól`,
  atoms: shownCount(molesIn(sample)),
});

// ---------------------------------------------------------------------------
// The four predictions
// ---------------------------------------------------------------------------

export interface KannaOption {
  id: string;
  label: string;
}

export interface KannaPrediction {
  id: 'skrufur' | 'raer' | 'jafn-morg' | 'jafn-thungt';
  /** What the student is told before the question. */
  setup: string;
  question: string;
  options: KannaOption[];
  /** The option that is what happens. */
  outcome: string;
  explanation: string;
}

/** Whole grams on a label: `1250 g`. */
const wholeGrams = (grams: number): string => `${formatDecimal(grams, 0)} g`;

const [carbon, magnesium] = EQUAL_COUNT;
const [copper, aluminium] = EQUAL_MASS;

/**
 * Which of two samples holds more atoms, or `jafnt` where the balance cannot
 * tell them apart: the counts agree to the three figures the screen shows.
 */
export function moreAtoms(a: ElementSample, b: ElementSample): 'a' | 'b' | 'jafnt' {
  if (shownCount(molesIn(a)) === shownCount(molesIn(b))) return 'jafnt';
  return molesIn(a) > molesIn(b) ? 'a' : 'b';
}

export const KANNA_PREDICTIONS: KannaPrediction[] = [
  {
    id: 'skrufur',
    setup: `Í byggingavöruverslun eru skrúfur seldar eftir vigt, því enginn nennir að telja þær. Afgreiðslumaður setur ${SHOP.sample} skrúfur á vogina og hún sýnir ${shopGrams(SHOP.screwSampleG)} g.`,
    question: `Viðskiptavinur pantar ${SHOP.order} skrúfur. Hvað á vogin að sýna þegar þær eru allar komnar á hana?`,
    options: [
      // Ten times the sample, and the sample's mass taken for one screw's.
      { id: 'tifalt', label: wholeGrams(SHOP.screwSampleG * 10) },
      { id: 'pontun', label: wholeGrams(screwOrderG) },
      { id: 'syni-sem-ein', label: wholeGrams(SHOP.screwSampleG * SHOP.order) },
    ],
    outcome: 'pontun',
    explanation: `${SHOP.sample} skrúfur vega ${shopGrams(SHOP.screwSampleG)} g, svo ein skrúfa vegur ${formatDecimal(oneScrewG, 2)} g. ${SHOP.order} skrúfur vega þá ${SHOP.order} × ${formatDecimal(oneScrewG, 2)} g = ${wholeGrams(screwOrderG)}. Sá sem veit hvað einn hlutur vegur getur talið með vog.`,
  },
  {
    id: 'raer',
    setup: `Viðskiptavinurinn vill líka ${SHOP.order} rær, eina á hverja skrúfu. ${SHOP.sample} rær vega ${shopGrams(SHOP.nutSampleG)} g. Afgreiðslumaðurinn vigtar ${wholeGrams(screwOrderG)} af róm, jafn mikið og skrúfurnar vógu.`,
    question: `Fær viðskiptavinurinn þá ${SHOP.order} rær?`,
    options: [
      { id: 'jafnt', label: `Já, ${SHOP.order} rær` },
      { id: 'faerri', label: `Nei, færri en ${SHOP.order}` },
      { id: 'fleiri', label: `Nei, fleiri en ${SHOP.order}` },
    ],
    outcome:
      nutsInScrewOrderMass > SHOP.order
        ? 'fleiri'
        : nutsInScrewOrderMass < SHOP.order
          ? 'faerri'
          : 'jafnt',
    explanation: `Ein ró vegur ${formatDecimal(oneNutG, 2)} g, svo ${wholeGrams(screwOrderG)} eru ${formatDecimal(nutsInScrewOrderMass, 0)} rær. Jafn þungar hrúgur eru ekki jafn margir hlutir. ${SHOP.order} rær vega ${wholeGrams(nutOrderG)}. Hrúgurnar tvær vega ${wholeGrams(screwOrderG)} og ${wholeGrams(nutOrderG)}, og hlutfallið á milli þeirra er ${formatDecimal(screwOrderG / nutOrderG, 1)}, það sama og á milli einnar skrúfu og einnar róar.`,
  },
  {
    id: 'jafn-morg',
    setup: `Atóm eru of smá til að telja, en massi þeirra er þekktur. Eitt kolefnisatóm vegur ${shownAmu(carbon.atomMass)} amu (atómmassaeiningar) og eitt magnesíumatóm ${shownAmu(magnesium.atomMass)} amu, um tvöfalt meira.`,
    question: `Á vogunum eru ${shopGrams(carbon.grams)} g af ${carbon.nameDative} og ${shopGrams(magnesium.grams)} g af ${magnesium.nameDative}. Í hvoru sýninu eru fleiri atóm?`,
    options: [
      { id: 'a', label: 'Í kolefninu' },
      { id: 'b', label: 'Í magnesíuminu' },
      { id: 'jafnt', label: 'Þau eru jafn mörg' },
    ],
    outcome: moreAtoms(carbon, magnesium),
    explanation: `Magnesíumatóm er um tvöfalt þyngra en kolefnisatóm og magnesíumsýnið er um tvöfalt þyngra, svo atómin eru jafn mörg: ${shownCount(molesIn(carbon))} í hvoru sýni. Sá fjöldi heitir eitt mól og talan heitir tala Avogadros. Mól er eining fyrir fjölda, eins og par eða tylft, bara miklu stærri.`,
  },
  {
    id: 'jafn-thungt',
    setup: `Eitt koparatóm vegur ${shownAmu(copper.atomMass)} amu og eitt álatóm ${shownAmu(aluminium.atomMass)} amu.`,
    question: `Nú eru ${shopGrams(copper.grams)} g af ${copper.nameDative} og ${shopGrams(aluminium.grams)} g af ${aluminium.nameDative} á vogunum. Í hvoru sýninu eru fleiri atóm?`,
    options: [
      { id: 'a', label: 'Í koparnum' },
      { id: 'b', label: 'Í álinu' },
      { id: 'jafnt', label: 'Þau eru jafn mörg' },
    ],
    outcome: moreAtoms(copper, aluminium),
    explanation: `Þetta er eins og með rærnar: álatóm er léttara en koparatóm, svo það þarf fleiri álatóm í ${shopGrams(aluminium.grams)} g. Í álinu eru ${shownMoles(molesIn(aluminium))} mól af atómum en í koparnum ${shownMoles(molesIn(copper))} mól.`,
  },
];

// ---------------------------------------------------------------------------
// Mólvogin: the balance that counts
// ---------------------------------------------------------------------------

export interface ScaleSubstance {
  id: 'kolefni' | 'vatn' | 'bordsalt' | 'sukrosi';
  name: string;
  /** After `af`: `1,000 mól af vatni`. */
  nameDative: string;
  formula: string;
  /** g/mól, summed from the game's table of elements: also one particle's mass in amu. */
  molarMass: number;
  /** One particle, with its numeral, and many: `ein sameind`, `sameindir`. */
  particle: { one: string; many: string };
  /** What the particle is, where its name does not say: a formula unit's ions. */
  particleIs?: string;
  /** How it lies on the pan. */
  look: 'dark' | 'water' | 'white';
}

const ATOM = { one: 'eitt atóm', many: 'atóm' };
const MOLECULE = { one: 'ein sameind', many: 'sameindir' };
const FORMULA_UNIT = { one: 'ein formúlueining', many: 'formúlueiningar' };

/** A compound of the game's own list, so its molar mass is the one Stig 1 asks for. */
function compound(formula: string): Compound {
  const found = COMPOUNDS.find((c) => c.formula === formula);
  if (!found) throw new Error(`Kanna: no compound ${formula}`);
  return found;
}

const CARBON: CompoundElement[] = [{ symbol: 'C', count: 1 }];

/** A compound of the game's own, under the name and the dative its levels use. */
const fromGame = (
  formula: string
): Pick<ScaleSubstance, 'name' | 'nameDative' | 'formula' | 'molarMass'> => {
  const found = compound(formula);
  return {
    name: found.name,
    nameDative: found.nameDative,
    formula: found.formula,
    molarMass: found.molarMass,
  };
};

export const SCALE_SUBSTANCES: ScaleSubstance[] = [
  {
    id: 'kolefni',
    name: 'Kolefni',
    nameDative: 'kolefni',
    formula: 'C',
    molarMass: molarMassOf(CARBON),
    particle: ATOM,
    look: 'dark',
  },
  { id: 'vatn', ...fromGame('H₂O'), particle: MOLECULE, look: 'water' },
  {
    id: 'bordsalt',
    ...fromGame('NaCl'),
    // A salt crystal holds no molecule: it is counted in formula units.
    particle: compound('NaCl').ionic ? FORMULA_UNIT : MOLECULE,
    particleIs: 'eitt Na⁺ og eitt Cl⁻',
    look: 'white',
  },
  { id: 'sukrosi', ...fromGame('C₁₂H₂₂O₁₁'), particle: MOLECULE, look: 'white' },
];

/** The most the counting balance takes, g. A mole of sucrose fits. */
export const SCALE_MAX_G = 500;
/** How many substances must be weighed out as a mole before the bench is done. */
export const MOLES_TO_WEIGH = 2;
/** After this many weighings of one substance with no mole among them, the bench points at the pattern. */
export const TRIES_BEFORE_NUDGE = 4;

/** What the balance weighs of a mass typed: it reads to 0,01 g. */
export const weighed = (grams: number): number => round(grams, 2);

export const molesOf = (substance: ScaleSubstance, grams: number): number =>
  grams / substance.molarMass;

/** What Mólvogin shows for a mole: `1,000`. */
export const ONE_MOLE = scaleMoles(1);

/**
 * Whether a weighing is a mole. The balance decides, not a tolerance beside
 * it: a mole is weighed when the display says `1,000 mól`.
 */
export const readsOneMole = (substance: ScaleSubstance, grams: number): boolean =>
  scaleMoles(molesOf(substance, grams)) === ONE_MOLE;

const capitalised = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** `ein sameind af vatni vegur 18,015 amu`, to stand inside a sentence. */
export const particleClause = (substance: ScaleSubstance): string =>
  `${substance.particle.one} af ${substance.nameDative} vegur ${shownAmu(substance.molarMass)} amu`;

/**
 * `Ein sameind af vatni vegur 18,015 amu.` For salt, whose particle is a word no student has
 * met: `Ein formúlueining af matarsalti (eitt Na⁺ og eitt Cl⁻) vegur 58,443 amu.`
 */
export const particleLine = (substance: ScaleSubstance): string => {
  const { particle, particleIs, nameDative, molarMass } = substance;
  const what = particleIs ? ` (${particleIs})` : '';
  return `${capitalised(particle.one)} af ${nameDative}${what} vegur ${shownAmu(molarMass)} amu.`;
};

/** What the bench tells the student about the weighing on the pan. */
export type Weighing =
  | { kind: 'none' }
  | { kind: 'refused' }
  | {
      kind: 'weighed';
      substance: ScaleSubstance;
      grams: number;
      /** Substances with a mole on the record, this weighing included. */
      recorded: number;
      /** Weighings of this substance so far with no mole among them. */
      misses: number;
    };

export function statusFor(weighing: Weighing): string {
  if (weighing.kind === 'none') return 'Veldu efni, skrifaðu massa og ýttu á Vigta.';
  if (weighing.kind === 'refused') {
    return `Skrifaðu massa í grömmum, til dæmis 10. Vogin tekur mest ${SCALE_MAX_G} g.`;
  }
  const { substance, grams, recorded, misses } = weighing;
  const moles = molesOf(substance, grams);
  if (!readsOneMole(substance, grams)) {
    const lead = `${labGrams(grams)} g af ${substance.nameDative} eru ${scaleMoles(moles)} mól.`;
    const way =
      moles < 1 ? `Það vantar upp á ${ONE_MOLE} mól.` : `Það er meira en ${ONE_MOLE} mól.`;
    const nudge =
      misses >= TRIES_BEFORE_NUDGE ? ` Skoðaðu hvað ${substance.particle.one} vegur í amu.` : '';
    return `${lead} ${way}${nudge}`;
  }
  const lead = `${ONE_MOLE} mól af ${substance.nameDative} vegur ${labGrams(grams)} g, og ${particleClause(substance)}.`;
  return recorded >= MOLES_TO_WEIGH
    ? `${lead} Berðu dálkana á mæliblaðinu saman: eitt mól vegur jafn mörg grömm og ein eind vegur í amu.`
    : `${lead} Það er komið á mæliblaðið. Vigtaðu nú ${ONE_MOLE} mól af öðru efni.`;
}

/** What the bench says once the kanna is through. */
export const KANNA_SUMMARY =
  'Mól er eining fyrir fjölda: 6,022 × 10²³ eindir. Eitt mól af efni vegur jafn mörg grömm og ein eind þess vegur í amu. Sá massi heitir mólmassi efnisins.';
