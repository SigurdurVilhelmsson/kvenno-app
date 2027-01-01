import { describe, expect, it } from 'vitest';

import { numbersRight, withVersions, type NumberItem, type PracticeItem } from '@shared/components';
import type { Couple } from '@shared/data/electrode-potentials';
import { isBalanced } from '@shared/engine/cell';
import { coupleText, E } from '@shared/engine/potentials';
import { checkItems, equationsOf } from '@shared/testing/items';

import { RAFHUDUN_ITEMS } from '../data/rafhudun';
import { RAFKERID_ITEMS } from '../data/rafkerid';
import { MASS_ORDER, STEPS, STRAUMUR_ITEMS } from '../data/straumur';
import { NII2_VOLTAGE, PLATE_ORDER, ROWS, TAUGHT, VATNSLAUSNIR_ITEMS } from '../data/vatnslausnir';

const ALL: readonly PracticeItem[] = [
  ...RAFKERID_ITEMS,
  ...VATNSLAUSNIR_ITEMS,
  ...STRAUMUR_ITEMS,
  ...RAFHUDUN_ITEMS,
];
const number = (id: string, from: readonly PracticeItem[] = ALL) =>
  from.find((i) => i.id === id && i.kind === 'number') as NumberItem;

checkItems(ALL);

it('writes only balanced equations', () => {
  expect(ALL.flatMap(equationsOf).filter((equation) => !isBalanced(equation))).toEqual([]);
});

describe('a typed answer', () => {
  it('is the one the numbers beside the task give', () => {
    const keys: Record<string, [number, number]> = {
      hlutfall: [2, 9],
      spenna: [0.8, 9],
      q: [1800, 9],
      'mol-e': [0.0933, 4],
      krom: [1.94, 2],
      nikkel: [91.3, 1],
      al: [29.8, 1],
      klorgas: [4.18, 2],
      gull: [3, 9],
      hlutur: [80.1, 1],
      co2: [3, 9],
      orka: [13.4, 1],
    };
    for (const [id, [value, digits]] of Object.entries(keys)) {
      expect(number(id).fields[0].answer, id).toBeCloseTo(value, digits);
    }
    expect(ALL.filter((i) => i.kind === 'number')).toHaveLength(Object.keys(keys).length);
  });

  /** The answers a student who rounded on the way would type. */
  it('is right after ordinary rounding on the way', () => {
    const typed: Record<string, number[]> = {
      'mol-e': [0.093, 0.0933],
      krom: [1.92, 1.94, 1.95],
      nikkel: [91, 91.3, 92],
      al: [29.7, 30],
      klorgas: [4.2, 4.18, 4.14],
      gull: [3, 3.05],
      hlutur: [80, 79.8, 80.5],
      orka: [13.4, 13.3, 13.5],
    };
    for (const [id, values] of Object.entries(typed)) {
      for (const value of values) {
        expect(numbersRight(number(id), [value]), `${id}: ${value}`).toBe(true);
      }
    }
  });
});

describe('what a wrong entry is told', () => {
  it('names the slip that gives it', () => {
    const told: [string, number, string][] = [
      ['hlutfall', 4, 'Hve margar rafeindir losna'],
      ['hlutfall', 8, 'fleiri eða færri'],
      ['spenna', 0.28, 'lögð saman'],
      ['spenna', -0.8, 'E° hvarfsins'],
      ['q', 30, 'mínútum'],
      ['q', 800, 'deilt með straumnum'],
      ['mol-e', 0.00155, 'sekúndum'],
      ['mol-e', 10.7, 'F deilt'],
      ['krom', 5.82, 'einni rafeind'],
      ['krom', 17.5, 'margfaldað með þremur'],
      ['krom', 0.0323, 'sekúndum'],
      ['nikkel', 5480, 'í sekúndum'],
      ['nikkel', 45.7, 'einni rafeind'],
      ['nikkel', 1.52, 'klukkustundum'],
      ['al', 9.93, 'einni rafeind'],
      ['al', 1788, 'sekúndum'],
      ['al', 3.31, 'deilt með þremur'],
      ['klorgas', 8.36, 'einni rafeind'],
      ['klorgas', 0.187, 'mólin af klóri'],
      ['gull', 0.333, 'Snúðu hlutfallinu'],
      ['hlutur', 0.8, 'prósentum'],
      ['hlutur', 40, 'einni rafeind'],
      ['hlutur', 125, 'teljara'],
      ['co2', 12, 'mólin af rafeindum'],
      ['orka', 2.98, 'vantar spennuna'],
      ['orka', 0.66, 'deilt með spennunni'],
    ];
    for (const [id, value, words] of told) {
      expect(number(id).slip([value]), `${id}: ${value}`).toContain(words);
    }
  });
});

describe('the table of E°', () => {
  it('decides what plates out, and in which order', () => {
    expect(PLATE_ORDER).toEqual(['Ag⁺', 'Cu²⁺', 'Ni²⁺', 'Zn²⁺']);
    expect(NII2_VOLTAGE).toBeCloseTo(0.8, 9);
  });

  it('decides which metals can be had from water', () => {
    const one = VATNSLAUSNIR_ITEMS.find((i) => i.id === 'malmar')!;
    if (one.kind !== 'several') throw new Error('malmar');
    for (const option of one.options) {
      const ion = option.text.split('úr ')[1];
      const couple = ROWS.malmar.find((row) => coupleText(row).startsWith(ion))!;
      expect(Boolean(option.correct), option.text).toBe(E(couple) > E('H2O/H2'));
    }
  });

  it('stands with the highest first, beside tasks there are', () => {
    const falls = (rows: readonly Couple[]) =>
      rows.every((row, i) => i === 0 || E(rows[i - 1]) > E(row));
    expect(falls(TAUGHT)).toBe(true);
    for (const [id, rows] of Object.entries(ROWS)) {
      expect(falls(rows), id).toBe(true);
      expect(
        VATNSLAUSNIR_ITEMS.flatMap(withVersions).some((one) => one.id === id),
        id
      ).toBe(true);
    }
  });
});

describe('grams for the same charge', () => {
  it('follow the molar mass shared among the electrons, not the molar mass alone', () => {
    expect(MASS_ORDER).toEqual(['Al³⁺', 'Cu²⁺', 'Au³⁺', 'Ag⁺']);
  });

  it('are worked out in four steps before the practice', () => {
    expect(STEPS.map(({ working }) => working.replace(/[{}]/g, '').split(' = ')[1])).toEqual([
      '3600 C',
      '0,0373 mól',
      '0,0187 mól',
      '1,19 g',
    ]);
  });
});
