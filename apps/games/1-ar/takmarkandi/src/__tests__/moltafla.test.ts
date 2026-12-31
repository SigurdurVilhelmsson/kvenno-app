import { describe, expect, it } from 'vitest';

import { formatDecimal } from '@shared/utils';
import { judgeTarget } from '@shared/utils/labRun';

import {
  TABLE_EXAMPLE,
  TABLE_PROBLEMS,
  gramsTarget,
  limitingOptions,
  moles,
  rowAnswer,
  rowRight,
  rowSlip,
  tableOf,
} from '../data/moltafla';

const text = (values: number[]) => values.map((value) => String(value).replace('.', ','));

describe.each([...TABLE_PROBLEMS, TABLE_EXAMPLE])('$equation', (problem) => {
  const { species, limiting, excess } = problem;
  const rows = {
    breyting: text(species.map(({ change }) => change)),
    lok: text(species.map(({ end }) => end)),
  };

  it('balances: what is used and made keeps every atom', () => {
    const atoms = (product: boolean) => {
      const count: Record<string, number> = {};
      for (const one of species.filter((s) => s.product === product)) {
        for (const [, symbol, sub] of one.formula.matchAll(/([A-Z][a-z]?)([₀-₉]*)/g)) {
          const n = sub ? Number([...sub].map((d) => d.charCodeAt(0) - 0x2080).join('')) : 1;
          count[symbol] = (count[symbol] ?? 0) + n * one.coeff;
        }
      }
      return count;
    };
    expect(atoms(false)).toEqual(atoms(true));
  });

  it('leaves none of the limiting reactant and some of the other', () => {
    expect(limiting.end).toBe(0);
    expect(excess.end).toBeGreaterThan(0);
  });

  it.each(['breyting', 'lok'] as const)('marks the row %s, with a sign typed or not', (row) => {
    expect(rowRight(problem, row, rows[row])).toBe(true);
    expect(
      rowRight(
        problem,
        row,
        rows[row].map((entry) => `-${entry}`)
      )
    ).toBe(true);
    for (const at of species.keys()) {
      for (const other of ['99', '0,04', '0,05']) {
        const typed = rows[row].map((entry, index) => (index === at ? other : entry));
        expect(rowRight(problem, row, typed)).toBe(false);
        const said = rowSlip(problem, row, typed);
        expect(said).not.toMatch(/\d,\d/);
        expect(said).not.toContain(rowAnswer(problem, row));
      }
    }
  });

  it('marks the grams, and refuses nothing, double and half', () => {
    const target = gramsTarget(problem);
    expect(judgeTarget(target, target.printed.text).right).toBe(true);
    for (const factor of [0, 0.5, 2]) {
      expect(judgeTarget(target, formatDecimal(target.raw * factor, 2)).right).toBe(false);
    }
  });

  it('offers four different reasons, one of them right', () => {
    const options = limitingOptions(problem);
    expect(new Set(options.map(({ text: said }) => said)).size).toBe(4);
    expect(options.filter(({ correct }) => correct)).toHaveLength(1);
  });
});

it('has the smaller amount run out in half the problems only', () => {
  const smaller = TABLE_PROBLEMS.filter(({ limiting, excess }) => limiting.start < excess.start);
  expect(smaller).toHaveLength(2);
});

it('says what a wrong row shows', () => {
  const [first] = TABLE_PROBLEMS; // 2CO + O₂ → 2CO₂, 3,0 and 2,0 mól
  expect(rowSlip(first, 'breyting', ['2', '1', '2'])).toContain('Byrjaðu á CO');
  expect(rowSlip(first, 'breyting', ['3', '2', '3'])).toContain('O₂ klárast ekki');
  expect(rowSlip(first, 'breyting', ['3', '3', '3'])).toContain('í hlutfalli við stuðlana');
  expect(rowSlip(first, 'breyting', ['3', '6', '3'])).toContain('snýr öfugt');
  expect(rowSlip(first, 'lok', ['0', '3,5', '3'])).toContain('dregst frá');
  expect(rowSlip(first, 'lok', ['0', '1,5', '3'])).toContain('það sem eyddist');
});

it('refuses a problem in which nothing is left over, or a change is no whole tenth', () => {
  const make = (start: [number, number]) =>
    tableOf('x', [['CO', 2], ['O₂', 1]], [['CO₂', 2]], start, 'CO₂'); // prettier-ignore
  expect(() => make([4, 2])).toThrow();
  expect(() => make([0.5, 2])).toThrow();
});

it('writes nothing left as 0', () => expect(moles(0)).toBe('0'));
