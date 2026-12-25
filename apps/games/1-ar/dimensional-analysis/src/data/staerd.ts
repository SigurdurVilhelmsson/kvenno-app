import { formatDecimal } from '@shared/utils';

import { CM_PER_TOMMA } from './kvardar';

/**
 * Stærri eða minni tala?: a counted practice in judging an answer before it is worked out. A
 * factor turned upside down gives a number that cannot be true (a man 0,018 cm tall), and a
 * student who has judged the size first sees it. The levels never ask for that judgement.
 *
 * Each item is one everyday measurement and four numbers for it, all of them derived: the right
 * one, the one with the factor upside down, and the same two for a factor of the wrong size. So
 * a wrong pick says which of the two judgements went wrong, the direction or the size.
 */

export const STAERD_TITLE = 'Stærri eða minni tala?';
export const STAERD_CARD = 'Hvaða svar getur staðist, áður en þú reiknar?';

export interface SizeItem {
  id: string;
  /** What was measured, with the value and unit in braces. */
  text: (value: string) => string;
  value: number;
  /** Decimals the value is written with, where it is not written as short as it goes. */
  decimals?: number;
  from: string;
  to: string;
  /** The unit asked for in the dative and in the singular, where it is a word and not a sign. */
  toIn?: string;
  toOne?: string;
  /** How many of the smaller unit are in one of the larger. */
  perLarger: number;
  /** The same count got wrong, as students get it wrong. */
  mistaken: number;
  /** Whether the unit asked for is smaller than the one given, larger, or the same size. */
  toIs: 'smaller' | 'larger' | 'same';
}

export const SIZE_ITEMS: readonly SizeItem[] = [
  {
    id: 'haed',
    text: (value) => `Maður er {${value}} á hæð.`,
    value: 1.8,
    decimals: 2,
    from: 'm',
    to: 'cm',
    perLarger: 100,
    mistaken: 10,
    toIs: 'smaller',
  },
  {
    id: 'mjolk',
    text: (value) => `Í glasi eru {${value}} af mjólk.`,
    value: 250,
    from: 'mL',
    to: 'L',
    perLarger: 1000,
    mistaken: 100,
    toIs: 'larger',
  },
  {
    id: 'egg',
    text: (value) => `Egg er soðið í {${value}}.`,
    value: 8,
    from: 'mín',
    to: 's',
    perLarger: 60,
    mistaken: 100,
    toIs: 'smaller',
  },
  {
    id: 'sykur',
    text: (value) => `Í poka eru {${value}} af sykri.`,
    value: 2,
    from: 'kg',
    to: 'g',
    perLarger: 1000,
    mistaken: 100,
    toIs: 'smaller',
  },
  {
    id: 'hlaup',
    text: (value) => `Hlaupari hleypur {${value}}.`,
    value: 800,
    from: 'm',
    to: 'km',
    perLarger: 1000,
    mistaken: 100,
    toIs: 'larger',
  },
  {
    id: 'mynd',
    text: (value) => `Bíómynd er {${value}} löng.`,
    value: 90,
    from: 'mín',
    to: 'klst',
    perLarger: 60,
    mistaken: 100,
    toIs: 'larger',
  },
  {
    id: 'skjar',
    text: (value) => `Skjár er {${value}} breiður.`,
    value: 50,
    from: 'cm',
    to: 'tommur',
    toIn: 'tommum',
    toOne: 'tomma',
    perLarger: CM_PER_TOMMA,
    mistaken: 25.4,
    toIs: 'larger',
  },
  {
    id: 'kubbur',
    text: (value) => `Kubbur er {${value}} að rúmmáli.`,
    value: 8,
    from: 'cm³',
    to: 'mL',
    perLarger: 1,
    mistaken: 1000,
    toIs: 'same',
  },
];

export type Slip = 'direction' | 'size';

export interface SizeOption {
  id: string;
  value: number;
  /** What a student who picks it got wrong; `null` on the right one. */
  slip: Slip | null;
}

const NBSP = '\u00a0';

/** Three figures are enough to judge a size by, and thousands are set apart by a space. */
export function sizeText(value: number): string {
  const rounded = Number(value.toPrecision(3));
  if (rounded < 10_000) return formatDecimal(rounded);
  return String(rounded).replace(/\B(?=(\d{3})+$)/g, NBSP);
}

const converted = ({ value, toIs }: SizeItem, perLarger: number, upsideDown: boolean) =>
  (toIs === 'larger') === upsideDown ? value * perLarger : value / perLarger;

export const answerOf = (item: SizeItem) => converted(item, item.perLarger, false);

/** The numbers to choose from, smallest first: the order says nothing of which is right. */
export function sizeOptions(item: SizeItem): SizeOption[] {
  const every: Omit<SizeOption, 'id'>[] = [
    { value: answerOf(item), slip: null },
    { value: converted(item, item.perLarger, true), slip: 'direction' },
    // Units of one size have no right direction to get the size wrong in.
    {
      value: converted(item, item.mistaken, false),
      slip: item.toIs === 'same' ? 'direction' : 'size',
    },
    { value: converted(item, item.mistaken, true), slip: 'direction' },
  ];
  return every
    .filter(({ value }, place) => every.findIndex((one) => one.value === value) === place)
    .sort((a, b) => a.value - b.value)
    .map((one) => ({ ...one, id: `svar-${sizeText(one.value)}` }));
}

const oneOf = ({ to, toOne }: SizeItem) => toOne ?? to;

export const givenText = ({ value, decimals, from }: SizeItem) =>
  `${formatDecimal(value, decimals)} ${from}`;
export const questionOf = ({ to, toIn }: SizeItem) => `Hvað er það í ${toIn ?? to}?`;
export const optionText = (item: SizeItem, value: number) => `${sizeText(value)} ${item.to}`;

/** What a first wrong try is told: which judgement to make again, and not how it comes out. */
export function slipText(item: SizeItem, slip: Slip): string {
  if (item.toIs === 'same') return `Hvort er stærra, {1 ${item.from}} eða {1 ${item.to}}?`;
  if (slip === 'direction') {
    const than = item.toIs === 'smaller' ? 'minni' : 'stærri';
    return `Einingin ${oneOf(item)} er ${than} en ${item.from}. Á talan þá að stækka eða minnka?`;
  }
  const [larger, smaller] =
    item.toIs === 'smaller' ? [item.from, item.to] : [oneOf(item), item.from];
  return `Áttin er rétt en stærðin passar ekki. Hvað er {1 ${larger}} í ${smaller}?`;
}

/** Why the right number is the right size. */
export function whyText(item: SizeItem): string {
  if (item.toIs === 'same')
    return `{1 ${item.from}} og {1 ${item.to}} eru sama rúmmál, svo talan breytist ekki.`;
  const [than, does] = item.toIs === 'smaller' ? ['minni', 'stækkar'] : ['stærri', 'minnkar'];
  return `Einingin ${oneOf(item)} er ${than} en ${item.from}, svo talan ${does}.`;
}

/** The factor the right way up, and what it gives. */
export function workingText(item: SizeItem): string {
  const count = formatDecimal(item.perLarger);
  const factor =
    item.toIs === 'larger'
      ? `1 ${oneOf(item)} / ${count} ${item.from}`
      : `${count} ${item.to} / 1 ${item.from}`;
  return `{${givenText(item)} × (${factor})} {= ${optionText(item, answerOf(item))}}`;
}

export const TEACH = {
  heading: 'Áður en þú reiknar',
  why: 'Umreikningsstuðull sem snýr öfugt gefur líka tölu. Ef þú veist fyrir fram hvort talan á að stækka eða minnka sérðu strax að hún getur ekki staðist.',
  rules: [
    {
      question: 'Hvor einingin er stærri?',
      answer: 'Stærri eining gefur minni tölu og minni eining stærri tölu.',
    },
    {
      question: 'Hversu miklu munar?',
      answer: 'Hugsaðu um hversu margar litlar einingar komast fyrir í einni stórri.',
    },
  ],
  exampleHeading: 'Dæmi',
  example:
    'Borð er {2 m} á lengd. Einingin cm er minni en m, svo talan á að stækka, og í {1 m} eru {100 cm}. Borðið getur verið {200 cm} en ekki {0,02 cm}.',
} as const;

export const PICK = 'Veldu töluna sem getur staðist, án þess að reikna.';
