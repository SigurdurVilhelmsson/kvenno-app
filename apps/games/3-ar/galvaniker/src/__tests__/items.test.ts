import { describe, expect, it } from 'vitest';

import { numbersRight, orderRight, type NumberItem, type PracticeItem } from '@shared/components';
import type { Couple } from '@shared/data/electrode-potentials';
import { isBalanced } from '@shared/engine/cell';
import { coupleText, E } from '@shared/engine/potentials';
import { checkItems, equationsOf } from '@shared/testing/items';

import { BILUN_ITEMS } from '../data/bilun';
import { KERID_ITEMS } from '../data/kerid';
import { isLine, KERRITUN_ITEMS } from '../data/kerritun';
import { KERSPENNA_ITEMS } from '../data/kerspenna';
import { NERNST_ITEMS } from '../data/nernst';
import { AFOXARI_ORDER, OXARAR_ITEMS, OXARI_ORDER, ROWS, TAUGHT } from '../data/oxarar';
import { RAFHLODUR_ITEMS } from '../data/rafhlodur';
import { PROTECT_ROWS, TAERING_ITEMS } from '../data/taering';
import { kerritun, SIGNS } from '../engine/ker';

const ALL: readonly PracticeItem[] = [
  ...KERID_ITEMS,
  ...KERRITUN_ITEMS,
  ...OXARAR_ITEMS,
  ...KERSPENNA_ITEMS,
  ...NERNST_ITEMS,
  ...TAERING_ITEMS,
  ...RAFHLODUR_ITEMS,
  ...BILUN_ITEMS,
];
const item = (id: string) => ALL.find((i) => i.id === id)!;
const answer = (id: string) => (item(id) as NumberItem).fields[0].answer;

/** Every order of a list. */
const orders = <T>(things: readonly T[]): T[][] =>
  things.length < 2
    ? [[...things]]
    : things.flatMap((thing, i) =>
        orders([...things.slice(0, i), ...things.slice(i + 1)]).map((rest) => [thing, ...rest])
      );

checkItems(ALL);

it('writes only balanced equations, except where the student is to see that one is not', () => {
  expect(ALL.flatMap(equationsOf).filter((equation) => !isBalanced(equation))).toEqual([
    'Al + Pb²⁺ → Al³⁺ + Pb',
    '3Al + 2Pb²⁺ → 3Al³⁺ + 2Pb',
  ]);
});

describe('a typed answer', () => {
  it('is the one the two decimals beside the task give', () => {
    expect(answer('ni-ag')).toBeCloseTo(1.06, 9);
    expect(answer('al-ag')).toBeCloseTo(2.46, 9);
    expect(answer('n')).toBe(6);
    expect(answer('dg')).toBeCloseTo(-96.485, 3);
    expect(Math.log10(answer('k-ni-sn'))).toBeCloseTo(4.054, 3);
    expect(answer('k-ag-fe')).toBeCloseTo(3.21, 2);
    expect(answer('othekktur')).toBeCloseTo(E('Cd2+/Cd'), 9);
    expect(answer('e-af-k')).toBeCloseTo(0.296, 9);
    expect(answer('reikna-zn-cu')).toBeCloseTo(1.1296, 4);
    expect(answer('reikna-zn-ag')).toBeCloseTo(1.4416, 4);
    expect(answer('styrksker-spenna')).toBeCloseTo(0.0888, 4);
    expect(answer('ph')).toBeCloseTo(3.04, 2);
    expect(answer('cu-styrkur')).toBeCloseTo(9.1e-4, 5);
    expect(answer('tomt')).toBeCloseTo(37.16, 2);
    expect(answer('spenna')).toBeCloseTo(0.85, 9);
    expect(answer('ag-zn')).toBeCloseTo(-1.56, 9);
  });

  /** The answers a student who rounded on the way would type. */
  it('is right after ordinary rounding on the way', () => {
    const typed: Record<string, number[]> = {
      dg: [-96.5, -97, -96],
      'k-ni-sn': [1.1e4, 1.12e4, 10 ** 4.1],
      'k-ag-fe': [3.2, 3.16, 3.3],
      'e-af-k': [0.296, 0.3],
      'reikna-zn-cu': [1.13, 1.1296],
      'reikna-zn-ag': [1.44, 1.442],
      'styrksker-spenna': [0.089, 0.0888, 0.09],
      ph: [3, 3.04, 3.1],
      'cu-styrkur': [9e-4, 9.1e-4, 1e-3],
      tomt: [37, 37.2],
    };
    for (const [id, values] of Object.entries(typed)) {
      for (const value of values) {
        expect(numbersRight(item(id) as NumberItem, [value]), `${id}: ${value}`).toBe(true);
      }
    }
  });
});

describe('what a wrong entry is told', () => {
  const slip = (id: string, value: number) => (item(id) as NumberItem).slip([value]);

  it('names the slip that gives it', () => {
    expect(slip('ni-ag', 0.54)).toContain('lögð saman');
    expect(slip('ni-ag', -1.06)).toContain('formerkið');
    expect(slip('al-ag', 4.06)).toContain('margfaldað');
    expect(slip('n', 3)).toContain('stuðlana');
    expect(slip('dg', 96.5)).toContain('formerkið');
    expect(slip('dg', -48.2)).toContain('fjölda rafeindanna');
    expect(slip('dg', -96485)).toContain('júlum');
    expect(slip('k-ni-sn', 106)).toContain('vantar n');
    expect(slip('k-ni-sn', 4.05)).toContain('log K');
    expect(slip('k-ag-fe', 0.31)).toContain('öfugt');
    expect(slip('othekktur', 0.4)).toContain('formerkið');
    expect(slip('othekktur', 1.08)).toContain('katóða');
    expect(slip('e-af-k', 0.592)).toContain('vantar n');
    expect(slip('reikna-zn-cu', 1.07)).toContain('lækkar');
    expect(slip('reikna-zn-ag', 1.5)).toContain('öðru veldi');
    expect(slip('reikna-zn-ag', 1.68)).toContain('hækkar');
    expect(slip('styrksker-spenna', 0.178)).toContain('vantar n');
    expect(slip('ph', 6.08)).toContain('öðru veldi');
    expect(slip('ph', 1.52)).toContain('tveimur');
    expect(slip('cu-styrkur', 1100)).toContain('Þetta er Q');
    expect(slip('cu-styrkur', 0.0302)).toContain('vantar n');
    expect(slip('tomt', 18.6)).toContain('vantar n');
    expect(slip('spenna', -0.05)).toContain('lögð saman');
  });
});

describe('oxarar og afoxarar', () => {
  it('stand in the order of E°', () => {
    expect(OXARI_ORDER).toEqual(['Zn²⁺', 'Pb²⁺', 'Ag⁺', 'Br₂']);
    expect(AFOXARI_ORDER).toEqual(['Fe²⁺', 'Cu', 'Sn', 'Mg']);
    for (const one of OXARAR_ITEMS) {
      if (one.kind !== 'order') continue;
      expect([...one.things].sort()).toEqual([...one.order].sort());
      expect(one.things.join()).not.toBe(one.order.join());
      for (const picked of orders(one.order)) {
        if (!orderRight(one, picked)) {
          expect(one.slip(picked)).not.toContain(one.order.join(' < '));
        }
      }
    }
  });

  it('are chosen by their place in the rows beside the task', () => {
    const side = (couple: Couple, at: 0 | 1) => coupleText(couple).split('/')[at];
    const check = (id: string, rows: readonly Couple[], at: 0 | 1, than: Couple) => {
      const one = item(id);
      if (one.kind !== 'several') throw new Error(id);
      for (const option of one.options) {
        const couple = rows.find((row) => side(row, at) === option.text)!;
        // A stronger oxari stands higher than the pair it acts on, a stronger afoxari lower.
        const works = at === 0 ? E(couple) > E(than) : E(couple) < E(than);
        expect(Boolean(option.correct), `${id}: ${option.text}`).toBe(works);
      }
    };
    check('nikkel', ROWS.nikkel, 1, 'Ni2+/Ni');
    check('jodid', ROWS.jodid, 0, 'I2/I-');
    check('fornaranoda', PROTECT_ROWS, 1, 'Fe2+/Fe');
  });

  it('have rows only for tasks there are', () => {
    for (const id of Object.keys(ROWS))
      expect(
        OXARAR_ITEMS.some((one) => one.id === id),
        id
      ).toBe(true);
    expect(TAUGHT.length).toBeLessThan(10);
  });
});

describe('the pieces of a line', () => {
  it('hold every substance the line needs, platína always among them', () => {
    const built = KERRITUN_ITEMS.filter(isLine);
    expect(built.length).toBe(5);
    for (const one of built) {
      const needed = kerritun(one.halves).filter((p) => !SIGNS.some(({ sign }) => sign === p));
      for (const species of needed) expect(one.tray, one.id).toContain(species);
      expect(one.tray).toContain('Pt');
      expect(one.tray.length, one.id).toBeLessThanOrEqual(5);
    }
  });
});
