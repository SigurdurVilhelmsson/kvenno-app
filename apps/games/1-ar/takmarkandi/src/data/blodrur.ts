import { formatDecimal } from '@shared/utils';

import type { Reaction } from '../types';
import { calculateCorrectAnswer } from '../utils/calculations';
import { solveMassYield } from '../utils/yield';
import { REACTIONS } from './reactions';

/**
 * Þrjár blöðrur, the opening of Takmarkandi hvarfefni: what stops a reaction, seen before it is
 * worked out. Part 1 opens on the rule itself; nothing asked the student first what happens when
 * there is more of one reactant.
 *
 * - Three flasks with the same acid and more magnesium in each: the balloons stop growing.
 * - A flask to set, with C beside it: more magnesium does nothing, more acid does.
 * - The same with molecules, where the reactant there is more of runs out.
 * - The table fyrir, breyting, eftir, run as many times as it can go.
 * - Equal masses, since grams do not tell what runs out either.
 *
 * Nothing is counted. Every number on screen is worked out here, or by the functions the levels
 * themselves use.
 */

export const BLODRUR_TITLE = 'Þrjár blöðrur';
export const BLODRUR_CARD = 'Hvað ræður því hve mikið myndast?';

const reaction = (id: string): Reaction => REACTIONS.find((one) => one.id === id)!;

// --- The flasks -------------------------------------------------------------------------------

/**
 * Mg + 2 HCl → MgCl₂ + H₂. A strip is 0,010 mol of magnesium (0,24 g) and the acid 1,2 M, so
 * 50 mL of it use up three strips. Neither number is on screen: moles and molarity come later in
 * the course, and strips and millilitres are what the student would count here.
 */
const MOL_PER_STRIP = 0.01;
const HCL_PER_STRIP = 2 * MOL_PER_STRIP;
const HCL_PER_ML = 0.0012;
/** One mole of gas at 20 °C and 1 atm, from R = 0,08206 (ch09/m68751), in mL. */
const ML_PER_MOL = 0.08206 * 293.15 * 1000;

export interface Flask {
  strips: number;
  acidMl: number;
}

/** Strips the acid in the flask can use up. */
export const stripsFor = (acidMl: number) => Math.round((acidMl * HCL_PER_ML) / HCL_PER_STRIP);
export const stripsUsed = ({ strips, acidMl }: Flask) => Math.min(strips, stripsFor(acidMl));
export const stripsLeft = (flask: Flask) => flask.strips - stripsUsed(flask);
export const acidLeft = (flask: Flask) => stripsFor(flask.acidMl) > flask.strips;

/** The gas in the balloon, to the nearest 10 mL. */
export const balloonMl = (flask: Flask) =>
  Math.round((stripsUsed(flask) * MOL_PER_STRIP * ML_PER_MOL) / 10) * 10;
export const balloonText = (flask: Flask) => `${balloonMl(flask)} mL`;

export type FlaskId = 'A' | 'B' | 'C';

export const FLASKS: readonly (Flask & { id: FlaskId })[] = [
  { id: 'A', strips: 1, acidMl: 50 },
  { id: 'B', strips: 4, acidMl: 50 },
  { id: 'C', strips: 6, acidMl: 50 },
];

/** The flask the student's own is compared with. */
export const FLASK_C = FLASKS[2];

/** `1 bútur`, `3 bútar`. */
export const stripsText = (n: number) => `${n} ${n === 1 ? 'bútur' : 'bútar'}`;

/** What stands in the flask when the bubbles stop. */
export function leftText(flask: Flask): string {
  const strips = stripsLeft(flask);
  if (strips > 0) return stripsText(strips);
  return acidLeft(flask) ? 'sýra' : 'ekkert';
}

// --- The flask to set -------------------------------------------------------------------------

export const STRIP_CHOICES = [2, 4, 6, 8] as const;
export const ACID_CHOICES = [50, 100, 150] as const;

/** Settings to try before the page has shown anything. */
export const ENOUGH = 3;

export const isC = ({ strips, acidMl }: Flask) =>
  strips === FLASK_C.strips && acidMl === FLASK_C.acidMl;
export const larger = (flask: Flask) => balloonMl(flask) > balloonMl(FLASK_C);

export const FLASK_PAGE = {
  heading: 'Stærri blaðra en í C',
  body: `Þín flaska er í byrjun eins og C: {${stripsText(FLASK_C.strips)}} í {${FLASK_C.acidMl} mL} af sýru. Breyttu henni og fáðu stærri blöðru.`,
  found: [
    'Í C var sýran búin og magnesíum eftir. Þess vegna stækkar blaðran með meiri sýru en ekki með meira magnesíum.',
    'Efnið sem klárast ræður því hve mikið myndast. Það heitir {takmarkandi hvarfefni}. Hitt efnið er í umframmagni: hluti af því verður eftir.',
  ],
} as const;

/** The line under the flasks. It compares the balloons and never says which setting to change. */
export function flaskLine(flask: Flask, tried: number, reached: boolean): string {
  if (isC(flask) && tried === 0) return 'Flöskurnar eru eins.';
  const size = larger(flask)
    ? 'Þín blaðra er stærri en í C.'
    : balloonMl(flask) === balloonMl(FLASK_C)
      ? 'Þín blaðra er jafnstór og í C.'
      : 'Þín blaðra er minni en í C.';
  return reached && tried < ENOUGH ? `${size} Prófaðu fleiri stillingar.` : size;
}

// --- The table --------------------------------------------------------------------------------

/** N₂ + 3 H₂ → 2 NH₃: here the reactant there is less of runs out, unlike the page before. */
export const TABLE_REACTION = reaction('4');
export const TABLE_START = { r1: 2, r2: 9 } as const;
export const RUN_CHOICES = [0, 1, 2, 3] as const;

export interface TableColumn {
  formula: string;
  coeff: number;
  before: number;
  change: number;
  after: number;
}

/** The three columns after the reaction has run `runs` times, though there may not be enough. */
export function tableAfter(runs: number): TableColumn[] {
  const { reactant1, reactant2, products } = TABLE_REACTION;
  const column = (formula: string, coeff: number, before: number, sign: 1 | -1) => ({
    formula,
    coeff,
    before,
    change: sign * coeff * runs,
    after: before + sign * coeff * runs,
  });
  return [
    column(reactant1.formula, reactant1.coeff, TABLE_START.r1, -1),
    column(reactant2.formula, reactant2.coeff, TABLE_START.r2, -1),
    column(products[0].formula, products[0].coeff, 0, 1),
  ];
}

const tableEnd = calculateCorrectAnswer(TABLE_REACTION, TABLE_START.r1, TABLE_START.r2);
export const MOST_RUNS = tableEnd.timesReactionRuns;

/** A signed whole number, with a true minus. */
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

export const equationText = ({ reactant1, reactant2, products }: Reaction) => {
  const term = (coeff: number, formula: string) =>
    `{${coeff === 1 ? formula : `${coeff}${formula}`}}`;
  return [
    `${term(reactant1.coeff, reactant1.formula)} + ${term(reactant2.coeff, reactant2.formula)}`,
    term(products[0].coeff, products[0].formula),
  ].join(' → ');
};

export const TABLE_PAGE = {
  heading: 'Hvenær stöðvast hvarfið?',
  body: `Jafnan er ${equationText(TABLE_REACTION)}. Láttu hvarfið gerast eins oft og hægt er.`,
  found: [
    `${tableEnd.limitingReactant} er búið og hvarfið stöðvast. ${tableEnd.limitingReactant} er takmarkandi hvarfefni og {${tableEnd.excessRemaining} sameindir} af ${tableEnd.excessReactant} verða eftir.`,
    'Breytingin er alltaf stuðullinn margfaldaður með fjölda skipta.',
  ],
} as const;

/** The line under the table: whether it can go on, and never how many times it can. */
export function tableLine(runs: number): string {
  if (runs === 0) return 'Hvarfið er ekki byrjað.';
  const [first, second] = tableAfter(runs);
  const short = [first, second].find(({ after }) => after < 0);
  if (short) {
    const missing = -short.after;
    return `Ekki hægt: það þarf {${short.before - short.after} sameindir} af ${short.formula} en aðeins ${short.before} eru til, svo ${missing === 1 ? 'eina' : missing} vantar.`;
  }
  return runs === MOST_RUNS
    ? `${tableEnd.limitingReactant} er búið.`
    : 'Bæði hvarfefnin eru enn til.';
}

// --- The predictions --------------------------------------------------------------------------

/** 2 H₂ + O₂ → 2 H₂O, in molecules and then in grams. */
export const WATER = reaction('1');
export const WATER_START = { r1: 6, r2: 4 } as const;
export const waterEnd = calculateCorrectAnswer(WATER, WATER_START.r1, WATER_START.r2);
export const waterMade = waterEnd.productsFormed[WATER.products[0].formula];

/** The same number of grams of each. */
export const GRAMS = 10;
const massEnd = solveMassYield(WATER, GRAMS, GRAMS, 0);
const twoFigures = (n: number) => {
  const text = n.toPrecision(2);
  return formatDecimal(Number(text), text.split('.')[1]?.length);
};
export const GRAMS_LEFT = {
  vetni: massEnd.excessLeftGrams,
  surefni: 0,
  vatn: massEnd.theoreticalGrams,
};
export const gramsText = (n: number) =>
  `${formatDecimal(Number(n.toFixed(1)), Number.isInteger(n) ? 0 : 1)} g`;

export interface BalloonPrediction {
  id: 'blodrur' | 'sameindir' | 'gromm';
  setup: string;
  question: string;
  options: readonly { id: string; label: string }[];
  outcome: string;
  explanation: readonly string[];
}

export const FLASK_PREDICTION: BalloonPrediction = {
  id: 'blodrur',
  setup: `Jafnstórir bútar af magnesíum detta úr blöðrunum í saltsýru, {${FLASK_C.acidMl} mL} í hverri flösku. Vetni myndast og blöðrurnar blásast upp.`,
  question: 'Hvernig verða blöðrurnar?',
  options: [
    { id: 'c', label: 'C verður stærst' },
    { id: 'bc', label: 'B og C verða jafnstórar' },
    { id: 'allar', label: 'Allar verða jafnstórar' },
  ],
  outcome: 'bc',
  explanation: [
    'Í A kláraðist magnesíumið. Í B og C kláraðist sýran, og þá hætti vetni að myndast þótt magnesíum væri eftir.',
    'Sýran var jafn mikil í B og C og því myndaðist jafn mikið vetni.',
  ],
};

export const MOLECULE_PREDICTION: BalloonPrediction = {
  id: 'sameindir',
  setup: `Jafnan er ${equationText(WATER)}. Í ílátinu eru {${WATER_START.r1} sameindir} af H₂ og ${WATER_START.r2} af O₂.`,
  question: 'Hvort hvarfefnið klárast fyrst?',
  options: [
    { id: 'H₂', label: 'H₂' },
    { id: 'O₂', label: 'O₂' },
    { id: 'baedi', label: 'Bæði klárast samtímis' },
  ],
  outcome: waterEnd.limitingReactant,
  explanation: [
    `Í hvert skipti sem hvarfið gerist eyðast tvær sameindir af H₂ og ein af O₂. H₂ dugar því í ${waterEnd.timesFromR1} skipti en O₂ í ${waterEnd.timesFromR2}.`,
    'H₂ klárast fyrst þótt fleiri sameindir séu af því. Fjöldinn einn ræður ekki, stuðlarnir í jöfnunni skipta líka máli.',
  ],
};

export const GRAM_PREDICTION: BalloonPrediction = {
  id: 'gromm',
  setup: `Sama hvarf, ${equationText(WATER)}. Nú eru {${GRAMS} g} af vetni og {${GRAMS} g} af súrefni.`,
  question: 'Hvort hvarfefnið klárast fyrst?',
  options: [
    { id: 'H₂', label: 'Vetnið' },
    { id: 'O₂', label: 'Súrefnið' },
    { id: 'baedi', label: 'Bæði klárast samtímis' },
  ],
  outcome: massEnd.limitingFormula,
  explanation: [
    `{${GRAMS} g} af vetni eru {${twoFigures(massEnd.molesR1)} mól} en {${GRAMS} g} af súrefni aðeins {${twoFigures(massEnd.molesR2)} mól}, því sameindir súrefnis eru miklu þyngri.`,
    'Grömmin segja ekki til um hvað klárast. Til þess þarf mólin og stuðlana í jöfnunni.',
  ],
};

export const PREDICTIONS = [FLASK_PREDICTION, MOLECULE_PREDICTION, GRAM_PREDICTION] as const;
