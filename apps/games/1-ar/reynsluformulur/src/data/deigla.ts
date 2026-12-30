import { formatDecimal } from '@shared/utils';
import { rounded } from '@shared/utils/labNumbers';

import { deriveEmpirical, percentComposition } from '../engine/empirical';
import { ATOMIC_MASSES } from './elements';

/**
 * The first four pages of Kanna: a formula found with a balance. Magnesium is burnt in a crucible,
 * and from two weighings come the masses of both elements in the white powder, the same in every
 * strip, and then the number of atoms, one to one.
 *
 * - Does it weigh more or less after it has burnt? The book asks it too (ch01/m68667).
 * - Heated and weighed until the mass stops changing.
 * - A longer strip: the ratio of the masses holds, not the difference between them.
 * - 60 % and 40 % by mass, and still as many atoms of each.
 *
 * The page the phase had before, `Massi er ekki fjöldi`, follows with the compounds. Nothing is
 * counted. The masses of the crucible and the strips are invented, and so is how much burns in
 * each heating; every other number is worked out from the atomic masses.
 */

const MG = ATOMIC_MASSES.Mg!;
const O = ATOMIC_MASSES.O!;

export const CRUCIBLE_G = 31.482;
/** A hundredth of a mole of magnesium, about 25 cm of ribbon. */
export const STRIP_G = 0.243;

/** The oxygen a strip takes up once all of it has burnt to MgO. */
export const oxygenFor = (magnesium: number) => (magnesium / MG) * O;

/** A mass as this balance prints it. */
export const grams = (mass: number) => formatDecimal(mass, 3);
const printed = (mass: number) => rounded(mass, 3);

// --- The crucible -----------------------------------------------------------------------------

/** How much of the strip has burnt after each heating. After the third there is none left. */
const BURNT = [0, 0.7, 0.94, 1, 1, 1] as const;
export const MOST_HEATINGS = BURNT.length - 1;
/** Kanna's first page is the first heating, so the second page opens after it. */
export const FIRST_HEATING = 1;

export const burntAfter = (heatings: number) => BURNT[heatings];

/** What the balance shows with crucible, lid and what is in it, after so many heatings. */
export const readingAfter = (heatings: number) =>
  printed(CRUCIBLE_G + STRIP_G + burntAfter(heatings) * oxygenFor(STRIP_G));

/** The last heating changed nothing, so the magnesium has all burnt. */
export const isConstant = (heatings: number) =>
  heatings > 0 && readingAfter(heatings) === readingAfter(heatings - 1);

/** What the crucible gained from the strip alone to the last weighing. */
export const gainAfter = (heatings: number) => printed(readingAfter(heatings) - readingAfter(0));

export interface WeighingRow {
  id: string;
  label: string;
  mass: string;
}

/** The weighings so far: the empty crucible, the strip in it, and one after each heating. */
export function weighings(heatings: number): WeighingRow[] {
  return [
    { id: 'tom', label: 'Tóm deigla með loki', mass: grams(CRUCIBLE_G) },
    { id: 'magnesium', label: 'Með magnesíum', mass: grams(readingAfter(0)) },
    ...Array.from({ length: heatings }, (_, i) => ({
      id: `hitun-${i + 1}`,
      label: `Eftir ${i + 1}. hitun`,
      mass: grams(readingAfter(i + 1)),
    })),
  ];
}

export const CRUCIBLE_PAGE = {
  heading: 'Er allt magnesíumið brunnið?',
  body: 'Hitaðu deigluna og vigtaðu hana aftur, eins oft og þarf. Hættu þegar þú telur að allt magnesíumið sé brunnið.',
  heat: 'Hita aftur',
  stop: 'Hætta að hita',
} as const;

export const weighingLine = (heatings: number) =>
  `Eftir ${heatings}. hitun sýnir vogin {${grams(readingAfter(heatings))} g}.`;
/** For a student who stops while the mass is still rising. */
export const STILL_RISING = 'Massinn jókst við síðustu hitun. Er þá allt brunnið?';

/** What the two subtractions give once the mass stands still. */
export function crucibleFound(heatings: number): string[] {
  const [empty, before, after] = [CRUCIBLE_G, readingAfter(0), readingAfter(heatings)];
  return [
    'Massinn breytist ekki lengur þótt hitað sé aftur. Allt magnesíumið er brunnið.',
    `Magnesíum: {${grams(before)} − ${grams(empty)} =} {${grams(before - empty)} g}`,
    `Súrefni: {${grams(after)} − ${grams(before)} =} {${grams(after - before)} g}`,
  ];
}

// --- The longer strip -------------------------------------------------------------------------

export interface Strip {
  magnesium: number;
  oxygen: number;
}

const strip = (magnesium: number): Strip => ({
  magnesium,
  oxygen: printed(oxygenFor(magnesium)),
});

export const SHORT = strip(STRIP_G);
export const LONG = strip(2 * STRIP_G);
/** One between the two, on the table once the long one has burnt. */
export const MIDDLE = strip(printed(1.5 * STRIP_G));

/** Grams of oxygen on each gram of magnesium: the same whatever the strip weighs. */
export const perGram = ({ magnesium, oxygen }: Strip) => formatDecimal(oxygen / magnesium, 2);

// --- The predictions --------------------------------------------------------------------------

export interface CruciblePrediction {
  id: 'bruni' | 'lengri' | 'fjoldi';
  setup: string;
  question: string;
  options: readonly { id: string; label: string }[];
  outcome: string;
  explanation: readonly string[];
}

export const BURNING: CruciblePrediction = {
  id: 'bruni',
  setup:
    'Deigla er postulínsskál með loki. Bútur af magnesíumborða er hitaður í henni með lokið á og brennur og verður að hvítu dufti.',
  question: 'Hvað sýnir vogin þegar deiglan er vigtuð aftur?',
  options: [
    { id: 'minna', label: 'Minni massa en áður' },
    { id: 'sama', label: 'Sama massa og áður' },
    { id: 'meira', label: 'Meiri massa en áður' },
  ],
  outcome: 'meira',
  explanation: [
    `Massinn jókst um {${grams(gainAfter(FIRST_HEATING))} g}. Magnesíumið tók til sín súrefni úr loftinu og súrefnið vegur líka.`,
    'Viður léttist þegar hann brennur af því að koldíoxíðið og vatnsgufan rjúka burt. Hér verður myndefnið eftir í deiglunni.',
  ],
};

export const LONGER: CruciblePrediction = {
  id: 'lengri',
  setup: `Nú fer lengri bútur í deigluna, {${grams(LONG.magnesium)} g} af magnesíum. Hann er hitaður þar til massinn breytist ekki lengur.`,
  question: 'Hve mikið súrefni bætist við?',
  options: [
    { id: 'sama', label: `${grams(SHORT.oxygen)} g` },
    { id: 'hlutfall', label: `${grams(LONG.oxygen)} g` },
    { id: 'munur', label: `${grams(SHORT.oxygen + LONG.magnesium - SHORT.magnesium)} g` },
  ],
  outcome: 'hlutfall',
  explanation: [
    `Tvöfalt meira magnesíum tekur til sín tvöfalt meira súrefni. Á hvert gramm af magnesíum koma alltaf {${perGram(SHORT)} g} af súrefni.`,
    'Í hreinu efnasambandi eru massahlutföll frumefnanna alltaf þau sömu. Það heitir lögmálið um föst massahlutföll.',
  ],
};

/** MgO: its make-up by mass, and the formula the student's own two masses give. */
export const OXIDE = percentComposition([
  { element: 'Mg', subscript: 1 },
  { element: 'O', subscript: 1 },
]);
const measured = deriveEmpirical({ Mg: SHORT.magnesium, O: SHORT.oxygen }, { grams: true });
export const FORMULA = measured.formula;

const share = (element: string) => OXIDE.find((one) => one.element === element)!.percent;
export const percentText = (element: string) => `${formatDecimal(share(element), 0)} %`;
/** An atomic mass as the book's table prints it: `24,31`, though 24,305 is stored. */
const atomicText = (atomic: number) => formatDecimal(rounded(atomic, 2), 2);
const molesText = (mass: number, atomic: number) =>
  `{${grams(mass)} g / ${atomicText(atomic)} g/mól =} {${formatDecimal(mass / atomic, 4)} mól}`;

/** Atoms of each element in the piece of powder the bar shows. */
export const ATOMS_DRAWN = 10;
export const BAR = [
  { element: 'Mg', name: 'Magnesíum', atomic: MG },
  { element: 'O', name: 'Súrefni', atomic: O },
] as const;
export const atomText = (atomic: number) => `${atomicText(atomic)} amu`;

export const ATOMS: CruciblePrediction = {
  id: 'fjoldi',
  setup: `Hvíta duftið er magnesíumoxíð. Magnesíum er {${percentText('Mg')}} af massa þess og súrefni {${percentText('O')}}.`,
  question: 'Af hvoru eru fleiri atóm í duftinu?',
  options: [
    { id: 'magnesium', label: 'Af magnesíum' },
    { id: 'jafnt', label: 'Jafnmörg af báðum' },
    { id: 'surefni', label: 'Af súrefni' },
  ],
  outcome: 'jafnt',
  explanation: [
    'Magnesíumatómið er þyngra en súrefnisatómið. Þess vegna er magnesíum meira en helmingur massans þótt fjöldinn sé sá sami. (amu er atómmassaeining.)',
    `Magnesíum: ${molesText(SHORT.magnesium, MG)}`,
    `Súrefni: ${molesText(SHORT.oxygen, O)}`,
    `Það er eitt atóm á móti einu: {${FORMULA}}. Formúla sem sýnir hlutfall atómanna með lægstu heilu tölum heitir reynsluformúla.`,
  ],
};
