import { inVersions } from '@shared/components';
import { formatDecimal } from '@shared/utils';

import {
  atom,
  protons,
  screenedBy,
  screening,
  SCREENS,
  shells,
  simpleCount,
  slater,
  speciesText,
  type Screening,
  type Species,
} from '../engine/kjarnhledsla';
import type { Item, NumberItem } from '../items';
import { configText } from './hledsla';

/**
 * 2. Regla Slaters: each atom is two items, where the other electrons are and what they leave
 * of the nucleus's charge. The page before them works flúor, so flúor is not an item.
 */

export const SLATER_TITLE = '2. Regla Slaters';

export const two = (value: number) => formatDecimal(value, 2);

/** Where the electrons sit, as the page, the fields and the working all name it. */
export const PLACES: readonly { id: keyof Screening; name: string }[] = [
  { id: 'same', name: 'Á sama hvolfi' },
  { id: 'next', name: 'Á næsta hvolfi fyrir innan' },
  { id: 'deeper', name: 'Enn innar' },
];

export const SLATER_TOLERANCE = 0.05;

/** `5 · 0,35 + 2 · 0,85`, without the shells that are empty. */
export function sumText(counts: Screening): string {
  return PLACES.filter(({ id }) => counts[id] > 0)
    .map(({ id }) => `${counts[id]} · ${two(SCREENS[id])}`)
    .join(' + ');
}

export function placesSlip(entries: readonly number[], species: Species): string {
  const right = screening(species);
  const [same, next, deeper] = entries;
  if (same === right.same + 1) {
    return 'Rafeindin sem reiknað er fyrir skermar ekki sjálfa sig. Teldu aðeins hinar á hvolfinu.';
  }
  if (next === right.deeper && deeper === right.next && next !== deeper) {
    return 'Hér hafa innri hvolfin tvö víxlast. Næsta hvolf fyrir innan er það sem er næst ysta hvolfinu.';
  }
  if (next === right.next + right.deeper && right.deeper > 0) {
    return `Aðeins hvolfið næst fyrir innan það ysta telst hér. Ysta hvolfið í ${speciesText(species)} er númer ${shells(species).outer}.`;
  }
  const others = right.same + right.next + right.deeper;
  if (same + next + deeper !== others) {
    return 'Tölurnar þrjár eiga samanlagt að vera einum lægri en fjöldi rafeinda í atóminu.';
  }
  return 'Lestu rafeindaskipanina: talan á undan s og p segir á hvaða hvolfi rafeindirnar eru.';
}

export function slaterSlip(typed: number, species: Species): string {
  const right = slater(species);
  const s = screenedBy(screening(species));
  const near = (value: number) => Math.abs(typed - value) < 0.011;
  if (near(s)) return 'Þetta er skermunin S. Dragðu hana frá fjölda róteinda.';
  if (near(right - SCREENS.same)) {
    return 'Þetta er 0,35 of lágt. Rafeindin sem reiknað er fyrir skermar ekki sjálfa sig.';
  }
  if (near(simpleCount(species))) {
    return 'Þetta er talan úr einföldu aðferðinni. Hér skerma rafeindirnar misjafnlega mikið.';
  }
  if (typed > protons(species)) return 'Virka kjarnhleðslan er alltaf lægri en fjöldi róteinda.';
  return 'Margfaldaðu hvern fjölda með sinni tölu, leggðu saman og dragðu summuna frá fjölda róteinda.';
}

/** The atoms of each pair of items, one for each version. All four lists are of atoms the class
 * meets, and both items of a pair turn together, since the second goes on from the first. */
const SETS = [
  ['O', 'N', 'C'],
  ['Na', 'Mg', 'Al'],
  ['Si', 'P', 'S'],
  ['K', 'Ca'],
] as const;

export const SLATER_ATOMS = SETS.flat();
type SlaterAtom = (typeof SLATER_ATOMS)[number];

const dative: Record<SlaterAtom, string> = {
  O: 'súrefnisatómi',
  N: 'nituratómi',
  C: 'kolefnisatómi',
  Na: 'natríumatómi',
  Mg: 'magnesíumatómi',
  Al: 'álatómi',
  Si: 'kísilatómi',
  P: 'fosfóratómi',
  S: 'brennisteinsatómi',
  K: 'kalíumatómi',
  Ca: 'kalsíumatómi',
};

const PLACES_HINT =
  'Finndu ysta hvolfið fyrst. Teldu svo rafeindirnar á hverju hvolfi fyrir sig, frá því ysta og inn.';
const VALUE_HINT =
  'Skermunin S fæst með því að margfalda hvern fjölda með sinni tölu og leggja saman. Virka kjarnhleðslan er róteindir − S.';

function atomItems(symbols: (typeof SETS)[number]): [NumberItem, NumberItem] {
  const [first, ...others]: readonly SlaterAtom[] = symbols;
  const sets: [SlaterAtom, ...SlaterAtom[]] = [first, ...others];
  return [
    inVersions(`${first}-hvolf`, sets, (symbol) => {
      const species = atom(symbol);
      const counts = screening(species);
      return {
        prompt: `Hve margar rafeindir skerma eina gildisrafeind í ${dative[symbol]}?`,
        given: `Rafeindaskipan: {${configText(species)}}`,
        hint: PLACES_HINT,
        tolerance: 0,
        fields: PLACES.map(({ id, name }) => ({
          label: name,
          unit: `× ${two(SCREENS[id])}`,
          answer: counts[id],
        })),
        slip: (entries) => placesSlip(entries, species),
        worked: `Hinar rafeindirnar eru ${counts.same + counts.next + counts.deeper}: ${counts.same} á sama hvolfi, ${counts.next} á næsta fyrir innan og ${counts.deeper} enn innar.`,
      };
    }),
    inVersions(`${first}-tala`, sets, (symbol) => {
      const species = atom(symbol);
      const counts = screening(species);
      const s = screenedBy(counts);
      return {
        prompt: `Hver er virk kjarnhleðsla gildisrafeindar í ${dative[symbol]} eftir reglu Slaters?`,
        given: `${protons(species)} róteindir og {S = ${sumText(counts)}}`,
        hint: VALUE_HINT,
        tolerance: SLATER_TOLERANCE,
        fields: [{ label: 'Virk kjarnhleðsla', prefix: '+', answer: slater(species) }],
        slip: ([typed]) => slaterSlip(typed, species),
        worked: `{S = ${two(s)}} og {${protons(species)} − ${two(s)} = ${two(slater(species))}}. Einfalda aðferðin gefur ${simpleCount(species)}.`,
      };
    }),
  ];
}

export const SLATER_ITEMS: readonly Item[] = [
  ...SETS.flatMap(atomItems),
  {
    id: 'takmork',
    kind: 'choice',
    prompt: 'Regla Slaters gefur sömu tölu fyrir Na og K. Samt er kalíumatóm stærra. Hvers vegna?',
    given: `Virk kjarnhleðsla er {+${two(slater(atom('Na')))}} í báðum atómum.`,
    options: [
      {
        id: 'roteindir',
        text: 'Kalíum hefur fleiri róteindir',
        why: 'Fleiri róteindir draga rafeindir nær og stækka ekki atómið. Þær eru líka komnar inn í virku kjarnhleðsluna.',
      },
      {
        id: 'skermun',
        text: 'Rafeindirnar í kalíum skerma verr',
        why: 'Ef þær skermuðu verr yrði virka kjarnhleðslan hærri og atómið minna.',
      },
      {
        id: 'hvolf',
        text: 'Ysta rafeindin er á hvolfi sem er fjær kjarnanum',
        correct: true,
        why: 'Ysta rafeindin er á fjórða hvolfi í K en á því þriðja í Na. Virka kjarnhleðslan ein segir ekki til um stærðina, hvolfið gerir það líka.',
      },
    ],
  },
];
