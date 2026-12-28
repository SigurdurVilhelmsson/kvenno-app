import { describe, expect, it } from 'vitest';

import { formatDecimal, formatScientific, parseStudentNumber } from '@shared/utils';

import {
  APPLY_PROBLEMS,
  EXPLORABLE_ACIDS,
  PRACTICE_PROBLEMS,
  exploreSeries,
} from '../data/problems';
import { measureSolution, niceScale } from '../engine/measure';

/**
 * Kanna's table claims that Ka comes out the same from every measurement. A student who works a
 * row through on a calculator has to find the same: with a two-decimal pH, 0,100 M ediksýra gives
 * 1,7 × 10⁻⁵ beside a column that says 1,8.
 */
const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const read = (text: string) =>
  parseStudentNumber(
    text.replace(
      / × 10(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/,
      (_, sign: string, digits: string) =>
        `e${sign ? '-' : ''}${[...digits].map((d) => SUPER.indexOf(d)).join('')}`
    )
  );

const ROWS = EXPLORABLE_ACIDS.flatMap((acid) =>
  exploreSeries(acid).map(({ concentration }) => ({
    acid,
    row: measureSolution(acid, concentration),
  }))
);

describe("Kanna's table", () => {
  it('covers every acid and concentration a student can measure', () => {
    expect(ROWS.length).toBeGreaterThan(20);
    for (const acid of EXPLORABLE_ACIDS) {
      expect(exploreSeries(acid).length, acid.id).toBeGreaterThanOrEqual(3);
    }
  });

  it('leaves out the solutions parts 2 and 3 ask about', () => {
    // The meter read 2,901 for 0,010 M maurasýra, which is the answer to one of part 3's problems.
    const offered = ROWS.map(({ acid, row }) => `${acid.id} ${row.c}`);
    const asked = [
      ...PRACTICE_PROBLEMS.map((p) => `${p.acid.id} ${p.concentration}`),
      ...APPLY_PROBLEMS.flatMap((p) => (p.acid ? [`${p.acid.id} ${p.concentration}`] : [])),
    ];
    expect(asked.length).toBeGreaterThan(10);
    expect(offered.filter((o) => asked.includes(o))).toEqual([]);
  });

  it('prints an [H⁺] that follows from the pH beside it', () => {
    for (const { acid, row } of ROWS) {
      const pH = read(formatDecimal(row.pH, 3));
      expect(formatScientific(10 ** -pH, 3), `${acid.id} ${row.c}`).toBe(
        formatScientific(row.x, 3)
      );
    }
  });

  it('prints a Ka that follows from the C and x beside it, and is the acid’s own', () => {
    for (const { acid, row } of ROWS) {
      const x = read(formatScientific(row.x, 3));
      const c = read(formatDecimal(row.c, 3));
      const ka = formatScientific((x * x) / (c - x), 2);
      expect(ka, `${acid.id} ${row.c}`).toBe(formatScientific(row.ka, 2));
      expect(ka, `${acid.id} ${row.c}`).toBe(formatScientific(acid.ka, 2));
    }
  });

  it('draws every share inside a scale that ends on a round number', () => {
    for (const acid of EXPLORABLE_ACIDS) {
      const shares = exploreSeries(acid).map((p) => measureSolution(acid, p.concentration).pct);
      const scale = niceScale(Math.max(...shares));
      expect(scale, acid.id).toBeGreaterThanOrEqual(Math.max(...shares));
      expect(scale, acid.id).toBeLessThanOrEqual(Math.max(...shares) * 2.5);
    }
  });
});
