import { elementAt } from '@shared/data/periodic-table';

import { atomOf, coreElectrons, electrons, protons, simpleCount } from '../engine/kjarnhledsla';

/**
 * Kanna: atoms get smaller from natríum to argon although each has one electron more, and
 * kalíum is suddenly large. The student looks for the number that follows the size, and only
 * when it is found is it called virk kjarnhleðsla. Nothing here is counted.
 */

export const KANNA_TITLE = 'Kanna';

/** Natríum to klór, the row the first card draws. */
export const PERIOD_3: readonly number[] = [11, 12, 13, 14, 15, 16, 17];
/** The row the search runs over. */
export const SEARCH: readonly number[] = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

export const SMALLER = {
  setup:
    'Frá natríum til klórs bætist ein rafeind við í hverju skrefi. Þær fara allar á ysta hvolfið, það þriðja.',
  question: 'Hve stórt er klóratóm miðað við natríumatóm?',
  options: [
    { id: 'staerra', label: 'Stærra, því rafeindirnar eru sex fleiri' },
    { id: 'eins', label: 'Jafnstórt, því hvolfin eru jafnmörg' },
    { id: 'minna', label: 'Minna, þótt rafeindirnar séu fleiri' },
  ],
  outcome: 'minna',
  explanation:
    'Atómin minnka í hverju skrefi frá natríum til klórs. Eitthvað dregur rafeindirnar nær kjarnanum eftir því sem þeim fjölgar.',
};

export const LARGER = {
  setup:
    'Argon er síðast í þriðju lotu. Næst kemur kalíum, með einni róteind og einni rafeind fleira.',
  question: 'Hve stórt er kalíumatóm miðað við argonatóm?',
  options: [
    { id: 'minna', label: 'Örlítið minna, eins og í skrefunum á undan' },
    { id: 'staerra', label: 'Miklu stærra' },
    { id: 'eins', label: 'Jafnstórt' },
  ],
  outcome: 'staerra',
  explanation:
    'Kalíumatóm er um tvöfalt breiðara en argonatóm. Nýja rafeindin fór á nýtt hvolf, það fjórða, og er lauslega bundin.',
};

export type Quantity = 'rafeindir' | 'roteindir' | 'kjarnarafeindir' | 'mismunur';

export const QUANTITIES: readonly {
  id: Quantity;
  text: string;
  of: (z: number) => number;
  /** How the number fits the sizes. */
  finding: string;
}[] = [
  {
    id: 'rafeindir',
    text: 'Rafeindir',
    of: (z) => electrons(atomOf(z)),
    finding: 'Passar ekki. Talan hækkar líka frá argoni til kalíums, þar sem atómið stækkar.',
  },
  {
    id: 'roteindir',
    text: 'Róteindir',
    of: (z) => protons(atomOf(z)),
    finding:
      'Passar ekki. Róteindirnar eru jafnmargar og rafeindirnar, svo talan hækkar líka frá argoni til kalíums.',
  },
  {
    id: 'kjarnarafeindir',
    text: 'Kjarnarafeindir',
    of: (z) => coreElectrons(atomOf(z)),
    finding:
      'Passar ekki. Talan stendur í stað frá natríum til argons, þar sem atómin minnka í hverju skrefi.',
  },
  {
    id: 'mismunur',
    text: 'Róteindir − kjarnarafeindir',
    of: (z) => simpleCount(atomOf(z)),
    finding:
      'Passar alls staðar. Talan hækkar í hvert sinn sem atómið minnkar og fellur niður í 1 þar sem það stækkar.',
  },
];

export const FOUND: Quantity = 'mismunur';

export const SEARCH_PAGE = {
  heading: 'Hvaða tala fylgir stærðinni?',
  body: 'Finndu tölu sem hækkar þar sem atómin minnka og lækkar þar sem þau stækka. Kjarnarafeindir eru rafeindirnar á hvolfunum innan við ysta hvolfið.',
  found:
    'Þessi tala segir hve mikið af hleðslu kjarnans nær til ystu rafeindanna. Hún heitir virk kjarnhleðsla.',
};

export const KANNA_SUMMARY =
  'Atóm minnka frá vinstri til hægri í lotu af því að virka kjarnhleðslan hækkar. Þau stækka þegar nýtt hvolf byrjar.';

export const symbolAt = (z: number): string => elementAt(z).symbol;
