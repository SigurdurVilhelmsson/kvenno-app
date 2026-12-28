import { describe, expect, it } from 'vitest';

import { APPROXIMATION_THRESHOLD, reactionQuotient } from '@shared/engine/equilibrium';

import {
  SMALL_K,
  SMALL_LINES,
  SMALL_PERCENT,
  SMALL_START_WRITTEN,
  SMALL_X,
  TABLE_END,
  TABLE_K,
  TABLE_LINES,
  TABLE_REACTION,
  TABLE_ROWS,
} from '../data/ice-example';
import { halfUnit, sides, workOut } from './calculator';

/** Part 1's last page works two ICE tables. Every printed line is worked out again here. */
describe('the table solved in full', () => {
  const end = {
    left: workOut(TABLE_END.left.replace(' M', '')),
    formed: workOut(TABLE_END.formed.replace(' M', '')),
  };

  it('each line follows from the one above it', () => {
    const x = end.formed;
    const [first, second, third] = TABLE_LINES.map(sides);
    const [fourth, end4] = TABLE_LINES[3].replace(/[{}]/g, '').split(', svo x = ');
    // The equation from the table's last column, and its square root.
    expect(workOut(first[0], x)).toBeCloseTo(TABLE_K, 9);
    expect(workOut(second[0], x)).toBeCloseTo(workOut(second[2]), 9);
    expect(workOut(second[1])).toBeCloseTo(workOut(second[2]), 9);
    // x from it: multiplied out, gathered on one side, divided.
    expect(workOut(third[0], x)).toBeCloseTo(x, 9);
    expect(workOut(third[1], x)).toBeCloseTo(x, 9);
    const [left, right] = fourth.split(' = ');
    expect(workOut(left, x)).toBeCloseTo(workOut(right), 9);
    expect(workOut(end4.replace(' M', ''))).toBe(x);
  });

  it('ends where Q is K, with the amounts the text gives', () => {
    const amounts = { CO: end.left, 'H₂O': end.left, 'CO₂': end.formed, 'H₂': end.formed };
    expect(reactionQuotient(TABLE_REACTION, amounts)).toBeCloseTo(TABLE_K, 9);
    expect(end.left + end.formed).toBeCloseTo(workOut(TABLE_ROWS[0].initial), 9);
    expect(TABLE_END.percent).toBe(Math.round((end.formed / workOut(TABLE_ROWS[0].initial)) * 100));
  });

  it('is an example where x may not be dropped, since the page says so', () => {
    expect(TABLE_END.percent / 100).toBeGreaterThan(APPROXIMATION_THRESHOLD);
  });

  it('writes the table as part 3 does: nothing added to a zero', () => {
    expect(TABLE_ROWS.map((r) => [r.initial, r.change, r.equilibrium])).toEqual([
      ['0,090', '−x', '0,090 − x'],
      ['0,090', '−x', '0,090 − x'],
      ['0', '+x', 'x'],
      ['0', '+x', 'x'],
    ]);
  });
});

describe('the one where x may be dropped', () => {
  it('each line follows from the one above it', () => {
    const start = workOut(SMALL_START_WRITTEN.replace(' M', ''));
    const [first] = sides(SMALL_LINES[0]);
    expect(workOut(first, SMALL_X.exact) / SMALL_K).toBeCloseTo(1, 6);
    // With x gone from below the line.
    const [left, right] = SMALL_LINES[1].split('≈');
    expect(workOut(left, SMALL_X.approximate) / workOut(right)).toBeCloseTo(1, 9);
    expect(left).toContain(SMALL_START_WRITTEN.replace(' M', ''));
    const [twice, root, rounded] = SMALL_LINES[2].replace(/[{}]/g, '').split('≈');
    expect(workOut(twice, SMALL_X.approximate)).toBeCloseTo(workOut(root), 9);
    expect(Math.abs(workOut(root) - workOut(rounded))).toBeLessThan(halfUnit(rounded));
    const printed = SMALL_LINES[3].split('≈')[1].replace(' M', '').trim();
    expect(workOut(rounded) / 2).toBeCloseTo(workOut(printed), 9);
    expect(Math.abs(workOut(printed) - SMALL_X.approximate)).toBeLessThan(halfUnit(printed));
    expect(Math.abs(workOut(SMALL_PERCENT) - (100 * SMALL_X.exact) / start)).toBeLessThan(0.05001);
  });

  it('is under five per cent, and the two values of x print alike', () => {
    expect(workOut(SMALL_PERCENT) / 100).toBeLessThan(APPROXIMATION_THRESHOLD);
    expect(Math.abs(SMALL_X.approximate / SMALL_X.exact - 1)).toBeLessThan(0.02);
  });
});
