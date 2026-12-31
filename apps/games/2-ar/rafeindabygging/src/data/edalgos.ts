/**
 * Jónir og eðalgös: which ion has a noble gas's rafeindaskipan. The class's work in EFNA2EH05 asks
 * for such ions; Gildisrafeindir og jónir only asks for the skipan of one ion at a time.
 *
 * What an ion matches is worked out from its Z and charge, so an item cannot be marked against its
 * own data (`edalgos.test.ts`). The questions and ions are the game's own, not a test's.
 */
import type { ChoiceItem } from '@shared/components/Sections';
import { elementAt, elementOf } from '@shared/data/periodic-table';
import { NOBLE_GASES } from '@shared/engine/electrons';

import { ionConfig, ionLabel, shorthand } from '../engine/gildi';

export const EDALGOS_TITLE = 'Jónir og eðalgös';

export interface Ion {
  symbol: string;
  charge: number;
}

export const labelOf = ({ symbol, charge }: Ion): string => ionLabel(symbol, charge);
export const zOf = ({ symbol }: Ion): number => elementOf(symbol).z;
export const electronsOf = (ion: Ion): number => zOf(ion) - ion.charge;
/** `neon`: a noble gas in a sentence, the same in every case the game uses. */
export const nameOf = (symbol: string): string => elementOf(symbol).name;

/** The noble gas whose rafeindaskipan the ion has, or null: Zn²⁺ is [Ar] 3d¹⁰ and matches none. */
export function nobleOf(ion: Ion): string | null {
  if (electronsOf(ion) === 0) return null;
  const config = ionConfig(zOf(ion), ion.charge);
  const text = shorthand(config);
  // A single 1s² has no smaller gas to stand on, and is written `[He]` like the others.
  return NOBLE_GASES.find(({ symbol }) => text === `[${symbol}]`)?.symbol ?? null;
}

/** `Na⁺ hefur 11 − 1 = 10 rafeindir`: always true of the ion, whatever is asked. */
export function countLine(ion: Ion): string {
  const z = zOf(ion);
  const size = Math.abs(ion.charge);
  const count = electronsOf(ion);
  const word = count === 0 ? 'enga rafeind' : `${count} rafeindir`;
  return `${labelOf(ion)} hefur ${z} ${ion.charge > 0 ? '−' : '+'} ${size} = ${word}`;
}

// ------------------------------------------------------------- every ion that fits

export interface MatchItem {
  id: string;
  gas: string;
  prompt: string;
  ions: readonly Ion[];
  hint: string;
  why: string;
}

const HINT =
  'Teldu rafeindir hverrar jónar. Jákvæð jón hefur misst rafeindir og neikvæð jón hefur fengið þær.';

const zOfGas = (gas: string) => elementOf(gas).z;

function matchItem(id: string, gas: string, ions: readonly Ion[], tail: string): MatchItem {
  const fits = ions.filter((ion) => nobleOf(ion) === gas);
  return {
    id,
    gas,
    prompt: `Hvaða jónir hafa sömu rafeindaskipan og ${nameOf(gas)} (${gas})? Veldu allar sem eiga við.`,
    ions,
    hint: HINT,
    why: `${fits.map(countLine).join('\n')}\n${tail}`,
  };
}

export const rightIons = ({ ions, gas }: MatchItem): Ion[] =>
  ions.filter((ion) => nobleOf(ion) === gas);

/** What a wrong pick is told first: about the student's own ions, never which ones are missing. */
export function matchSlip(item: MatchItem, picked: readonly string[]): string {
  const wrong = item.ions.find((ion) => picked.includes(labelOf(ion)) && nobleOf(ion) !== item.gas);
  if (!wrong) return 'Allar sem þú valdir passa, en þær eru fleiri. Teldu rafeindir hinna líka.';
  return `${countLine(wrong)}, en ${nameOf(item.gas)} hefur ${zOfGas(item.gas)}.`;
}

// ------------------------------------------------------------------ one choice

interface ChoiceSpec {
  id: string;
  prompt: string;
  hint: string;
  options: ChoiceItem['options'];
}
const choice = (spec: ChoiceSpec): ChoiceItem => spec;

const ion = (symbol: string, charge: number): Ion => ({ symbol, charge });
const config = (one: Ion) => shorthand(ionConfig(zOf(one), one.charge));

const formsItem = choice({
  id: 'brennisteinsjon',
  prompt: 'Hvaða jón myndar brennisteinn (S) til að fá rafeindaskipan eðalgass?',
  hint: 'Finndu brennistein í lotukerfinu. Hvaða eðalgas er næst honum og hve margar rafeindir munar?',
  options: [
    {
      id: 'S2-',
      text: labelOf(ion('S', -2)),
      correct: true,
      why: `${countLine(ion('S', -2))}, jafn margar og argon. Það er styttra að bæta við tveimur en að losna við sex.`,
    },
    {
      id: 'S2+',
      text: labelOf(ion('S', 2)),
      why: `${countLine(ion('S', 2))}. Ekkert eðalgas hefur þann fjölda.`,
    },
    {
      id: 'S-',
      text: labelOf(ion('S', -1)),
      why: `${countLine(ion('S', -1))}. Ekkert eðalgas hefur þann fjölda.`,
    },
    {
      id: 'S4-',
      text: labelOf(ion('S', -4)),
      why: `${countLine(ion('S', -4))}. Ekkert eðalgas hefur þann fjölda.`,
    },
  ],
});

const gasItem = choice({
  id: 'barium',
  prompt: 'Hvaða eðalgas hefur sömu rafeindaskipan og Ba²⁺?',
  hint: 'Baríum er málmur og missir rafeindir. Hvaða eðalgas er þá næst á undan því?',
  options: [
    {
      id: 'Xe',
      text: 'Xenon (Xe)',
      correct: true,
      why: `${countLine(ion('Ba', 2))}, jafn margar og xenon. Baríum missir báðar 6s-rafeindirnar.`,
    },
    {
      id: 'Rn',
      text: 'Radon (Rn)',
      why: 'Radon kemur á eftir baríum. Til þess þyrfti baríum að fá 30 rafeindir, en Ba²⁺ hefur misst tvær.',
    },
    {
      id: 'Kr',
      text: 'Krypton (Kr)',
      why: 'Krypton hefur 36 rafeindir. Til þess þyrfti baríum að missa 20.',
    },
    {
      id: 'Ar',
      text: 'Argon (Ar)',
      why: 'Argon hefur 18 rafeindir. Til þess þyrfti baríum að missa 38.',
    },
  ],
});

const ODD: readonly [Ion, string][] = [
  [
    ion('Zn', 2),
    'Hliðarmálmurinn missir 4s-rafeindirnar en heldur öllum tíu í 3d, og ekkert eðalgas hefur þá skipan.',
  ],
  [ion('K', 1), 'Það er skipan argons.'],
  [ion('F', -1), 'Það er skipan neons.'],
  [ion('Al', 3), 'Það er skipan neons.'],
];
const oddItem = choice({
  id: 'ekkert-edalgas',
  prompt: 'Hver þessara jóna hefur ekki rafeindaskipan eðalgass?',
  hint: 'Teldu rafeindir hverrar jónar og berðu saman við sætistölur eðalgasanna: 2, 10, 18, 36, 54 og 86.',
  options: ODD.map(([one, says]) => ({
    id: labelOf(one),
    text: labelOf(one),
    correct: nobleOf(one) === null || undefined,
    why: `Rafeindaskipan ${labelOf(one)} er ${config(one)}. ${says}`,
  })),
});

const elementItem = choice({
  id: 'x-jon',
  prompt: 'Jónin X²⁻ hefur sömu rafeindaskipan og krypton (Kr). Hvaða frumefni er X?',
  hint: 'Krypton hefur 36 rafeindir. Jónin fékk tvær þeirra þegar hún myndaðist.',
  options: [
    {
      id: 'Se',
      text: 'Selen (Se)',
      correct: true,
      why: `${countLine(ion('Se', -2))}, jafn margar og krypton.`,
    },
    {
      id: 'Sr',
      text: 'Strontíum (Sr)',
      why: 'Sr²⁺ hefur skipan kryptons, en hleðslan er jákvæð. Hér á jónin að vera neikvæð.',
    },
    {
      id: 'Br',
      text: 'Bróm (Br)',
      why: 'Bróm vantar eina rafeind til að fá skipan kryptons, en X fékk tvær.',
    },
    {
      id: 'S',
      text: 'Brennisteinn (S)',
      why: 'S²⁻ hefur 18 rafeindir og rafeindaskipan argons.',
    },
  ],
});

export type EdalgosItem = { kind: 'choice'; item: ChoiceItem } | { kind: 'match'; item: MatchItem };

export const EDALGOS_ITEMS: readonly EdalgosItem[] = [
  { kind: 'choice', item: formsItem },
  { kind: 'choice', item: gasItem },
  {
    kind: 'match',
    item: matchItem(
      'argon',
      'Ar',
      [ion('Ca', 2), ion('Br', -1), ion('P', -3), ion('Mg', 2), ion('K', 1), ion('O', -2)],
      'Argon hefur líka 18 rafeindir: 1s² 2s² 2p⁶ 3s² 3p⁶.'
    ),
  },
  {
    kind: 'match',
    item: matchItem(
      'xenon',
      'Xe',
      [ion('I', -1), ion('Rb', 1), ion('Te', -2), ion('Cs', 1), ion('Br', -1), ion('Sr', 2)],
      'Xenon hefur líka 54 rafeindir.'
    ),
  },
  { kind: 'choice', item: elementItem },
  {
    kind: 'match',
    item: matchItem(
      'helium',
      'He',
      [ion('Na', 1), ion('H', -1), ion('H', 1), ion('Be', 2), ion('F', -1), ion('Li', 1)],
      'Helíum hefur líka 2 rafeindir: 1s². H⁺ hefur enga rafeind.'
    ),
  },
  { kind: 'choice', item: oddItem },
];

/** The teaching page's row: five particles with ten electrons each, by sætistala. */
export const ROW: readonly { label: string; z: number; electrons: number }[] = [
  ion('O', -2),
  ion('F', -1),
  ion('Ne', 0),
  ion('Na', 1),
  ion('Mg', 2),
].map((one) => ({ label: labelOf(one), z: elementAt(zOf(one)).z, electrons: electronsOf(one) }));
