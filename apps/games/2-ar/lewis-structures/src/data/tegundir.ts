/**
 * Tegundir tengja: jónatengi, skautað or óskautað samgilt tengi, and how skautun follows ΔEN.
 *
 * EFNA2EH05's class work asks for the kind of a bond, and no part of the game did. The kind is
 * worked out from the two atoms (`kindOf`), with the book's own rule (m68738): a metal and a
 * nonmetal make a jónatengi, and ΔEN alone does not decide, as HF (1,9) and MgI₂ (1,3) show. No
 * item asks about C–H, whose ΔEN of 0,4 is called both skautað and óskautað. The questions and
 * substances are the game's own, not a test's.
 */
import type { BlanksItem, ChoiceItem } from '@shared/components/Sections';
import {
  electronegativity,
  electronegativityDifference,
  type ElectronegativeSymbol,
} from '@shared/data/electronegativity';
import { formatDecimal } from '@shared/utils';

export const TEGUNDIR_TITLE = 'Tegundir tengja';

export type Kind = 'jona' | 'skautad' | 'oskautad';
export const KINDS: readonly { value: Kind; text: string }[] = [
  { value: 'jona', text: 'Jónatengi' },
  { value: 'skautad', text: 'Skautað' },
  { value: 'oskautad', text: 'Óskautað' },
];

const METALS: readonly string[] = ['Li', 'Be', 'Na', 'Mg', 'K', 'Ca'];
export const isMetal = (symbol: string): boolean => METALS.includes(symbol);

export interface Substance {
  formula: string;
  atoms: readonly [ElectronegativeSymbol, ElectronegativeSymbol];
}

export function kindOf({ atoms: [a, b] }: Substance): Kind {
  if (isMetal(a) !== isMetal(b)) return 'jona';
  return electronegativityDifference(a, b) === 0 ? 'oskautad' : 'skautad';
}

export const enOf = (symbol: string): string => formatDecimal(electronegativity(symbol), 1);
export const differenceOf = (a: string, b: string): string =>
  formatDecimal(electronegativityDifference(a, b), 1);

/** `K 0,8 · Br 2,8`: each atom of the item once, from the least rafneikvætt. */
export const enLine = (symbols: readonly string[]): string =>
  [...new Set(symbols)]
    .sort((a, b) => electronegativity(a) - electronegativity(b))
    .map((symbol) => `{${symbol} ${enOf(symbol)}}`)
    .join(' · ');

// ------------------------------------------------------------------ sorting

export interface SortItem {
  id: string;
  prompt: string;
  substances: readonly Substance[];
  hint: string;
}

/** What a wrong kind is told first: a question about that pair of atoms, never its kind. */
export function sortSlip(substance: Substance, said: Kind): string {
  const { formula } = substance;
  if (said === 'jona') return `Skoðaðu ${formula} aftur. Er annað atómið málmur?`;
  if (kindOf(substance) === 'jona')
    return `Skoðaðu ${formula} aftur. Eru bæði atómin málmleysingjar?`;
  return `Skoðaðu ${formula} aftur. Toga bæði atómin jafn fast í rafeindirnar?`;
}

/** Why each is what it is, a line for each. */
export function reasonOf(substance: Substance): string {
  const { formula, atoms } = substance;
  const [a, b] = atoms;
  const difference = differenceOf(a, b);
  if (kindOf(substance) === 'jona')
    return `${formula}: jónatengi, því ${a} er málmur og ${b} málmleysingi.`;
  if (kindOf(substance) === 'oskautad')
    return `${formula}: óskautað samgilt tengi, því atómin eru eins.`;
  return `${formula}: skautað samgilt tengi milli málmleysingja, munur á rafneikvæðni {${difference}}.`;
}

const SORT_PROMPT = 'Hvers konar tengi er í hverju efni?';

const firstSort: SortItem = {
  id: 'brom',
  prompt: SORT_PROMPT,
  substances: [
    { formula: 'HBr', atoms: ['H', 'Br'] },
    { formula: 'KBr', atoms: ['K', 'Br'] },
    { formula: 'Br₂', atoms: ['Br', 'Br'] },
    { formula: 'CaF₂', atoms: ['Ca', 'F'] },
  ],
  hint: 'Byrjaðu á að finna málmana í lotukerfinu. Berðu svo saman rafneikvæðni atómanna í hinum efnunum.',
};
const secondSort: SortItem = {
  id: 'undantekningar',
  prompt: SORT_PROMPT,
  substances: [
    { formula: 'HF', atoms: ['H', 'F'] },
    { formula: 'PCl₃', atoms: ['P', 'Cl'] },
    { formula: 'MgI₂', atoms: ['Mg', 'I'] },
    { formula: 'F₂', atoms: ['F', 'F'] },
  ],
  hint: 'Munurinn á rafneikvæðni ræður ekki einn. Athugaðu fyrst hvort annað atómið er málmur.',
};

// ------------------------------------------------------------------ one choice

type Pair = readonly [ElectronegativeSymbol, ElectronegativeSymbol];
const bond = ([a, b]: Pair) => `${a}–${b}`;
const widest = (pairs: readonly Pair[]): Pair =>
  pairs.reduce((best, pair) =>
    electronegativityDifference(...pair) > electronegativityDifference(...best) ? pair : best
  );

const WITH_OXYGEN: readonly Pair[] = [
  ['N', 'O'],
  ['S', 'O'],
  ['P', 'O'],
  ['Si', 'O'],
];
const polarItem: ChoiceItem = {
  id: 'skautadast',
  prompt: 'Hvert þessara samgildu tengja er skautaðast?',
  hint: 'Reiknaðu muninn á rafneikvæðni atómanna í hverju tengi.',
  options: WITH_OXYGEN.map((pair) => {
    const top = pair === widest(WITH_OXYGEN);
    return {
      id: bond(pair),
      text: bond(pair),
      correct: top || undefined,
      why: `Munurinn í ${bond(pair)} er {${enOf('O')} − ${enOf(pair[0])}} = {${differenceOf(...pair)}}, ${
        top ? 'sem er mestur af þessum fjórum.' : 'og hann er meiri í öðru tengi hér.'
      }`,
    };
  }),
};

const WITH_CARBON: readonly Pair[] = [
  ['C', 'O'],
  ['C', 'Si'],
  ['C', 'N'],
  ['C', 'Cl'],
];
const chargeItem: ChoiceItem = {
  id: 'hlutahledsla',
  prompt: 'Í hvaða tengi er neikvæða hlutahleðslan (δ−) á kolefninu?',
  hint: 'Neikvæða hlutahleðslan er á atóminu sem togar fastar í rafeindirnar.',
  options: WITH_CARBON.map((pair) => {
    const other = pair[1];
    const onCarbon = electronegativity('C') > electronegativity(other);
    return {
      id: bond(pair),
      text: bond(pair),
      correct: onCarbon || undefined,
      why: onCarbon
        ? `C (${enOf('C')}) er rafneikvæðara en ${other} (${enOf(other)}) og dregur rafeindirnar að sér.`
        : `${other} (${enOf(other)}) er rafneikvæðara en C (${enOf('C')}), svo δ− er á ${other}.`,
    };
  }),
};

const bothItem: ChoiceItem = {
  id: 'baedi',
  prompt: 'Í hvaða efni eru bæði jónatengi og samgild tengi?',
  hint: 'Leitaðu að efni með fjölatóma jón. Atómin innan hennar tengjast hvert öðru.',
  options: [
    {
      id: 'Li2CO3',
      text: 'Li₂CO₃',
      correct: true,
      why: 'Milli Li⁺ og CO₃²⁻ eru jónatengi, en innan CO₃²⁻ eru samgild tengi milli C og O.',
    },
    {
      id: 'CaCl2',
      text: 'CaCl₂',
      why: 'Í CaCl₂ eru aðeins einatóma jónir, Ca²⁺ og Cl⁻, og jónatengi á milli þeirra.',
    },
    {
      id: 'CO2',
      text: 'CO₂',
      why: 'Í CO₂ er enginn málmur og engar jónir. Tengin eru öll samgild.',
    },
    {
      id: 'PCl3',
      text: 'PCl₃',
      why: 'Í PCl₃ er enginn málmur og engar jónir. Tengin eru öll samgild.',
    },
  ],
};

// ------------------------------------------------------------------ in order

const RANKED: readonly Pair[] = [
  ['C', 'O'],
  ['C', 'Br'],
  ['C', 'F'],
  ['C', 'N'],
];
export const placeOf = (pair: Pair): number =>
  1 +
  RANKED.filter(
    (other) => electronegativityDifference(...other) < electronegativityDifference(...pair)
  ).length;

const orderItem: BlanksItem = {
  id: 'rod',
  prompt: 'Raðaðu tengjunum. Skrifaðu 1 við það minnst skautaða og 4 við það mest skautaða.',
  line: RANKED.flatMap((pair) => [
    { name: `Sæti ${bond(pair)}`, answer: placeOf(pair) },
    `${bond(pair)}\u2003`,
  ]),
  hint: 'Reiknaðu muninn á rafneikvæðni atómanna í hverju tengi og raðaðu eftir honum.',
  slip: (numbers) =>
    new Set(numbers).size < 4 || numbers.some((n) => n > 4)
      ? 'Notaðu tölurnar 1, 2, 3 og 4, hverja einu sinni.'
      : numbers.every((n, i) => n === 5 - placeOf(RANKED[i]))
        ? 'Röðin er öfug. Talan 1 á að vera við það minnst skautaða.'
        : 'Röðin er ekki rétt. Reiknaðu muninn á rafneikvæðni í hverju tengi.',
  answer: [...RANKED]
    .sort((a, b) => placeOf(a) - placeOf(b))
    .map(bond)
    .join(' < '),
  why: `Munurinn er ${[...RANKED]
    .sort((a, b) => placeOf(a) - placeOf(b))
    .map((pair) => `{${differenceOf(...pair)}} í ${bond(pair)}`)
    .join(', ')
    .replace(/, ([^,]+ í [^,]+)$/, ' og $1')}.`,
};

export type TegundirItem =
  | { kind: 'sort'; item: SortItem; symbols: readonly string[] }
  | { kind: 'choice'; item: ChoiceItem; symbols: readonly string[] }
  | { kind: 'blanks'; item: BlanksItem; symbols: readonly string[] };

const sorting = (item: SortItem): TegundirItem => ({
  kind: 'sort',
  item,
  symbols: item.substances.flatMap(({ atoms }) => [...atoms]),
});

/** `symbols`: whose rafneikvæðni stands under the question. */
export const TEGUNDIR_ITEMS: readonly TegundirItem[] = [
  sorting(firstSort),
  { kind: 'choice', item: polarItem, symbols: WITH_OXYGEN.flat() },
  sorting(secondSort),
  { kind: 'blanks', item: orderItem, symbols: RANKED.flat() },
  { kind: 'choice', item: chargeItem, symbols: WITH_CARBON.flat() },
  { kind: 'choice', item: bothItem, symbols: [] },
];
