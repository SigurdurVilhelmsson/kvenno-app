import { formatDecimal } from '@shared/utils';

import {
  AMOUNTS,
  FREE_TEMPERATURES,
  GASES,
  HEAT_READINGS,
  KELVIN_OFFSET,
  START,
  TEMPERATURES,
  VOLUMES,
  celsiusOf,
  constantOf,
  heated,
  pressureOf,
  syringe,
  type Effect,
  type FreeQuantity,
  type RuleId,
} from '../engine/kanna';
import { R } from '../types';

/**
 * The words of Kanna. A part in braces is kept on one line. Every number comes from
 * `engine/kanna.ts`; the words are drafts for Siggi (review queue C70).
 */

/** A pressure to three significant figures, as the gauge is read: `2,46`, `0,615`. */
export const atm = (value: number): string => formatDecimal(value, value >= 0.9995 ? 2 : 3);

/** A number to two significant figures: `0,082`, `7400`. */
export const twoFigures = (value: number): string => {
  const rounded = Number(value.toPrecision(2));
  const decimals = Math.max(0, 1 - Math.floor(Math.log10(rounded)));
  return formatDecimal(rounded, decimals);
};

/** `−73`, with a real minus sign. */
export const celsius = (kelvin: number): string => String(celsiusOf(kelvin)).replace('-', '−');

export const amount = (value: number): string =>
  formatDecimal(value, Number.isInteger(value) ? 0 : 1);

const before = syringe('from');
const after = syringe('to');

export const OPENING_WORDS = {
  setup:
    'Loft er lokað inni í sprautu með þrýstimæli. Stimplinum er þrýst inn þar til rúmmálið hefur helmingast. Hitastigið breytist ekki.',
  question: 'Hvað verður um þrýstinginn?',
  options: [
    { id: 'helmingast', label: 'Hann helmingast' },
    { id: 'stendur', label: 'Hann breytist ekki' },
    { id: 'tvofaldast', label: 'Hann tvöfaldast' },
  ],
  outcome: 'tvofaldast',
  before: 'Fyrir',
  after: 'Eftir',
  explanation: `Sama loft er nú í hálfu rúmmálinu og mælirinn sýnir tvöfaldan þrýsting, {${atm(after.P)} atm} í stað {${atm(before.P)} atm}. Hvað ef rúmmálið stækkar eða ef meira gas er í ílátinu? Það mælir þú næst.`,
};

export const ACTION = 'Lesa af þrýstimælinum';
export const LOG_WORDS = {
  row: 'Mæling',
  caption: 'Mælingar',
  reading: (place: number, p: number) => `Mæling ${place}: {${atm(p)} atm}.`,
  repeat: 'Þessi mæling er þegar á blaðinu. Breyttu stillingunni fyrst.',
};

export const CONTROLS = {
  V: { label: 'Rúmmál', options: VOLUMES.map((V) => ({ value: V, text: `${V} L` })) },
  n: { label: 'Mólfjöldi', options: AMOUNTS.map((n) => ({ value: n, text: `${amount(n)} mól` })) },
  T: { label: 'Hitastig', options: FREE_TEMPERATURES.map((T) => ({ value: T, text: `${T} K` })) },
  heat: {
    label: 'Hitastig, °C',
    options: TEMPERATURES.map((T) => ({ value: T, text: celsius(T) })),
  },
  gas: { label: 'Gas', options: GASES.map((gas) => ({ value: gas, text: gas })) },
};

export const EFFECTS: { id: Effect; label: string }[] = [
  { id: 'tvofaldast', label: 'Tvöfaldast' },
  { id: 'helmingast', label: 'Helmingast' },
  { id: 'stendur', label: 'Breytist ekki' },
];

/** The nouns in the nominative, and what a pair of readings that shows the rule needs. */
const RULE_NOUNS: Record<RuleId, { doubled: string; fixed: string }> = {
  V: { doubled: 'rúmmálið', fixed: 'mólfjöldinn er sá sami' },
  n: { doubled: 'mólfjöldinn', fixed: 'rúmmálið er það sama' },
};
/** Places in the log are counted from 1 on screen. */
const places = ([a, b]: [number, number]): string => `mælingar ${a + 1} og ${b + 1}`;

export const RULES_WORDS = {
  heading: 'Hvað ræður þrýstingnum?',
  body: `Í strokknum er nitur við {${celsius(START.T)} °C}. Stilltu rúmmál og mólfjölda, lestu af mælinum og finndu báðar reglurnar úr mælingunum.`,
  question: (rule: RuleId) => `${rule} tvöfaldast. Hvað gerir P?`,
  missing: (rule: RuleId) =>
    `Vantar tvær mælingar þar sem ${RULE_NOUNS[rule].doubled} tvöfaldast og ${RULE_NOUNS[rule].fixed}.`,
  /** After a reading that completes a pair. */
  compare: (rule: RuleId, pair: [number, number]) =>
    `Milli mælinga ${pair[0] + 1} og ${pair[1] + 1} breyttist aðeins ${RULE_NOUNS[rule].doubled}.`,
  /** After a reading in which both changed, and which completes no pair. */
  both: 'Rúmmál og mólfjöldi breyttust bæði, svo ekki sést hvort réð. Breyttu öðru í einu.',
  contradicted: (pair: [number, number], from: number, to: number) =>
    `Nei, ${places(pair)} segja annað: P fór úr {${atm(from)}} í {${atm(to)} atm}.`,
  held: (pair: [number, number]) => `Já, ${places(pair)} sýna það.`,
  found: 'P og V eru í öfugu hlutfalli. Það er {lögmál Boyles}. P og n eru í beinu hlutfalli.',
};

export const HEAT_WORDS = {
  heading: 'Hvað gerir hitastigið?',
  body: `Nú er rúmmálið fast, {${START.V} L}, og mólfjöldinn líka, {${amount(START.n)} mól}. Lestu af mælinum við þrjú hitastig í viðbót.`,
  left: (done: number) => `Mældu við þrjú hitastig í viðbót (${done}/${HEAT_READINGS}).`,
  graph: 'Þrýstingur á móti hitastigi',
  done: 'Mælingarnar liggja á beinni línu: þrýstingurinn hækkar jafnt með hitastiginu.',
};

export const ZERO_WORDS = {
  setup: 'Framlengdu línuna í huganum til vinstri, í meiri kulda en þú mældir.',
  question: 'Við hvaða hitastig verður þrýstingurinn enginn?',
  options: [
    { id: 'frostmark', label: `Við {0 °C}` },
    { id: 'undir', label: `Langt undir {0 °C}` },
    { id: 'aldrei', label: 'Aldrei, línan sker núllið hvergi' },
  ],
  outcome: 'undir',
  explanation: [
    `Línan sker núllið við {−${KELVIN_OFFSET} °C}. Það er lægsta mögulega hitastig og heitir {alkul}. Gasið verður reyndar að vökva áður, svo síðasti hluti línunnar er framlengdur en ekki mældur.`,
    `Kelvinkvarðinn byrjar þar: {K = °C + ${KELVIN_OFFSET}}. Í kelvinum tvöfaldast þrýstingurinn þegar hitastigið tvöfaldast: {${atm(pressureOf(heated(300)))} atm} við {300 K} og {${atm(pressureOf(heated(600)))} atm} við {600 K}.`,
  ],
};

export const COMBINE_WORDS = {
  setup:
    'Þú hefur fundið þrjár reglur. Þrýstingurinn helmingast þegar rúmmálið tvöfaldast. Hann tvöfaldast þegar mólfjöldinn tvöfaldast og þegar hitastigið í kelvinum tvöfaldast.',
  question: 'Hvaða stæða gefur þá sömu töluna í öllum mælingum?',
  outcome: 'fasti' as const,
  expression: 'Stæða',
  explanation:
    'Þegar V tvöfaldast helmingast P og margfeldið P·V stendur í stað. Þegar n eða T tvöfaldast gerir P það líka og þá breytist hlutfallið ekki ef n og T eru undir brotastrikinu.',
};

/** The quantities in the dative, after `breyta`. */
const FREE_NOUNS: Record<FreeQuantity, string> = {
  gas: 'gasi',
  V: 'rúmmáli',
  n: 'mólfjölda',
  T: 'hitastigi',
};
const listed = (words: string[]): string =>
  words.length < 2
    ? words.join('')
    : `${words.slice(0, -1).join(', ')} og ${words[words.length - 1]}`;

export const FREE_WORDS = {
  heading: 'Getur þú breytt tölunni?',
  body: 'Nú má breyta öllu, líka gasinu. Lestu af mælinum og fylgstu með {P·V / (n·T)} í síðasta dálkinum.',
  left: (rest: FreeQuantity[]) =>
    `Þú átt eftir að breyta ${listed(rest.map((q) => FREE_NOUNS[q]))}.`,
  found: `Alltaf {${twoFigures(constantOf(START))}}, sama hvert gasið er og hvernig strokkurinn er stilltur.`,
  named: `Talan heitir {gasfastinn, R}. Nákvæmara gildi er {${formatDecimal(R, 5)} L·atm/(mól·K)}. Reglurnar þrjár eru þá ein jafna: {PV = nRT}, kjörgaslögmálið.`,
  real: 'Raungas víkur aðeins frá henni, helst við háan þrýsting og lágt hitastig.',
};
