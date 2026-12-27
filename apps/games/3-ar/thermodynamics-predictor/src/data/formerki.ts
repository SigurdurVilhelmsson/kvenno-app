import { STANDARD_ENTROPY, type EnthalpyTerm } from '@shared/data/thermo';
import { formatDecimal } from '@shared/utils';

import {
  changeOf,
  gasMoles,
  hasGas,
  signOf,
  tableEntropy,
  type Change,
  type ChangeSlip,
  type Equation,
  type Sign,
} from '../utils/entropy-sign';

/**
 * Formerki ΔS: twelve equations, and for each what changes and what that says of the sign of
 * ΔS (the book, ch. 16.2). An item stores its equation, a name for it and at most a sentence
 * of its own; the change, the sign, the counts and ΔS° are worked out from the equation.
 *
 * Every text a student reads is here. Braces keep what stands inside them on one line
 * (`Unbroken`).
 */

export const TITLE = 'Formerki ΔS';

// --- the items ----------------------------------------------------------------------------------

export interface SignItem extends Equation {
  id: string;
  /** What happens, in a few words over the equation. */
  name: string;
  /** Shown with the answer, where the count alone does not say why. */
  note?: string;
  /**
   * ΔS° where the book's table has no row for one of the species: heat over temperature, for a
   * change of state at its own melting point.
   */
  melting?: { heat: number; kelvin: number };
}

const of = (coefficient: number, formula: string, phase: string): EnthalpyTerm => ({
  coefficient,
  formula,
  phase,
});

/** The items are ordered, not shuffled: the first four carry a picture, and 10 and 11 are a pair. */
export const ITEMS: readonly SignItem[] = [
  {
    id: 'vatn-gufar',
    name: 'Vatn gufar upp',
    reactants: [of(1, 'H₂O', 'l')],
    products: [of(1, 'H₂O', 'g')],
    note: 'Sameindirnar losna úr vökvanum og dreifast um allt rýmið.',
  },
  {
    id: 'salt-leysist',
    name: 'Matarsalt leysist upp í vatni',
    reactants: [of(1, 'NaCl', 's')],
    products: [of(1, 'Na⁺', 'aq'), of(1, 'Cl⁻', 'aq')],
    note: 'Jónirnar sátu fastar í kristalnum en hreyfast nú um alla lausnina.',
  },
  {
    id: 'ammoniak',
    name: 'Ammóníak myndast úr nitri og vetni',
    reactants: [of(1, 'N₂', 'g'), of(3, 'H₂', 'g')],
    products: [of(2, 'NH₃', 'g')],
  },
  {
    id: 'nituroxid',
    name: 'Nituroxíð myndast úr nitri og súrefni',
    reactants: [of(1, 'N₂', 'g'), of(1, 'O₂', 'g')],
    products: [of(2, 'NO', 'g')],
  },
  {
    id: 'is-bradnar',
    name: 'Ís bráðnar við {0 °C}',
    reactants: [of(1, 'H₂O', 's')],
    products: [of(1, 'H₂O', 'l')],
    note: 'Sameindirnar losna úr kristalnum og geta nú hreyfst hver um aðra.',
    // The book's worked example in ch. 16.3, as in the opening's account of the ice.
    melting: { heat: 6000, kelvin: 273 },
  },
  {
    id: 'silfurklorid',
    name: 'Silfurklóríð fellur út úr lausn',
    reactants: [of(1, 'Ag⁺', 'aq'), of(1, 'Cl⁻', 'aq')],
    products: [of(1, 'AgCl', 's')],
    note: 'Jónirnar hreyfðust um alla lausnina en sitja nú fastar í kristal.',
  },
  {
    id: 'kolefni',
    name: 'Kolefni brennur í of litlu súrefni',
    reactants: [of(2, 'C', 's'), of(1, 'O₂', 'g')],
    products: [of(2, 'CO', 'g')],
    note: 'Kolefnið er fast efni og telst ekki með gasinu.',
  },
  {
    id: 'vetnisklorid',
    name: 'Vetnisklóríð myndast úr vetni og klóri',
    reactants: [of(1, 'H₂', 'g'), of(1, 'Cl₂', 'g')],
    products: [of(2, 'HCl', 'g')],
  },
  {
    id: 'brennisteinstrioxid',
    name: 'Brennisteinstríoxíð myndast',
    reactants: [of(2, 'SO₂', 'g'), of(1, 'O₂', 'g')],
    products: [of(2, 'SO₃', 'g')],
  },
  {
    id: 'metan-gufa',
    name: 'Metan brennur og vatnið er gufa',
    reactants: [of(1, 'CH₄', 'g'), of(2, 'O₂', 'g')],
    products: [of(1, 'CO₂', 'g'), of(2, 'H₂O', 'g')],
  },
  {
    id: 'metan-vatn',
    name: 'Metan brennur og vatnið þéttist',
    reactants: [of(1, 'CH₄', 'g'), of(2, 'O₂', 'g')],
    products: [of(1, 'CO₂', 'g'), of(2, 'H₂O', 'l')],
    note: 'Sami bruni og í síðasta dæmi, en vatnið er nú vökvi og telst ekki með gasinu.',
  },
  {
    id: 'bensen',
    name: 'Bensen brennur og vatnið er gufa',
    reactants: [of(2, 'C₆H₆', 'l'), of(15, 'O₂', 'g')],
    products: [of(12, 'CO₂', 'g'), of(6, 'H₂O', 'g')],
    note: 'Bensenið er vökvi og telst ekki með gasinu.',
  },
];

/** The first items show their particles before the answer; the rest only the equation. */
export const PICTURED = 4;
export const PICTURE_CAPTION = 'Hver kúla er eitt mól af gasi.';

const term = ({ coefficient, formula, phase }: EnthalpyTerm): string =>
  `${coefficient === 1 ? '' : coefficient}${formula}(${phase})`;

/** `N₂(g) + 3H₂(g) → 2NH₃(g)`, each side of the arrow kept whole where it fits. */
export const equationOf = ({ reactants, products }: Equation): string =>
  `${reactants.map(term).join(' + ')} → ${products.map(term).join(' + ')}`;

// --- what is picked -----------------------------------------------------------------------------

export const CHANGE_QUESTION = 'Hvað breytist?';
export const SIGN_QUESTION = 'Hvað segir það um ΔS?';

export const CHANGES: readonly { id: Change; label: string }[] = [
  { id: 'gasUp', label: 'Mólum af gasi fjölgar' },
  { id: 'gasDown', label: 'Mólum af gasi fækkar' },
  { id: 'solidGoes', label: 'Fast efni bráðnar eða leysist upp' },
  { id: 'solidForms', label: 'Fast efni myndast' },
  { id: 'gasEven', label: 'Jafnmörg mól af gasi' },
];

export const SIGNS: readonly { id: Sign; label: string }[] = [
  { id: 'plus', label: 'ΔS > 0' },
  { id: 'minus', label: 'ΔS < 0' },
  { id: 'unclear', label: 'Erfitt að spá' },
];

const SIGN_TEXT: Record<Sign, string> = {
  plus: 'ΔS > 0',
  minus: 'ΔS < 0',
  unclear: 'þá er erfitt að spá fyrir um formerkið',
};

// --- what is said -------------------------------------------------------------------------------

/** The hint: the rule, and nothing about the item. It costs nothing. */
export const HINT: readonly string[] = [
  'Teldu fyrst mólin sem eru merkt (g). Fjölgi þeim er {ΔS > 0}, fækki þeim er {ΔS < 0}.',
  'Séu þau jafnmörg er erfitt að spá.',
  'Sé ekkert gas ræður fasta efnið: bráðni það eða leysist upp er {ΔS > 0}, myndist það er {ΔS < 0}.',
];

const SLIP_TEXT: Record<ChangeSlip, string> = {
  noGas:
    'Ekkert efni í jöfnunni er merkt (g), svo það er ekkert gas að telja. Skoðaðu ástand efnanna.',
  noSolid: 'Ekkert efni í jöfnunni er merkt (s). Teldu mólin sem eru merkt (g).',
  solidFirst: 'Fast efni kemur við sögu, en gasið vegur þyngra. Teldu mólin sem eru merkt (g).',
  backwards: 'Jafnan er lesin frá vinstri til hægri. Hvorum megin við örina er fasta efnið?',
  countedAll: 'Þú virðist hafa talið öll mólin. Teldu aðeins þau sem eru merkt (g).',
  miscount: 'Teldu mólin af gasi aftur, fyrir og eftir örina. Stuðlarnir teljast með.',
};

/** The change is read right and the sign is not. */
export const SIGN_SLIP = 'Þú last breytinguna rétt. Hvað segir hún þá um formerkið?';

export const slipText = (slip: ChangeSlip): string => SLIP_TEXT[slip];

/** The answer, after a second wrong try. */
export function answerText(item: SignItem): string {
  const change = changeOf(item);
  return `Rétt svar: ${changeLabel(change)}, og ${SIGN_TEXT[signOf(change)]}.`;
}

/** The count, in words: what an item's answer rests on. */
export function countText(item: Equation): string {
  if (!hasGas(item)) return 'Ekkert gas er í jöfnunni, svo fasta efnið ræður.';
  const [before, after] = gasMoles(item);
  return `Mól af gasi: {${before} fyrir}, {${after} eftir}.`;
}

/** Two numbers of opposite sign show it: the count does not settle the sign. */
export const EVEN_NOTE =
  'Talningin sker ekki úr. Breytingin er lítil og getur verið ýmist jákvæð eða neikvæð.';

/** ΔS° in J/(mol·K): from the book's table, or for the ice from its heat of melting. */
export const entropyOf = (item: SignItem): number =>
  item.melting ? item.melting.heat / item.melting.kelvin : tableEntropy(item);

/** `+118,8` and `−198,1`, with a true minus. */
export const signedValue = (value: number): string =>
  `${value < 0 ? '−' : '+'}${formatDecimal(Math.abs(value), 1)}`;

/** S° as the table has it, one decimal or two: a rounded one would not add up to the answer. */
const entropy = ({ formula, phase }: EnthalpyTerm): string => {
  const value = STANDARD_ENTROPY[`${formula}(${phase})`];
  return formatDecimal(value, Number.isInteger(Math.round(value * 1000) / 100) ? 1 : 2);
};

const sumOf = (side: readonly EnthalpyTerm[]): string =>
  side
    .map((t) => (t.coefficient === 1 ? entropy(t) : `{${t.coefficient} · ${entropy(t)}}`))
    .join(' + ');

const bracket = (side: readonly EnthalpyTerm[]): string =>
  side.length > 1 ? `(${sumOf(side)})` : sumOf(side);

/** The working under the answer: products less reactants, or heat over temperature. */
export function sumText(item: SignItem): string {
  const value = `{${signedValue(entropyOf(item))} J/(mól·K)}`;
  if (item.melting) {
    const { heat, kelvin } = item.melting;
    return `ΔS = {${heat} J/mól / ${kelvin} K} = ${value}`;
  }
  return `ΔS° = ${sumOf(item.products)} − ${bracket(item.reactants)} = ${value}`;
}

// --- the teaching page --------------------------------------------------------------------------

export const TEACH = {
  gasHeading: 'Gasið vegur þyngst',
  gas: [
    'Gas dreifist um allt rýmið sem það hefur, svo agnir þess geta raðast á margfalt fleiri vegu en agnir vökva eða fasts efnis: örástöndin eru fleiri. Eitt mól af gasi hefur því mikla óreiðu, og munurinn á einu gasi og öðru er lítill í samanburði.',
  ],
  chart: 'Staðalóreiða S° við {25 °C}, í {J/(mól·K)}',
  ruleHeading: 'Þrjár spurningar, í þessari röð',
  rules: [
    {
      question: 'Breytist fjöldi móla af gasi?',
      answer:
        'Teldu aðeins það sem er merkt (g), með stuðlunum. Fjölgi mólunum er {ΔS > 0}. Fækki þeim er {ΔS < 0}.',
    },
    {
      question: 'Eru mólin af gasi jafnmörg fyrir og eftir?',
      answer:
        'Þá er erfitt að spá. Breytingin er lítil og getur verið ýmist jákvæð eða neikvæð, svo taflan þarf að skera úr.',
    },
    {
      question: 'Er ekkert gas í jöfnunni?',
      answer:
        'Þá ræður fasta efnið. Bráðni það eða leysist upp er oftast {ΔS > 0}. Myndist það úr vökva eða lausn er oftast {ΔS < 0}.',
    },
  ],
} as const;

/** The species the teaching page sets side by side, least first: three that are not gases, four that are. */
export const COMPARED: readonly { name: string; gas: boolean; value: number }[] = [
  'C(s)',
  'H₂O(l)',
  'NaCl(s)',
  'CH₄(g)',
  'N₂(g)',
  'O₂(g)',
  'CO₂(g)',
].map((name) => ({ name, gas: name.endsWith('(g)'), value: STANDARD_ENTROPY[name] }));

// --- the result ---------------------------------------------------------------------------------

/** The kinds of change, in the order the three questions are asked. */
export const GROUP_ORDER: readonly Change[] = [
  'gasUp',
  'gasDown',
  'gasEven',
  'solidGoes',
  'solidForms',
];

export const changeLabel = (change: Change): string =>
  CHANGES.find(({ id }) => id === change)!.label;

export const valuesOf = (change: Change): number[] =>
  ITEMS.filter((item) => changeOf(item) === change).map(entropyOf);

const sizes = (changes: Change[]): number[] => changes.flatMap(valuesOf).map(Math.abs);
const gasSizes = sizes(['gasUp', 'gasDown']);
const otherSizes = sizes(['gasEven', 'solidGoes', 'solidForms']);

/** The smallest change with the gas, and the largest without: the reason gas is counted first. */
export const SMALLEST_WITH_GAS = Math.min(...gasSizes);
export const LARGEST_WITHOUT = Math.max(...otherSizes);

export const RESULT = {
  heading: 'Óreiðubreytingarnar tólf, í {J/(mól·K)}. Hver punktur er eitt dæmi.',
  closing: `Þegar mólum af gasi fjölgar eða fækkar er breytingin í þessum dæmum yfir {${formatDecimal(
    Math.floor(SMALLEST_WITH_GAS),
    0
  )} J/(mól·K)}, í aðra hvora áttina. Í hinum dæmunum er hún undir {${formatDecimal(
    Math.ceil(LARGEST_WITHOUT),
    0
  )} J/(mól·K)}. Þess vegna er gasið talið fyrst.`,
};
