import { formatDecimal } from '@shared/utils';

import { convertTemperature } from './temperature';

/**
 * Tveir kvarðar, the opening of Einingagreining: one amount read on two scales, before a
 * conversion factor is a fraction to be placed. The levels start from the factor; nothing said
 * where its number comes from, or why some pairs of units have none.
 *
 * - The factor is found, not told: the student measures strips of paper in cm and in tommur and
 *   looks for the sum that gives one number for them all.
 * - Tommur and not a power of ten, so the number cannot be guessed. 2,54 cm is the inch by
 *   definition (ch01/m68683).
 * - The thermometer is the pair where the other sum is the constant one: °C and K differ by the
 *   same number everywhere and have no factor (ch01/m68674, m68683).
 *
 * Nothing is counted. Every number on screen is worked out here.
 */

export const KVARDAR_TITLE = 'Tveir kvarðar';
export const KVARDAR_CARD = 'Hvaðan kemur umreikningsstuðull?';

/** A tomma is 2,54 cm exactly. */
export const CM_PER_TOMMA = 2.54;
export const ML_PER_DL = 100;

const two = (n: number) => formatDecimal(Number(n.toFixed(2)), 2);

// --- The strips and the ruler -----------------------------------------------------------------

export type StripId = 'A' | 'B' | 'C' | 'D';

export interface Strip {
  id: StripId;
  tommur: number;
}

/** Cut to whole tommur, so that both readings are exact. */
export const STRIPS: readonly Strip[] = [
  { id: 'A', tommur: 3 },
  { id: 'B', tommur: 8 },
  { id: 'C', tommur: 5 },
  { id: 'D', tommur: 10 },
];

export function strip(id: StripId): Strip {
  return STRIPS.find((one) => one.id === id)!;
}

export const CM_PER_TOMMA_TEXT = two(CM_PER_TOMMA);

export const cmOf = ({ tommur }: Strip) => tommur * CM_PER_TOMMA;
export const cmText = (one: Strip) => two(cmOf(one));
export const tommurText = (one: Strip) => two(one.tommur);

export type SumId = 'mismunur' | 'margfeldi' | 'hlutfall';

/** The sums the student can try on the two readings. One of them gives the same number for all. */
export const SUMS: readonly {
  id: SumId;
  label: string;
  of: (cm: number, tommur: number) => number;
}[] = [
  { id: 'mismunur', label: 'cm − tommur', of: (cm, tommur) => cm - tommur },
  { id: 'margfeldi', label: 'cm × tommur', of: (cm, tommur) => cm * tommur },
  { id: 'hlutfall', label: 'cm / tommur', of: (cm, tommur) => cm / tommur },
];

export const sum = (id: SumId) => SUMS.find((one) => one.id === id)!;
export const sumText = (id: SumId, one: Strip) => two(sum(id).of(cmOf(one), one.tommur));

/** Strips to measure before a sum that holds can be told from one that happens to. */
export const ENOUGH = 3;

/** Whether the sum prints one and the same number for every strip measured. */
export const holds = (id: SumId, measured: readonly StripId[]) =>
  new Set(measured.map((one) => sumText(id, strip(one)))).size === 1;

export const RULER_PAGE = {
  heading: 'Hvað er alltaf eins?',
  body: 'Reglustikan er með tvo kvarða, cm ofan við og tommur neðan við. Mældu að minnsta kosti þrjá borða og finndu reikniaðgerð sem gefur sömu tölu fyrir þá alla.',
  found: [
    'Borðarnir eru mislangir en {cm / tommur} er alltaf {2,54}.',
    '{2,54 cm} og {1 tomma} eru því tvö nöfn á sömu lengd. Hlutfall þeirra heitir umreikningsstuðull og er notað til að skipta um einingu.',
  ],
} as const;

/** The line under the table: what the readings say so far, and never which sum to try. */
export function rulerLine(measured: readonly StripId[], tried: SumId | null): string {
  if (measured.length < ENOUGH) {
    const left = ENOUGH - measured.length;
    return left === 1
      ? 'Mældu einn borða í viðbót.'
      : `Mældu ${left === 2 ? 'tvo' : 'þrjá'} borða í viðbót.`;
  }
  if (tried === null) return 'Prófaðu nú reikniaðgerð á tölunum.';
  return holds(tried, measured)
    ? 'Sama talan fyrir alla borðana.'
    : 'Ekki sama talan fyrir alla borðana.';
}

// --- The thermometer --------------------------------------------------------------------------

/** The two readings the last prediction compares. */
export const WARM = [20, 40] as const;

export const kelvin = (celsius: number) => convertTemperature(celsius, 'C', 'K');
/** Whole kelvin, as the thermometer is read. */
export const kelvinText = (celsius: number) => formatDecimal(Number(kelvin(celsius).toFixed(0)));

/** `K − °C` and `K / °C` at both readings: here the first is the one that holds. */
export const WARM_ROWS = [
  { label: 'K − °C', values: WARM.map((c) => formatDecimal(Number((kelvin(c) - c).toFixed(0)))) },
  {
    label: 'K / °C',
    values: WARM.map((c) => formatDecimal(Number((kelvin(c) / c).toFixed(1)), 1)),
  },
] as const;

// --- The predictions --------------------------------------------------------------------------

/** The water of the first prediction. */
export const GLASS_ML = 250;
export const glassDl = () => formatDecimal(GLASS_ML / ML_PER_DL);

/** The strip the second prediction multiplies. */
export const STRIP_ASKED = strip('C');

export interface ScalePrediction {
  id: 'vatn' | 'studull' | 'hiti';
  setup: string;
  question: string;
  options: readonly { id: string; label: string }[];
  outcome: string;
  explanation: readonly string[];
}

export const FIRST_PREDICTION: ScalePrediction = {
  id: 'vatn',
  setup: `Í mæliglasinu eru {${GLASS_ML} mL} af vatni.`,
  question: 'Sama vatn er nú mælt í dL. Hvernig verður talan?',
  options: [
    { id: 'staerri', label: `Stærri en ${GLASS_ML}` },
    { id: 'eins', label: `Áfram ${GLASS_ML}` },
    { id: 'minni', label: `Minni en ${GLASS_ML}` },
  ],
  outcome: 'minni',
  explanation: [
    `Vatnið er það sama en heitir nú {${glassDl()} dL}. {1 dL} er {${ML_PER_DL} mL}, svo það þarf færri dL en mL í sama magn.`,
    'Stærri eining gefur minni tölu.',
  ],
};

export const LATER_PREDICTIONS: readonly ScalePrediction[] = [
  {
    id: 'studull',
    setup: `Borði ${STRIP_ASKED.id} er {${cmText(STRIP_ASKED)} cm}. Lengdin er margfölduð með umreikningsstuðlinum.`,
    question: 'Hvað verður um lengd borðans?',
    options: [
      { id: 'minnkar', label: 'Hún minnkar' },
      { id: 'eins', label: 'Hún breytist ekki' },
      { id: 'eykst', label: 'Hún eykst' },
    ],
    outcome: 'eins',
    explanation: [
      `Talan verður {${tommurText(STRIP_ASKED)}} en lengdin er sú sama.`,
      '{1 tomma} er jafn löng og {2,54 cm}, svo brotið er jafnt og 1. Margföldun með 1 breytir ekki lengdinni, aðeins einingunni: cm styttast út og tommur standa eftir.',
    ],
  },
  {
    id: 'hiti',
    setup: `Þessi hitamælir er líka með tvo kvarða. Við {${WARM[0]} °C} stendur {${kelvinText(WARM[0])} K}.`,
    question: `Hvað stendur á K-kvarðanum við {${WARM[1]} °C}?`,
    options: [
      { id: 'sami', label: `{${kelvinText(WARM[1])} K}` },
      { id: 'lagt', label: `{${formatDecimal(Number(kelvinText(WARM[0])) + WARM[1])} K}` },
      { id: 'tvofalt', label: `{${formatDecimal(Number(kelvinText(WARM[0])) * 2)} K}` },
    ],
    outcome: 'sami',
    explanation: [
      `Gráðurnar eru jafnstórar á báðum kvörðum. Talan hækkar um ${WARM[1] - WARM[0]} á þeim báðum.`,
      'Núllin standa hins vegar ekki á sama stað: {0 °C} eru {273 K}, eða nákvæmar {273,15 K}. Hér helst mismunurinn óbreyttur en ekki hlutfallið, svo enginn umreikningsstuðull er til. Æfingin Hitastig er um þennan umreikning.',
    ],
  },
];
