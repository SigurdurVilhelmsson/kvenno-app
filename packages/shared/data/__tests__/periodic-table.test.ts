import { describe, expect, it } from 'vitest';

import { ATOMIC_MASSES } from '../elements';
import { capitalName, elementAt, elementOf, LAST_Z, PERIODIC_TABLE } from '../periodic-table';

describe('the whole periodic table', () => {
  it('holds 118 elements, each symbol and name once', () => {
    expect(LAST_Z).toBe(118);
    expect(new Set(PERIODIC_TABLE.map((e) => e.symbol)).size).toBe(118);
    expect(new Set(PERIODIC_TABLE.map((e) => e.name)).size).toBe(118);
    for (const e of PERIODIC_TABLE) {
      expect(e.symbol).toMatch(/^[A-Z][a-z]?$/);
      expect(e.name, e.symbol).toBe(e.name.toLowerCase());
    }
  });

  it('gives every square to one element', () => {
    const squares = PERIODIC_TABLE.map((e) => `${e.period}:${e.group ?? `f${e.inBlock}`}`);
    expect(new Set(squares).size).toBe(118);
  });

  it('has 2, 6, 10 and 14 squares in a whole row of each block', () => {
    const count = (period: number, block: string) =>
      PERIODIC_TABLE.filter((e) => e.period === period && e.block === block).length;
    for (const period of [6, 7]) {
      expect([
        count(period, 's'),
        count(period, 'p'),
        count(period, 'd'),
        count(period, 'f'),
      ]).toEqual([2, 6, 10, 14]);
    }
    expect([count(1, 's'), count(1, 'p')]).toEqual([2, 0]);
    expect([count(4, 'd'), count(5, 'd'), count(5, 'f')]).toEqual([10, 10, 0]);
  });

  it.each([
    ['H', 1, 1, 's'],
    ['He', 1, 18, 's'],
    ['B', 2, 13, 'p'],
    ['Sc', 4, 3, 'd'],
    ['Zn', 4, 12, 'd'],
    ['Zr', 5, 4, 'd'],
    ['Sb', 5, 15, 'p'],
    ['La', 6, null, 'f'],
    ['Yb', 6, null, 'f'],
    ['Lu', 6, 3, 'd'],
    ['Au', 6, 11, 'd'],
    ['Rn', 6, 18, 'p'],
    ['Ac', 7, null, 'f'],
    ['Lr', 7, 3, 'd'],
    ['Og', 7, 18, 'p'],
  ])('puts %s in period %i, group %s, block %s', (symbol, period, group, block) => {
    expect(elementOf(symbol)).toMatchObject({ period, group, block });
  });

  it('numbers the f row from lanþan to ytterbíum', () => {
    expect(elementAt(57)).toMatchObject({ symbol: 'La', inBlock: 1 });
    expect(elementAt(60)).toMatchObject({ symbol: 'Nd', inBlock: 4 });
    expect(elementAt(70)).toMatchObject({ symbol: 'Yb', inBlock: 14 });
  });

  it('knows every element the table of atomic masses has', () => {
    for (const symbol of Object.keys(ATOMIC_MASSES)) expect(() => elementOf(symbol)).not.toThrow();
  });

  it('writes a name that stands alone with a capital', () => {
    expect(capitalName(elementOf('Al'))).toBe('Ál');
    expect(capitalName(elementOf('Tl'))).toBe('Þallíum');
  });
});
