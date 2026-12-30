import { describe, expect, it } from 'vitest';

import { ELECTRODE_POTENTIALS } from '@shared/data/electrode-potentials';

import { answerOf, numberSlip, working } from '../components/KerspennaScreen';
import {
  ACID_EXAMPLE,
  EXAMPLE_COUPLES,
  KANNA_COUPLES,
  KER_ITEMS,
  coupleLabel,
} from '../data/kerspenna';
import {
  cellHalves,
  closeTo,
  deltaG,
  ecell,
  electronsOf,
  electronsTransferred,
  imbalance,
  isBalanced,
  oxidationOf,
  spontaneousCell,
} from '../engine/kerspenna';

describe('cell potentials from the book’s table', () => {
  it('gives the Daniell cell 1,10 V and its ΔG° near −212 kJ', () => {
    const cell = spontaneousCell('Zn2+/Zn', 'Cu2+/Cu');
    expect(cell).toEqual({ cathode: 'Cu2+/Cu', anode: 'Zn2+/Zn' });
    expect(ecell(cell)).toBeCloseTo(1.0988, 4);
    expect(electronsTransferred(cell)).toBe(2);
    expect(deltaG(cell)).toBeCloseTo(-212.0, 1);
  });

  it('puts the higher E° at the katóða whatever order the couples come in', () => {
    expect(spontaneousCell('Cu2+/Cu', 'Ag+/Ag')).toEqual(spontaneousCell('Ag+/Ag', 'Cu2+/Cu'));
    for (const a of KANNA_COUPLES) {
      for (const b of KANNA_COUPLES) {
        expect(ecell(spontaneousCell(a, b))).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('reads n from the table and takes the least common multiple', () => {
    expect(electronsOf('Ag+/Ag')).toBe(1);
    expect(electronsOf('Al3+/Al')).toBe(3);
    expect(electronsTransferred({ cathode: 'Ni2+/Ni', anode: 'Al3+/Al' })).toBe(6);
    expect(electronsTransferred({ cathode: 'Fe3+/Fe2+', anode: 'I2/I-' })).toBe(2);
  });

  it('grades a potential to 0,011 V and an energy to 1 %', () => {
    expect(closeTo(1.1, 1.0988, 'V')).toBe(true);
    expect(closeTo(1.12, 1.0988, 'V')).toBe(false);
    expect(closeTo(-212.3, -212.03, 'kJ')).toBe(true);
    expect(closeTo(-106, -212.03, 'kJ')).toBe(false);
  });
});

describe('the balance check', () => {
  it('passes every half-reaction in the table', () => {
    for (const [couple, row] of Object.entries(ELECTRODE_POTENTIALS)) {
      expect(isBalanced(row.halfReaction), couple).toBe(true);
    }
  });

  it('names what is out of balance', () => {
    expect(imbalance('MnO₄⁻ + 8H⁺ + 3e⁻ → Mn²⁺ + 4H₂O')).toEqual({ atoms: [], charge: true });
    expect(imbalance('MnO₄⁻ + 4H⁺ + 5e⁻ → Mn²⁺ + 2H₂O').atoms).toEqual(['O']);
    expect(isBalanced('Cu(s) + 2Ag⁺(aq) → Cu²⁺(aq) + 2Ag(s)')).toBe(true);
  });
});

describe('a cell’s two half-reactions', () => {
  it('writes the one at the anóða backwards, multiplied until the electrons match', () => {
    expect(oxidationOf('Zn2+/Zn')).toBe('Zn → Zn²⁺ + 2e⁻');
    expect(cellHalves({ anode: 'Zn2+/Zn', cathode: 'Ag+/Ag' })).toEqual({
      anode: 'Zn → Zn²⁺ + 2e⁻',
      cathode: '2Ag⁺ + 2e⁻ → 2Ag',
    });
    expect(cellHalves({ anode: 'Al3+/Al', cathode: 'Cu2+/Cu' })).toEqual({
      anode: '2Al → 2Al³⁺ + 6e⁻',
      cathode: '3Cu²⁺ + 6e⁻ → 3Cu',
    });
  });

  it('keeps every pair of the table balanced', () => {
    for (const a of KANNA_COUPLES) {
      for (const b of KANNA_COUPLES) {
        if (a === b) continue;
        const { anode, cathode } = cellHalves(spontaneousCell(a, b));
        expect(isBalanced(anode), anode).toBe(true);
        expect(isBalanced(cathode), cathode).toBe(true);
      }
    }
  });
});

describe('the teaching pages', () => {
  it('work no example that is one of the questions', () => {
    const asked = KER_ITEMS.flatMap((item) =>
      item.kind === 'ecell' || item.kind === 'dg' ? [[...item.couples].sort().join()] : []
    );
    expect(asked).not.toContain([...EXAMPLE_COUPLES].sort().join());
    // The first page's voltmeter shows zinc and copper, whose potential no item asks for.
    const potentials = KER_ITEMS.filter((item) => item.kind === 'ecell');
    for (const item of potentials) {
      expect([...item.couples].sort()).not.toEqual(['Cu2+/Cu', 'Zn2+/Zn']);
    }
    const halves = KER_ITEMS.flatMap((item) => (item.kind === 'halfhvarf' ? [item.couple] : []));
    expect(halves).not.toContain(ACID_EXAMPLE.couple);
  });

  it('end the four steps in acid on the table’s own row', () => {
    const { steps, couple, from, to } = ACID_EXAMPLE;
    const lines = steps.map((step) => step.equation);
    expect(lines[0]).toBe(`${from} → ${to}`);
    expect(lines[3]).toBe(ELECTRODE_POTENTIALS[couple].halfReaction);
    // Each step mends what the line before it left: O, then H, then the charge alone.
    expect(imbalance(lines[0]).atoms).toEqual(['O']);
    expect(imbalance(lines[1]).atoms).toEqual(['H']);
    expect(imbalance(lines[2])).toEqual({ atoms: [], charge: true });
    expect(isBalanced(lines[3])).toBe(true);
  });
});

describe('the data', () => {
  it('writes couples as a student reads them', () => {
    expect(coupleLabel('Cr2O72-/Cr3+')).toBe('Cr₂O₇²⁻/Cr³⁺');
    expect(coupleLabel('I2/I-')).toBe('I₂/I⁻');
    expect(coupleLabel('Ag+/Ag')).toBe('Ag⁺/Ag');
  });

  it.each(KER_ITEMS.map((i) => [i.id, i] as const))(
    '%s is answerable and consistent',
    (_, item) => {
      const key = answerOf(item);
      if (item.kind === 'halfhvarf') {
        const values = item.options.map((o) => o.value);
        expect(new Set(values).size).toBe(4);
        expect(values.filter((v) => v === key)).toHaveLength(1);
        for (const o of item.options) {
          expect(isBalanced(o.value), o.value).toBe(o.value === key);
          if (o.value !== key) expect(o.slip).toBeTruthy();
        }
      }
      if (item.kind === 'stefna' || item.kind === 'dg') {
        expect(isBalanced(item.equation), item.equation).toBe(true);
      }
      if (item.kind === 'ecell' || item.kind === 'dg') {
        expect(typeof key).toBe('number');
        // Every graded number refuses 0, its own negative, double and half.
        for (const wrong of [0, -(key as number), 2 * (key as number), (key as number) / 2]) {
          expect(
            closeTo(wrong, key as number, item.kind === 'ecell' ? 'V' : 'kJ'),
            `${wrong}`
          ).toBe(false);
        }
      }
      expect(working(item).length).toBeGreaterThan(0);
    }
  );

  it('asks one direction that is not sjálfgengt', () => {
    expect(KER_ITEMS.filter((i) => i.kind === 'stefna').map(answerOf)).toEqual(['Já', 'Nei', 'Já']);
  });

  it('names the slips it can tell', () => {
    const ni = KER_ITEMS.find((i) => i.id === 'ecell-ni-cu')!;
    expect(numberSlip(ni, -0.59)).toMatch(/Formerkið/);
    expect(numberSlip(ni, 0.08)).toMatch(/lagðir E°-gildin saman/);
    const dg = KER_ITEMS.find((i) => i.id === 'dg-zn-cu')!;
    expect(numberSlip(dg, -106.0)).toMatch(/n vantar/);
    expect(numberSlip(dg, 212)).toMatch(/Formerkið/);
    expect(numberSlip(dg, -212030)).toMatch(/í J/);
  });
});
