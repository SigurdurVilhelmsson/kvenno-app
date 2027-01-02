import { commonFactor, type BlanksItem, type ChoiceItem } from '@shared/components/Sections';
import { parseFormula } from '@shared/utils/formula';

/**
 * Frá sameindaformúlu til reynsluformúlu (2.6 in the class's plan). Every answer is the formula
 * divided by the largest number that goes into all of it, never typed in.
 */
export const REYNSLA_TITLE = 'Frá sameindaformúlu til reynsluformúlu';

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const subscript = (n: number) =>
  n === 1
    ? ''
    : String(n)
        .split('')
        .map((digit) => SUB[Number(digit)])
        .join('');

export function empirical(formula: string): { factor: number; formula: string; counts: number[] } {
  const atoms = parseFormula(formula);
  const factor = commonFactor(atoms.map(({ count }) => count));
  const counts = atoms.map(({ count }) => count / factor);
  return {
    factor,
    counts,
    formula: atoms.map(({ symbol }, i) => symbol + subscript(counts[i])).join(''),
  };
}

const sameRatio = (one: readonly number[], other: readonly number[]) =>
  one.every((n, i) => n * other[0] === other[i] * one[0]);

/** The subscripts of the empirical formula, each in its box. */
export function reduceItem(formula: string): BlanksItem {
  const atoms = parseFormula(formula);
  const { factor, counts, formula: lowest } = empirical(formula);
  const list = atoms
    .map(({ count }) => count)
    .join(', ')
    .replace(/, (\d+)$/, ' og $1');
  return {
    id: `reynsla-${formula}`,
    prompt: `Sameindaformúlan er {${formula}}. Hver er reynsluformúlan?`,
    line: atoms.flatMap(({ symbol }, i) => [
      symbol,
      { name: `Fjöldi ${symbol}`, answer: counts[i] },
    ]),
    hint: 'Hver er hæsta talan sem gengur upp í allar tölurnar í formúlunni?',
    slip: (numbers) => {
      if (!sameRatio(numbers, counts))
        return 'Hlutföllin hafa breyst. Deildu í allar tölurnar með sömu tölunni.';
      return numbers[0] === atoms[0].count
        ? 'Þetta er sameindaformúlan sjálf. Gengur einhver tala hærri en 1 upp í allar tölurnar?'
        : 'Hlutföllin eru rétt en þetta eru ekki lægstu heilu tölurnar. Má deila aftur?';
    },
    answer: lowest,
    why:
      factor === 1
        ? `Engin tala hærri en 1 gengur upp í bæði ${list}. Reynsluformúlan er þá sú sama og sameindaformúlan.`
        : `Talan ${factor} er sú hæsta sem gengur upp í ${list}. Deilt er í allar tölurnar með henni.`,
  };
}

const gives = (lowest: string, molecular: string, wrong: readonly string[]): ChoiceItem => {
  const { factor, formula } = empirical(molecular);
  if (formula !== lowest || wrong.some((other) => empirical(other).formula === lowest))
    throw new Error(`${molecular} is not the one formula that gives ${lowest}`);
  return {
    id: `sameind-${molecular}`,
    prompt: `Efni hefur reynsluformúluna {${lowest}}. Hver þessara getur verið sameindaformúla þess?`,
    hint: 'Styttu hverja formúlu fyrir sig eins mikið og hægt er.',
    options: [
      {
        id: molecular,
        text: molecular,
        correct: true,
        why: `{${molecular}} er {${lowest}} tekin ${factor} sinnum. Reynsluformúlan segir hlutföllin en ekki hve stór sameindin er.`,
      },
      ...wrong.map((other) => ({
        id: other,
        text: other,
        why: `Styttu {${other}} eins mikið og hægt er. Hver er þá reynsluformúlan?`,
      })),
    ],
  };
};

export const REYNSLA_REDUCE: readonly (readonly BlanksItem[])[] = [
  ['N₂O₄', 'C₂H₄', 'H₂O₂'],
  ['C₆H₆', 'P₄O₁₀', 'C₆H₁₄'],
  ['C₃H₈', 'N₂O₅', 'C₂H₆O'],
  ['C₆H₁₂O₆', 'C₂H₂O₄', 'C₄H₈O₂'],
  ['S₂Cl₂', 'P₄O₆', 'C₄H₁₀'],
].map((formulas) => formulas.map(reduceItem));

export const REYNSLA_CHOOSE: readonly ChoiceItem[] = [
  gives('CH₂', 'C₄H₈', ['C₂H₆', 'C₃H₈', 'CH₄']),
  gives('CH', 'C₂H₂', ['C₂H₄', 'C₄H₁₀', 'CH₄']),
  gives('CH₃O', 'C₂H₆O₂', ['CH₄O', 'C₂H₄O₂', 'C₃H₆O']),
];
