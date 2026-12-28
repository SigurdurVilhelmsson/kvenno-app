/**
 * The two examples on part 1's last page: one ICE table solved in full, and one where x may be
 * dropped.
 *
 * Neither is posed in part 3. The first is the water-gas reaction from equal amounts of its two
 * reactants, chosen because its equation is a square on both sides, so a student follows it with
 * nothing but a square root and one linear equation. The second takes the constant for NO, which
 * is small, from equal amounts, for the same reason. Every number on the page comes from here
 * and from the shared engine; `ice-example.test.ts` works the printed lines out again.
 */
import { iceTable, type Amounts } from '@shared/engine/equilibrium';
import { formatDecimal } from '@shared/utils';

import { atEquilibrium, equationInX, given, power, writtenK } from '../engine/written';
import { reactionBy } from './reactions';

/** What each reactant starts at in the first example, in M. */
const START = 0.09;
/** And in the second. */
const SMALL_START = 0.1;

export const TABLE_REACTION = reactionBy('vatnsgas');
export const TABLE_K = TABLE_REACTION.constant!.value;
const TABLE_INITIAL: Amounts = { CO: START, 'H₂O': START, 'CO₂': 0, 'H₂': 0 };
const solved = iceTable(TABLE_REACTION, TABLE_INITIAL, TABLE_K);
const x = solved.extent;
const root = Math.sqrt(TABLE_K);

export const TABLE_ROWS = solved.rows.map((row) => {
  const sign = row.side === 'myndefni' ? '+' : '−';
  return {
    formula: row.formula,
    initial: given(row.initial),
    change: `${sign}${row.coefficient === 1 ? '' : row.coefficient}x`,
    equilibrium: atEquilibrium(row.initial, row.coefficient, sign),
  };
});

const three = (value: number) => formatDecimal(value, 3);

/** The equation in x, solved line by line. */
export const TABLE_LINES = [
  equationInX(TABLE_REACTION, TABLE_INITIAL, TABLE_K),
  `{x / (${given(START)} − x)} {= √${writtenK(TABLE_K)}} {= ${formatDecimal(root, 2)}}`,
  `{x = ${formatDecimal(root, 2)} · (${given(START)} − x)} {= ${three(root * START)} − ${formatDecimal(root, 2)}x}`,
  `{${formatDecimal(1 + root, 2)}x = ${three(root * START)}}, {svo x = ${three(x)} M}`,
];

/** The mixture at equilibrium, and how large a share of the start reacted. */
export const TABLE_END = {
  left: `${three(START - x)} M`,
  formed: `${three(x)} M`,
  percent: Math.round((x / START) * 100),
};

export const SMALL_REACTION = reactionBy('nituroxid');
export const SMALL_K = SMALL_REACTION.constant!.value;
const small = iceTable(SMALL_REACTION, { 'N₂': SMALL_START, 'O₂': SMALL_START, NO: 0 }, SMALL_K);
/** x with the `− x` dropped from both brackets below the line. */
const approximate = (Math.sqrt(SMALL_K) * SMALL_START) / 2;

export const SMALL_LINES = [
  equationInX(SMALL_REACTION, { 'N₂': SMALL_START, 'O₂': SMALL_START, NO: 0 }, SMALL_K),
  `{(2x)² / ${given(SMALL_START)}${power(2)}} {≈ ${writtenK(SMALL_K)}}`,
  `{2x ≈ ${given(SMALL_START)} · √(${writtenK(SMALL_K)})} {≈ ${formatDecimal(2 * approximate, 4)}}`,
  `x ≈ ${formatDecimal(approximate, 4)} M`,
];

export const SMALL_START_WRITTEN = `${given(SMALL_START)} M`;
/** The share of the start that reacts, in per cent, to one decimal. */
export const SMALL_PERCENT = formatDecimal(small.relativeChange * 100, 1);
/** Both values of x, for the test that holds them together. */
export const SMALL_X = { approximate, exact: small.extent };
