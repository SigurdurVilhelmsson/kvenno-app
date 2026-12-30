/**
 * Flæðiritið: the route before the numbers. A station is a unit of one substance and a leg is one
 * ratio. The equation's ratio joins the two substances mole to mole, or particle to particle, since
 * a coefficient counts both, and never gram to gram.
 *
 * Which stations a ratio joins is worked out here from their places on the map, so no route is
 * stored: a journey says where it starts and ends. Every mass is worked out from the atomic
 * masses, and petrol is taken as isooctane, 0,692 g/mL, as the book's chapter 5 does (m68727).
 */

import { formatDecimal, formatScientific, molarMassOf } from '@shared/utils';

import type { RatioKind } from '../engine/units';
import { KIND_LABELS } from './ratios';

/** The section's name, on its menu card and in its bar. */
export const LEIDAKORT_TITLE = 'Flæðiritið';

/** The rows of the map, top to bottom. */
export const ROWS = ['mL', 'g', 'mól', 'eindir'] as const;
const MOLE_ROW = ROWS.indexOf('mól');

export interface Station {
  /** 0 for the substance on the left, where every journey starts, 1 for the one on the right. */
  side: 0 | 1;
  row: number;
}

interface Substance {
  formula: string;
  /** What its particles are called, and the same in the dative, after `breytir`. */
  particle: string;
  particleDative: string;
  /** Which side of the equation it is on; the map colours its column by it. */
  role: 'hvarfefni' | 'myndefni';
}

const MOLECULES = { particle: 'sameindir', particleDative: 'sameindum' };

export interface Journey {
  id: string;
  equation: string;
  heading: string;
  body: string;
  substances: readonly [Substance, Substance];
  from: Station;
  to: Station;
  /** What each ratio is worth, for the first map, which shows amounts: `side-row`, or `across`. */
  legValues?: Readonly<Record<string, string>>;
  /** Whether the legs are drawn before they are travelled. */
  legsShown: boolean;
  found: readonly string[];
}

export const sameStation = (a: Station, b: Station) => a.side === b.side && a.row === b.row;

/** The ratio that turns each row into the one under it. */
const DOWN: readonly RatioKind[] = ['edlismassi', 'molmassi', 'avogadro'];

/** The ratio that joins two stations, or `null` where no single ratio does. */
export function legBetween(a: Station, b: Station): RatioKind | null {
  if (a.side !== b.side) return a.row === b.row && a.row >= MOLE_ROW ? 'jafna' : null;
  return Math.abs(a.row - b.row) === 1 ? DOWN[Math.min(a.row, b.row)] : null;
}

export const legName = (kind: RatioKind) => KIND_LABELS[kind];

export const unitAt = ({ substances }: Journey, { side, row }: Station) =>
  ROWS[row] === 'eindir' ? substances[side].particle : ROWS[row];

const unitDative = (journey: Journey, station: Station) => {
  const unit = ROWS[station.row];
  if (unit === 'mól') return 'mólum';
  return unit === 'eindir' ? journey.substances[station.side].particleDative : unit;
};

/** `g af Al`, kept on one line. */
const withSubstance = (unit: string, { substances }: Journey, { side }: Station) =>
  `{${unit} af ${substances[side].formula}}`;

/** Where a journey stands before its first step. */
export const startLine = (journey: Journey) =>
  `Leiðin byrjar á ${withSubstance(unitDative(journey, journey.from), journey, journey.from)}. Ýttu á næstu stöð.`;

/** What the student's step came to: the ratio it uses, or why no single ratio makes it. */
export function stepLine(journey: Journey, from: Station, to: Station): string {
  const leg = legBetween(from, to);
  const start = withSubstance(unitDative(journey, from), journey, from);
  const end = withSubstance(unitAt(journey, to), journey, to);
  if (leg) {
    const value =
      journey.legValues?.[
        leg === 'jafna' ? 'across' : `${from.side}-${Math.min(from.row, to.row)}`
      ];
    const name = leg === 'jafna' ? 'Hlutfallið úr jöfnunni' : legName(leg);
    return `${name}${value ? `, {${value}},` : ''} breytir ${start} í ${end}.`;
  }
  const no = `Ekkert eitt hlutfall breytir ${start} í ${end}.`;
  if (from.side === to.side) return `${no} Það er stöð á milli.`;
  return from.row >= MOLE_ROW && to.row >= MOLE_ROW
    ? `${no} Stuðlarnir bera saman mól og mól eða eindir og eindir.`
    : `${no} Stuðlarnir í jöfnunni telja mól og eindir (atóm, sameindir eða formúlueiningar), hvorki grömm né millilítra.`;
}

/**
 * The route after a press on `to` and what to say of it: one station longer where a ratio leads
 * there, cut back where the station is on the route already, and unchanged where no ratio does.
 */
export function visit(
  journey: Journey,
  route: readonly Station[],
  to: Station
): { route: readonly Station[]; line: string } {
  const place = route.findIndex((station) => sameStation(station, to));
  if (place >= 0) {
    return {
      route: route.slice(0, place + 1),
      line: place === 0 ? startLine(journey) : stepLine(journey, route[place - 1], to),
    };
  }
  const here = route[route.length - 1];
  return {
    route: legBetween(here, to) ? [...route, to] : route,
    line: stepLine(journey, here, to),
  };
}

/* ------------------------------------------------------------------ a litre of petrol */

const AVOGADRO = 6.022e23;
const PETROL = { formula: 'C₈H₁₈', density: 0.692, ml: 1000 };
/** 2C₈H₁₈ + 25O₂ → 16CO₂ + 18H₂O */
const CO2_PER_PETROL = 16 / 2;

const petrolGrams = PETROL.ml * PETROL.density;
const petrolMoles = petrolGrams / molarMassOf(PETROL.formula);
const co2Moles = petrolMoles * CO2_PER_PETROL;
const co2Grams = co2Moles * molarMassOf('CO₂');
const carbonGrams = co2Moles * molarMassOf('C');
export const petrol = { petrolGrams, petrolMoles, co2Moles, co2Grams, carbonGrams };

/** Three significant figures, as the data has. */
const three = (value: number) => {
  const decimals = Math.max(0, 2 - Math.floor(Math.log10(value)));
  const step = 10 ** (Math.floor(Math.log10(value)) - 2);
  return formatDecimal(Math.round(value / step) * step, decimals);
};
const kg = (grams: number) => `${three(grams / 1000)} kg`;

/** How much there is at each station on the way, for the first map, which shows amounts. */
const PETROL_AMOUNTS: readonly { station: Station; amount: string }[] = [
  { station: { side: 0, row: 0 }, amount: `${PETROL.ml}` },
  { station: { side: 0, row: 1 }, amount: three(petrolGrams) },
  { station: { side: 0, row: 2 }, amount: three(petrolMoles) },
  { station: { side: 0, row: 3 }, amount: formatScientific(petrolMoles * AVOGADRO, 3) },
  { station: { side: 1, row: 3 }, amount: formatScientific(co2Moles * AVOGADRO, 3) },
  { station: { side: 1, row: 2 }, amount: three(co2Moles) },
  { station: { side: 1, row: 1 }, amount: three(co2Grams) },
];
/** What each of its ratios is worth, by the row above it. CO₂ is a gas, so mL to g is left out. */
const PETROL_RATIOS: Journey['legValues'] = {
  '0-0': `${formatDecimal(PETROL.density, 3)} g/mL`,
  '0-1': `${formatDecimal(molarMassOf(PETROL.formula), 2)} g/mól`,
  '1-1': `${formatDecimal(molarMassOf('CO₂'), 2)} g/mól`,
  across: '16 CO₂ á móti 2 C₈H₁₈',
};
export const amountAt = (journey: Journey, station: Station): string | null =>
  journey.id === 'bensin'
    ? (PETROL_AMOUNTS.find((entry) => sameStation(entry.station, station))?.amount ?? null)
    : null;

/* ------------------------------------------------------------------ the journeys */

const ALUMINIUM_EQUATION = '4Al + 3O₂ → 2Al₂O₃';

export const JOURNEYS: readonly Journey[] = [
  {
    id: 'bensin',
    equation: '2C₈H₁₈ + 25O₂ → 16CO₂ + 18H₂O',
    heading: 'Frá bensíni að koldíoxíði',
    body: 'Hver reitur er stöð: eining af öðru hvoru efninu. Strik milli stöðva er hlutfall sem breytir annarri í hina. Ýttu á eina stöð í einu, frá {mL af C₈H₁₈} til {g af CO₂}.',
    substances: [
      { formula: 'C₈H₁₈', role: 'hvarfefni', ...MOLECULES },
      { formula: 'CO₂', role: 'myndefni', ...MOLECULES },
    ],
    from: { side: 0, row: 0 },
    to: { side: 1, row: 1 },
    legValues: PETROL_RATIOS,
    legsShown: true,
    found: [
      'Stysta leiðin er fjögur hlutföll: eðlismassi, mólmassi, hlutfallið úr jöfnunni og aftur mólmassi.',
      'Milli efnanna liggja aðeins strik frá mólum í mól og frá sameindum í sameindir. Stuðlarnir í jöfnunni telja einmitt mól og sameindir.',
    ],
  },
  {
    id: 'al',
    equation: ALUMINIUM_EQUATION,
    heading: 'Frá áli að áloxíði',
    body: 'Nú vantar strikin. Strik birtist þegar þú ýtir á stöð sem eitt hlutfall nær til. Áloxíð er úr jónum, svo {Al₂O₃} er formúlueining en ekki sameind. Finndu leiðina frá {g af Al} til {g af Al₂O₃}.',
    substances: [
      { formula: 'Al', role: 'hvarfefni', particle: 'atóm', particleDative: 'atómum' },
      {
        formula: 'Al₂O₃',
        role: 'myndefni',
        particle: 'formúlueiningar',
        particleDative: 'formúlueiningum',
      },
    ],
    from: { side: 0, row: 1 },
    to: { side: 1, row: 1 },
    legsShown: false,
    found: [
      'Stysta leiðin er þrjú hlutföll: mólmassi áls, hlutfallið úr jöfnunni og mólmassi áloxíðs.',
      'Úr grömmum af einu efni í grömm af öðru liggur leiðin alltaf um mól beggja efnanna.',
    ],
  },
  {
    id: 'metan',
    equation: 'CH₄ + 2O₂ → CO₂ + 2H₂O',
    heading: 'Frá myndefni að hvarfefni',
    body: 'Metan brann og fjöldi {CO₂}-sameinda er þekktur. Finndu leiðina frá {sameindum af CO₂} til {g af CH₄}.',
    substances: [
      { formula: 'CO₂', role: 'myndefni', ...MOLECULES },
      { formula: 'CH₄', role: 'hvarfefni', ...MOLECULES },
    ],
    from: { side: 0, row: 3 },
    to: { side: 1, row: 1 },
    legsShown: false,
    found: [
      'Stysta leiðin er þrjú hlutföll: tala Avogadros, hlutfallið úr jöfnunni og mólmassi metans. Tvö þau fyrstu mega skipta um sæti.',
      'Flæðiritið gildir í báðar áttir, því hverju hlutfalli má snúa við.',
    ],
  },
  {
    id: 'vatn',
    equation: '2H₂ + O₂ → 2H₂O',
    heading: 'Frá massa að rúmmáli',
    body: 'Vetni brennur og verður að vatni, sem er mælt í mæliglasi. Finndu leiðina frá {g af H₂} til {mL af H₂O}.',
    substances: [
      { formula: 'H₂', role: 'hvarfefni', ...MOLECULES },
      { formula: 'H₂O', role: 'myndefni', ...MOLECULES },
    ],
    from: { side: 0, row: 1 },
    to: { side: 1, row: 0 },
    legsShown: false,
    found: [
      'Stysta leiðin er fjögur hlutföll: mólmassi vetnis, hlutfallið úr jöfnunni, mólmassi vatns og eðlismassi vatns.',
      'Svona má byrja á hverju dæmi: finna leiðina fyrst og setja tölurnar inn á eftir.',
    ],
  },
];

/* ------------------------------------------------------------------ the two predictions */

export interface MassPicture {
  start: { name: string; grams: number; label: string };
  /** What the product is made of: what was there before, and the oxygen that joined it. */
  end: { name: string; label: string; parts: readonly { name: string; grams: number }[] };
}

export interface RoutePrediction {
  id: 'bensin-spa' | 'al-spa';
  setup: string;
  question: string;
  options: readonly { id: string; label: string }[];
  outcome: string;
  explanation: readonly string[];
  picture: MassPicture;
}

export const PETROL_PREDICTION: RoutePrediction = {
  id: 'bensin-spa',
  setup: `Bíll brennir {1,00 L} af bensíni. Bensínið vegur {${kg(petrolGrams)}}.`,
  question: 'Hvað vegur koldíoxíðið sem myndast við brunann?',
  options: [
    { id: 'minna', label: `Minna en ${kg(petrolGrams)}` },
    { id: 'jafnt', label: `Jafnmikið, ${kg(petrolGrams)}` },
    { id: 'meira', label: `Meira en ${kg(petrolGrams)}` },
  ],
  outcome: 'meira',
  explanation: [
    `Það vegur {${kg(co2Grams)}}, um þrefalt meira en bensínið. Kolefnið úr bensíninu, {${kg(carbonGrams)}}, binst {${kg(co2Grams - carbonGrams)}} af súrefni úr loftinu.`,
    'Hér er reiknað með að bensín sé ísóoktan, {C₈H₁₈}. Næsta síða sýnir leiðina frá rúmmáli bensínsins að massa koldíoxíðsins.',
  ],
  picture: {
    start: { name: 'Bensín', grams: petrolGrams, label: kg(petrolGrams) },
    end: {
      name: 'Koldíoxíð',
      label: kg(co2Grams),
      parts: [
        { name: 'C', grams: carbonGrams },
        { name: 'O', grams: co2Grams - carbonGrams },
      ],
    },
  },
};

const AL_GRAMS = 4;
const alMoles = AL_GRAMS / molarMassOf('Al');
/** 4 Al to 2 Al₂O₃. */
export const oxideGrams = alMoles * (2 / 4) * molarMassOf('Al₂O₃');

export const COEFFICIENT_PREDICTION: RoutePrediction = {
  id: 'al-spa',
  setup: `Í jöfnunni {${ALUMINIUM_EQUATION}} er stuðull áls 4 og stuðull áloxíðs 2. Þú brennir {${formatDecimal(AL_GRAMS, 1)} g} af áli.`,
  question: 'Hvað vegur áloxíðið sem verður til?',
  options: [
    { id: 'meira', label: `Meira en ${formatDecimal(AL_GRAMS, 1)} g` },
    { id: 'jafnt', label: `${formatDecimal(AL_GRAMS, 1)} g` },
    { id: 'helmingur', label: `${formatDecimal(AL_GRAMS / 2, 1)} g` },
  ],
  outcome: 'meira',
  explanation: [
    `Það vegur {${formatDecimal(oxideGrams, 1)} g}. Stuðlarnir segja að 4 mól af áli verði að 2 mólum af áloxíði. Þeir segja ekkert um grömm.`,
    `Mól af áloxíði vegur {${formatDecimal(molarMassOf('Al₂O₃'), 2)} g} en mól af áli {${formatDecimal(molarMassOf('Al'), 2)} g}. Þess vegna liggur leiðin um mól og mólmassa beggja efnanna.`,
  ],
  picture: {
    start: { name: 'Ál', grams: AL_GRAMS, label: `${formatDecimal(AL_GRAMS, 1)} g` },
    end: {
      name: 'Áloxíð',
      label: `${formatDecimal(oxideGrams, 1)} g`,
      parts: [
        { name: 'Al', grams: AL_GRAMS },
        { name: 'O', grams: oxideGrams - AL_GRAMS },
      ],
    },
  },
};

/** The pages in the order they are met. */
export const PAGES: readonly (RoutePrediction | Journey)[] = [
  PETROL_PREDICTION,
  JOURNEYS[0],
  JOURNEYS[1],
  COEFFICIENT_PREDICTION,
  JOURNEYS[2],
  JOURNEYS[3],
];
