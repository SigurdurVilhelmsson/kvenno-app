import { describe, expect, it } from 'vitest';

import { STANDARD_ENTROPY } from '@shared/data/thermo';

import {
  answerText,
  CHANGES,
  COMPARED,
  countText,
  entropyOf,
  EVEN_NOTE,
  GROUP_ORDER,
  HINT,
  ITEMS,
  LARGEST_WITHOUT,
  PICTURED,
  RESULT,
  SIGN_SLIP,
  SIGNS,
  slipText,
  SMALLEST_WITH_GAS,
  sumText,
  valuesOf,
} from '../data/formerki';
import {
  changeOf,
  changeSlip,
  gasMoles,
  hasGas,
  signOf,
  type Change,
  type ChangeSlip,
  type Equation,
} from '../utils/entropy-sign';

/**
 * Formerki ΔS: the reading of an equation, the twelve equations, and what is said about them.
 * The answers are written out here once, by hand, against what the engine derives.
 */

const byId = (id: string) => {
  const item = ITEMS.find((i) => i.id === id);
  if (!item) throw new Error(`No item ${id}`);
  return item;
};

const plain = (text: string) => text.replace(/[{}]/g, '');

describe('the reading of an equation', () => {
  it.each([
    ['vatn-gufar', 'gasUp', 'plus'],
    ['salt-leysist', 'solidGoes', 'plus'],
    ['ammoniak', 'gasDown', 'minus'],
    ['nituroxid', 'gasEven', 'unclear'],
    ['is-bradnar', 'solidGoes', 'plus'],
    ['silfurklorid', 'solidForms', 'minus'],
    ['kolefni', 'gasUp', 'plus'],
    ['vetnisklorid', 'gasEven', 'unclear'],
    ['brennisteinstrioxid', 'gasDown', 'minus'],
    ['metan-gufa', 'gasEven', 'unclear'],
    ['metan-vatn', 'gasDown', 'minus'],
    ['bensen', 'gasUp', 'plus'],
  ] as const)('%s is %s, %s', (id, change, sign) => {
    const read = changeOf(byId(id));
    expect(read).toBe(change);
    expect(signOf(read)).toBe(sign);
  });

  it('covers every item, and refuses an equation the rules are silent on', () => {
    expect(ITEMS).toHaveLength(12);
    expect(new Set(ITEMS.map(({ id }) => id)).size).toBe(12);
    const mixing: Equation = {
      reactants: [{ coefficient: 1, formula: 'H₂O', phase: 'l' }],
      products: [{ coefficient: 1, formula: 'H₂O', phase: 'l' }],
    };
    expect(() => changeOf(mixing)).toThrow(RangeError);
  });

  it('is balanced: every element, and the charge', () => {
    const SUB = '₀₁₂₃₄₅₆₇₈₉';
    for (const item of ITEMS) {
      const total = (side: Equation['reactants']) => {
        const count: Record<string, number> = {};
        for (const { coefficient, formula } of side) {
          const bare = formula.replace(/[⁺⁻]/g, '');
          for (const [, element, digits] of bare.matchAll(/([A-Z][a-z]?)([₀-₉]*)/g)) {
            const n = digits ? Number([...digits].map((d) => SUB.indexOf(d)).join('')) : 1;
            count[element] = (count[element] ?? 0) + coefficient * n;
          }
          const charge = [...formula].reduce((q, c) => q + (c === '⁺' ? 1 : c === '⁻' ? -1 : 0), 0);
          count.charge = (count.charge ?? 0) + coefficient * charge;
        }
        return count;
      };
      expect(total(item.reactants), item.id).toEqual(total(item.products));
    }
  });
});

describe('what the table says of the reading', () => {
  it('has the sign the reading gives, wherever the reading gives one', () => {
    for (const item of ITEMS) {
      const sign = signOf(changeOf(item));
      if (sign === 'plus') expect(entropyOf(item), item.id).toBeGreaterThan(0);
      if (sign === 'minus') expect(entropyOf(item), item.id).toBeLessThan(0);
    }
  });

  it('goes both ways where the moles of gas are equal, which is why that is hard to predict', () => {
    const even = valuesOf('gasEven');
    expect(even.some((value) => value > 0)).toBe(true);
    expect(even.some((value) => value < 0)).toBe(true);
  });

  it('is larger whenever the moles of gas change than whenever they do not', () => {
    expect(SMALLEST_WITH_GAS).toBeGreaterThan(LARGEST_WITHOUT);
    expect(SMALLEST_WITH_GAS).toBeCloseTo(118.8, 1);
    expect(LARGEST_WITHOUT).toBeCloseTo(43.4, 1);
    expect(plain(RESULT.closing)).toContain('yfir 118 J/(mól·K)');
    expect(plain(RESULT.closing)).toContain('undir 44 J/(mól·K)');
    expect(GROUP_ORDER.flatMap(valuesOf)).toHaveLength(ITEMS.length);
  });

  it('puts every gas on the teaching page above everything that is not one', () => {
    const least = Math.min(...COMPARED.filter(({ gas }) => gas).map(({ value }) => value));
    const most = Math.max(...COMPARED.filter(({ gas }) => !gas).map(({ value }) => value));
    expect(least).toBeGreaterThan(2 * most);
    expect(COMPARED.map(({ value }) => value)).toEqual(
      [...COMPARED.map(({ value }) => value)].sort((a, b) => a - b)
    );
  });
});

describe('the run', () => {
  it('never repeats an answer, and shows each kind before the pictures end or soon after', () => {
    const changes = ITEMS.map(changeOf);
    changes.slice(1).forEach((change, i) => expect(change).not.toBe(changes[i]));
    // The four pictured items meet the four readings a picture can show.
    expect(new Set(changes.slice(0, PICTURED)).size).toBe(PICTURED);
    expect(new Set(changes).size).toBe(CHANGES.length);
  });

  it('asks each sign several times', () => {
    const count = (sign: string) => ITEMS.filter((i) => signOf(changeOf(i)) === sign).length;
    expect(SIGNS.map(({ id }) => count(id))).toEqual([5, 4, 3]);
  });

  it('holds an equation that counting every mole gets wrong', () => {
    const trapped = ITEMS.filter((item) =>
      CHANGES.some(({ id }) => changeSlip(item, id) === 'countedAll')
    );
    expect(trapped.map(({ id }) => id)).toContain('kolefni');
  });
});

describe('what is said of a wrong reading', () => {
  it.each([
    ['salt-leysist', 'gasUp', 'noGas'],
    ['silfurklorid', 'solidGoes', 'backwards'],
    ['ammoniak', 'solidForms', 'noSolid'],
    ['kolefni', 'solidGoes', 'solidFirst'],
    ['kolefni', 'gasDown', 'countedAll'],
    ['ammoniak', 'gasUp', 'miscount'],
  ] as [string, Change, ChangeSlip][])('%s read as %s: %s', (id, picked, slip) => {
    expect(changeSlip(byId(id), picked)).toBe(slip);
  });

  it('is nothing for the right reading and something for every other', () => {
    for (const item of ITEMS) {
      for (const { id } of CHANGES) {
        expect(changeSlip(item, id) === null, `${item.id} ${id}`).toBe(id === changeOf(item));
      }
    }
  });

  it('never names the answer on a first try', () => {
    const slips: ChangeSlip[] = [
      'noGas',
      'noSolid',
      'solidFirst',
      'backwards',
      'countedAll',
      'miscount',
    ];
    for (const text of [...slips.map(slipText), SIGN_SLIP]) {
      expect(text).not.toMatch(/ΔS [<>] 0/);
      for (const { label } of [...CHANGES, ...SIGNS]) expect(text).not.toContain(label);
    }
  });

  it('gives in the hint the rule alone: no number, and nothing of the item', () => {
    const hint = plain(HINT.join(' ')).replace(/ΔS [<>] 0/g, '');
    expect(hint).not.toMatch(/\d/);
  });
});

describe('what is printed with the answer', () => {
  it('names the reading and the sign', () => {
    expect(answerText(byId('ammoniak'))).toBe('Rétt svar: Mólum af gasi fækkar, og ΔS < 0.');
    expect(answerText(byId('nituroxid'))).toBe(
      'Rétt svar: Jafn mörg mól af gasi, og þá er erfitt að spá fyrir um formerkið.'
    );
  });

  it('counts the gas, or says there is none', () => {
    expect(plain(countText(byId('bensen')))).toBe('Mól af gasi: 15 fyrir, 18 eftir.');
    expect(countText(byId('salt-leysist'))).toMatch(/^Ekkert gas/);
    for (const item of ITEMS) {
      const [before, after] = gasMoles(item);
      if (hasGas(item)) expect(countText(item)).toContain(`${before} fyrir`);
      if (hasGas(item)) expect(countText(item)).toContain(`${after} eftir`);
    }
    expect(EVEN_NOTE).toMatch(/sker ekki úr/);
  });

  it('prints a sum that adds up from the numbers printed in it', () => {
    const number = (text: string) => Number(text.replace(',', '.').replace('−', '-'));
    for (const item of ITEMS) {
      const [, working, value] = plain(sumText(item)).match(/^ΔS°? = (.*) = (.*) J\/\(mól·K\)$/)!;
      let total: number;
      if (item.melting) {
        const [heat, kelvin] = [...working.matchAll(/\d+/g)].map(([n]) => Number(n));
        total = heat / kelvin;
      } else {
        const side = (text: string) =>
          text
            .replace(/[()]/g, '')
            .split(' + ')
            .map((part) =>
              part
                .split(' · ')
                .map(number)
                .reduce((a, b) => a * b, 1)
            )
            .reduce((a, b) => a + b, 0);
        const [products, reactants] = working.split(' − ');
        total = side(products) - side(reactants);
      }
      expect(Math.abs(total - number(value.replace('+', ''))), item.id).toBeLessThan(0.0501);
      expect(value, item.id).toMatch(/^[+−]\d+,\d$/);
    }
  });

  it('takes every entropy from the book’s table, the ice apart', () => {
    for (const item of ITEMS.filter((i) => !i.melting)) {
      for (const { formula, phase } of [...item.reactants, ...item.products]) {
        expect(STANDARD_ENTROPY[`${formula}(${phase})`], `${formula}(${phase})`).toBeDefined();
      }
    }
    expect(ITEMS.filter((i) => i.melting).map(({ id }) => id)).toEqual(['is-bradnar']);
  });
});
