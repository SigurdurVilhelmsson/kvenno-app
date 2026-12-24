import { describe, expect, it } from 'vitest';

import { ATOMIC_MASSES } from '@shared/data/elements';
import { formatDecimal, molarMassOf } from '@shared/utils';

import {
  COEFFICIENTS,
  GROUPS,
  GROUP_HEADINGS,
  ITEM_COUNT,
  MASS_ELEMENTS,
  MOLAR_TOLERANCE,
  PRODUCTS,
  REACTANTS,
  ROUNDED_EARLY,
  SPECIES,
  TOLERANCE,
  UNREADABLE,
  WEIGHED_SALT,
  answerText,
  atomCounts,
  atomicMass,
  chainFor,
  choiceReason,
  equationText,
  formulaOf,
  groupCells,
  groupLabel,
  itemIndex,
  itemsFor,
  judge,
  judgeEquation,
  labStatus,
  massTotals,
  molarMass,
  predictionFor,
  weighedFormulaOf,
  type BenchItem,
  type Chain,
  type GroupId,
  type ItemType,
  type ReactantId,
  type Species,
  type Typed,
} from '../data/alOgKopar';
import type { Reaction } from '../types';
import { solveMassYield } from '../utils/yield';

const group = (id: GroupId) => GROUPS.find((g) => g.id === id)!;
const chain = (id: GroupId) => chainFor(group(id));
const item = (c: Chain, type: ItemType): BenchItem => itemsFor(c).find((it) => it.type === type)!;
const IDS: GroupId[] = [1, 2, 3, 4, 5, 6];
const TYPED: ItemType[] = ['molarMass', 'startMoles', 'used', 'formed', 'left', 'endMasses'];

/** A number as a student types it, with a decimal comma. */
const text = (value: number): string => String(value).replace('.', ',');

describe('the equation', () => {
  it('finds the lowest whole coefficients from the formulas', () => {
    expect(COEFFICIENTS).toEqual({ al: 2, salt: 3, alcl3: 2, cu: 3 });
    expect(equationText()).toBe('2Al + 3CuCl₂ → 2AlCl₃ + 3Cu');
    expect(atomCounts(COEFFICIENTS)).toEqual([
      { element: 'Al', left: 2, right: 2 },
      { element: 'Cu', left: 3, right: 3 },
      { element: 'Cl', left: 6, right: 6 },
    ]);
  });

  it('marks only the balanced, reduced equation right', () => {
    expect(judgeEquation(COEFFICIENTS).right).toBe(true);
    for (const given of [
      { al: 1, salt: 1, alcl3: 1, cu: 1 },
      { al: 2, salt: 3, alcl3: 2, cu: 2 },
      { al: 3, salt: 2, alcl3: 3, cu: 2 },
      { al: 4, salt: 6, alcl3: 4, cu: 6 },
    ]) {
      expect(judgeEquation(given).right).toBe(false);
    }
  });

  it('says where the atoms differ, and never the coefficients', () => {
    const first = judgeEquation({ al: 1, salt: 1, alcl3: 1, cu: 1 });
    expect(first.hint).toContain('Cl (2 vinstra megin, 3 hægra megin)');
    expect(first.hint).not.toContain('Al (');
    const doubled = judgeEquation({ al: 4, salt: 6, alcl3: 4, cu: 6 });
    expect(doubled.hint).toMatch(/lægstu heilu tölurnar/);
    for (const verdict of [first, doubled]) {
      expect(verdict.hint).not.toContain(equationText());
      expect(verdict.hint).not.toMatch(/3\s?CuCl₂|2\s?AlCl₃/);
    }
  });
});

describe('the salt', () => {
  it('is weighed with its crystal water and written without it in the equation', () => {
    // The jar holds the dihydrate (Siggi, 2026-12-23): the balance, the molar
    // mass and the grams left over are the hydrate's, the equation's is CuCl₂.
    expect(WEIGHED_SALT.formula).toBe('CuCl₂·2H₂O');
    expect(WEIGHED_SALT.name).toBe('kopar(II)klóríð díhýdrat');
    expect(WEIGHED_SALT.dative).toBe('kopar(II)klóríð díhýdrati');
    expect(formulaOf('salt')).toBe('CuCl₂');
    expect(SPECIES.map(weighedFormulaOf)).toEqual(['Al', 'CuCl₂·2H₂O', 'AlCl₃', 'Cu']);
    expect(equationText()).not.toContain('H₂O');
  });
});

describe('molar masses', () => {
  it('prints each to two decimals from the shared atomic masses', () => {
    expect(SPECIES.map((s) => `${weighedFormulaOf(s)} ${molarMass(s).text}`)).toEqual([
      'Al 26,98',
      'CuCl₂·2H₂O 170,48',
      'AlCl₃ 133,33',
      'Cu 63,55',
    ]);
    for (const species of SPECIES) {
      expect(molarMass(species).value).toBeCloseTo(molarMassOf(weighedFormulaOf(species)), 2);
    }
  });

  it('gives the atomic masses of every element weighed, as a periodic table prints them', () => {
    expect(MASS_ELEMENTS.map((element) => `${element} ${atomicMass(element).text}`)).toEqual([
      'Al 26,98',
      'Cu 63,55',
      'Cl 35,45',
      'H 1,008',
      'O 16,00',
    ]);
  });

  it('a compound is the sum of its atoms as printed, so the sum can be done by hand', () => {
    const mass = (element: Parameters<typeof atomicMass>[0]) => atomicMass(element).value;
    const water = 2 * mass('H') + mass('O');
    const twoDecimals = (value: number) => Number(value.toFixed(2));
    expect(twoDecimals(mass('Cu') + 2 * mass('Cl') + 2 * water)).toBe(molarMass('salt').value);
    expect(twoDecimals(mass('Al') + 3 * mass('Cl'))).toBe(molarMass('alcl3').value);
    // The water is 36,03 g of each mole of the salt: left out, the sum is CuCl₂'s.
    expect(twoDecimals(mass('Cu') + 2 * mass('Cl'))).toBe(134.45);
  });
});

/**
 * The six groups' tables, worked out apart from the game, line by line from the
 * printed values with half-way values rounded up: 2,00 g of CuCl₂·2H₂O at
 * 170,48 g/mól is 0,0117 mól, and so on down each column. Group 4's 0,0278 is
 * 0,0185 × 3/2 = 0,02775, which a float holds a hair under. Group 3's 0,0008
 * is 0,0147 − 0,0139, a difference of two close numbers that keeps one figure.
 *
 * `water` is the crystal water of the salt that reacted (36,03 g for each
 * mole): it was on the balance at the start and stands in no column at the end.
 */
const TABLE: Record<
  GroupId,
  {
    start: [string, string];
    quotient: [string, string];
    limiting: ReactantId;
    change: [string, string, string, string];
    left: string;
    endMass: { alcl3: string; cu: string; left: string };
    total: { start: string; end: string; water: string };
  }
> = {
  1: {
    start: ['0,0371', '0,0117'],
    quotient: ['0,0186', '0,00390'],
    limiting: 'salt',
    change: ['0,00780', '0,0117', '0,00780', '0,0117'],
    left: '0,0293',
    endMass: { alcl3: '1,04', cu: '0,74', left: '0,79' },
    total: { start: '3,00', end: '2,57', water: '0,42' },
  },
  2: {
    start: ['0,0185', '0,0117'],
    quotient: ['0,00925', '0,00390'],
    limiting: 'salt',
    change: ['0,00780', '0,0117', '0,00780', '0,0117'],
    left: '0,0107',
    endMass: { alcl3: '1,04', cu: '0,74', left: '0,29' },
    total: { start: '2,50', end: '2,07', water: '0,42' },
  },
  3: {
    start: ['0,00927', '0,0147'],
    quotient: ['0,00464', '0,00490'],
    limiting: 'al',
    change: ['0,00927', '0,0139', '0,00927', '0,0139'],
    left: '0,0008',
    endMass: { alcl3: '1,24', cu: '0,88', left: '0,14' },
    total: { start: '2,75', end: '2,26', water: '0,50' },
  },
  4: {
    start: ['0,0185', '0,0352'],
    quotient: ['0,00925', '0,0117'],
    limiting: 'al',
    change: ['0,0185', '0,0278', '0,0185', '0,0278'],
    left: '0,0074',
    endMass: { alcl3: '2,47', cu: '1,77', left: '1,26' },
    total: { start: '6,50', end: '5,50', water: '1,00' },
  },
  5: {
    start: ['0,0371', '0,0293'],
    quotient: ['0,0186', '0,00977'],
    limiting: 'salt',
    change: ['0,0195', '0,0293', '0,0195', '0,0293'],
    left: '0,0176',
    endMass: { alcl3: '2,60', cu: '1,86', left: '0,47' },
    total: { start: '6,00', end: '4,93', water: '1,06' },
  },
  6: {
    start: ['0,00927', '0,0352'],
    quotient: ['0,00464', '0,0117'],
    limiting: 'al',
    change: ['0,00927', '0,0139', '0,00927', '0,0139'],
    left: '0,0213',
    endMass: { alcl3: '1,24', cu: '0,88', left: '3,63' },
    total: { start: '6,25', end: '5,75', water: '0,50' },
  },
};

describe('the six groups', () => {
  it('carries the masses of the worksheet, with 2,50 g of salt for hópur 3', () => {
    // Siggi, 2026-12-24: hópur 3 weighs 2,50 g of the salt, where the printed sheet says 2,00 g.
    expect(GROUPS.map((g) => `${g.id}: ${g.al} / ${g.salt}`)).toEqual([
      '1: 1,00 / 2,00',
      '2: 0,50 / 2,00',
      '3: 0,25 / 2,50',
      '4: 0,50 / 6,00',
      '5: 1,00 / 5,00',
      '6: 0,25 / 6,00',
    ]);
    expect(groupLabel(group(3))).toBe('Hópur 3: 0,25 g ál og 2,50 g kopar(II)klóríð díhýdrat');
    expect(GROUP_HEADINGS).toEqual(['Hópur', 'Massi áls', 'Massi CuCl₂·2H₂O']);
    expect(groupCells(group(3))).toEqual(['Hópur 3', '0,25 g', '2,50 g']);
  });

  it.each(IDS)('prints the table of hópur %i line by line', (id) => {
    const c = chain(id);
    const want = TABLE[id];
    expect([c.start.al.text, c.start.salt.text]).toEqual(want.start);
    expect([c.quotient.al.text, c.quotient.salt.text]).toEqual(want.quotient);
    expect(c.limiting).toBe(want.limiting);
    expect(c.excess).not.toBe(c.limiting);
    expect(SPECIES.map((s) => c.change[s].text)).toEqual(want.change);
    expect(c.end[c.limiting].text).toBe('0');
    expect(c.end[c.excess].text).toBe(want.left);
    expect(c.end.alcl3).toEqual(c.change.alcl3);
    expect(c.end.cu).toEqual(c.change.cu);
    expect(c.endMass[c.limiting].text).toBe('0');
    expect(c.endMass.alcl3.text).toBe(want.endMass.alcl3);
    expect(c.endMass.cu.text).toBe(want.endMass.cu);
    expect(c.endMass[c.excess].text).toBe(want.endMass.left);
  });

  it.each(IDS)(
    'finds the mass hópur %i weighed again at the end, the crystal water counted',
    (id) => {
      const totals = massTotals(chain(id));
      expect(totals.start.text).toBe(TABLE[id].total.start);
      expect(totals.end.text).toBe(TABLE[id].total.end);
      expect(totals.water.text).toBe(TABLE[id].total.water);
      // The lines are rounded one by one, so the sum may be a digit or two off in the last place.
      const missing = totals.start.value - totals.end.value - totals.water.value;
      expect(Math.abs(missing)).toBeLessThan(0.025);
      expect(totals.end.value).toBeLessThan(totals.start.value);
    }
  );

  it.each(IDS)('agrees with the exact calculation for hópur %i', (id) => {
    // The game's own engine, with every digit carried: the same limiting
    // reactant, and a yield and a remainder the printed table lands beside.
    const reaction: Reaction = {
      id: 'al-og-kopar',
      equation: equationText(),
      reactant1: { formula: formulaOf('al'), coeff: COEFFICIENTS.al, color: '' },
      // The engine weighs what it is given, so it is given the salt as the jar holds it.
      reactant2: { formula: weighedFormulaOf('salt'), coeff: COEFFICIENTS.salt, color: '' },
      products: PRODUCTS.map((p) => ({ formula: formulaOf(p), coeff: COEFFICIENTS[p], color: '' })),
      difficulty: 'hard',
    };
    const c = chain(id);
    const exact = solveMassYield(reaction, c.mass.al.value, c.mass.salt.value, 0.1, 'AlCl₃');
    expect(exact.limitingFormula).toBe(weighedFormulaOf(c.limiting));
    expect(exact.excessFormula).toBe(weighedFormulaOf(c.excess));
    expect(Math.abs(c.endMass.alcl3.value - exact.theoreticalGrams)).toBeLessThan(0.01);
    expect(Math.abs(c.endMass[c.excess].value - exact.excessLeftGrams)).toBeLessThan(0.01);
  });

  it('has three groups of each kind', () => {
    // What the 2,50 g of hópur 3 are for: with the dihydrate on the balance and
    // 2,00 g there, the salt ran out first in four groups.
    expect(IDS.filter((id) => chain(id).limiting === 'al')).toEqual([3, 4, 6]);
    expect(IDS.filter((id) => chain(id).limiting === 'salt')).toEqual([1, 2, 5]);
    expect(chainFor({ id: 3, al: '0,25', salt: '2,00' }).limiting).toBe('salt');
  });

  it('is nearest the ratio of the equation in hópur 3, where a twentieth of the salt is left', () => {
    const shares = IDS.map((id) => {
      const c = chain(id);
      return c.end[c.excess].value / c.start[c.excess].value;
    });
    expect(Math.min(...shares)).toBe(shares[2]);
    expect(shares[2]).toBeGreaterThan(0.05);
    expect(shares[2]).toBeLessThan(0.06);
    expect(shares.filter((share) => share < 0.2)).toHaveLength(1);
  });
});

// ------------------------------------------------------------------ grading

/** The table with every digit carried, from the exact atomic masses. */
function exactChain(c: Chain) {
  const molar = (s: Species) => molarMassOf(weighedFormulaOf(s));
  const start = { al: c.mass.al.value / molar('al'), salt: c.mass.salt.value / molar('salt') };
  const lim = c.limiting;
  const change = Object.fromEntries(
    SPECIES.map((s) => [s, (start[lim] * COEFFICIENTS[s]) / COEFFICIENTS[lim]])
  ) as Record<Species, number>;
  const end = { ...change, [lim]: 0, [c.excess]: start[c.excess] - change[c.excess] } as Record<
    Species,
    number
  >;
  const endMass = Object.fromEntries(SPECIES.map((s) => [s, end[s] * molar(s)])) as Record<
    Species,
    number
  >;
  return { start, change, end, endMass, molar };
}

/** The right numbers of a typed item, three ways: as printed, before rounding, and exact. */
function rightAnswers(c: Chain, it: BenchItem): Record<string, number>[] {
  const exact = exactChain(c);
  const by = (pick: (s: Species) => number) =>
    Object.fromEntries(it.fields!.map((f) => [f.key, pick(f.species)]));
  switch (it.type) {
    case 'molarMass':
      return [by((s) => molarMass(s).value), by((s) => exact.molar(s))];
    case 'startMoles':
      return [
        by((s) => c.start[s as ReactantId].value),
        by((s) => c.startRaw[s as ReactantId]),
        by((s) => exact.start[s as ReactantId]),
      ];
    case 'used':
    case 'formed':
      return [by((s) => c.change[s].value), by((s) => c.changeRaw[s]), by((s) => exact.change[s])];
    case 'left':
      return [by((s) => c.end[s].value), by((s) => c.endRaw[s]), by((s) => exact.end[s])];
    default:
      return [
        by((s) => c.endMass[s].value),
        by((s) => c.endMassRaw[s]),
        by((s) => exact.endMass[s]),
      ];
  }
}

const typedFrom = (values: Record<string, number>): Typed =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, text(value)]));

/** A value to two significant figures, as a student who rounds early writes it. */
const twoFigures = (value: number): number => Number(value.toPrecision(2));

describe.each(IDS)('grading hópur %i', (id) => {
  const c = chain(id);

  it.each(TYPED)('%s: takes the right answer however carefully it was carried', (type) => {
    const it = item(c, type);
    for (const values of rightAnswers(c, it)) {
      const verdict = judge(c, it, typedFrom(values));
      expect(verdict, JSON.stringify(values)).toEqual({ right: true, hint: '' });
    }
  });

  it.each(TYPED.filter((type) => type !== 'molarMass'))(
    '%s: never refuses the printed answer rounded to two figures',
    (type) => {
      const it = item(c, type);
      const [printed] = rightAnswers(c, it);
      const rounded = Object.fromEntries(
        Object.entries(printed).map(([key, value]) => [key, twoFigures(value)])
      );
      const verdict = judge(c, it, typedFrom(rounded));
      if (type === 'endMasses') {
        // A mass near 1 g is up to 4 % off at two figures (1,04 g written 1,0),
        // outside the tolerance. It is asked for again and no try is spent.
        expect(verdict.right || verdict.ask === true, JSON.stringify(rounded)).toBe(true);
      } else {
        expect(verdict.right, JSON.stringify(rounded)).toBe(true);
      }
    }
  );

  it.each(TYPED)('%s: refuses nought, half, double and a word in any field', (type) => {
    const it = item(c, type);
    const [printed] = rightAnswers(c, it);
    for (const field of it.fields!) {
      for (const factor of [0, 0.5, 2]) {
        const values = { ...printed, [field.key]: printed[field.key] * factor };
        expect(judge(c, it, typedFrom(values)).right, `${field.key} × ${factor}`).toBe(false);
      }
      const word = { ...typedFrom(printed), [field.key]: 'abc' };
      expect(judge(c, it, word)).toEqual({ right: false, hint: UNREADABLE, ask: true });
      const empty = { ...typedFrom(printed), [field.key]: '' };
      expect(judge(c, it, empty).right).toBe(false);
    }
  });

  it('refuses each wrong method, with a hint that does not hold the answer', () => {
    const lim = c.limiting;
    const exc = c.excess;
    const M = (s: Species) => molarMass(s).value;
    const water = 2 * atomicMass('H').value + atomicMass('O').value;
    const dry = atomicMass('Cu').value + 2 * atomicMass('Cl').value;
    const cases: { type: ItemType; values: Record<string, number>; says: RegExp }[] = [
      // Molar masses: the crystal water left out or counted once, the subscript left out, the two swapped.
      {
        type: 'molarMass',
        values: { salt: dry, alcl3: M('alcl3') },
        says: /^Þetta er mólmassi CuCl₂ án kristalvatnsins/,
      },
      {
        type: 'molarMass',
        values: { salt: dry + water, alcl3: M('alcl3') },
        says: /^Talan 2 framan við H₂O/,
      },
      {
        type: 'molarMass',
        values: {
          salt: atomicMass('Cu').value + atomicMass('Cl').value + 2 * water,
          alcl3: M('alcl3'),
        },
        says: /Litla talan í CuCl₂·2H₂O/,
      },
      {
        type: 'molarMass',
        values: { salt: M('salt'), alcl3: atomicMass('Al').value + atomicMass('Cl').value },
        says: /^Talan fyrir CuCl₂·2H₂O er rétt\. Litla talan í AlCl₃/,
      },
      { type: 'molarMass', values: { salt: M('alcl3'), alcl3: M('salt') }, says: /víxlast/ },
      // Moles at the start: multiplied, turned over, the other molar mass, the mass itself.
      {
        type: 'startMoles',
        values: { al: c.mass.al.value * M('al'), salt: c.start.salt.value },
        says: /margfaldað/,
      },
      // (With 1,00 g of ál the two slips give one number, so this one is tried on the salt.)
      {
        type: 'startMoles',
        values: { al: c.start.al.value, salt: M('salt') / c.mass.salt.value },
        says: /^Talan fyrir Al er rétt\. .*öfugt/,
      },
      {
        type: 'startMoles',
        values: { al: c.start.al.value, salt: c.mass.salt.value / M('al') },
        says: /^Talan fyrir Al er rétt\. Notaðu mólmassa efnisins sjálfs, CuCl₂·2H₂O/,
      },
      // The grams of the hydrate divided by the molar mass of the salt without its water.
      {
        type: 'startMoles',
        values: { al: c.start.al.value, salt: c.mass.salt.value / dry },
        says: /^Talan fyrir Al er rétt\. Saltið var vigtað með kristalvatninu/,
      },
      {
        type: 'startMoles',
        values: { al: c.start.al.value, salt: c.mass.salt.value },
        says: /massi CuCl₂·2H₂O í grömmum/,
      },
      // What is used up: the limiting one not all gone, the other all gone, 1 : 1, the ratio turned over.
      {
        type: 'used',
        values: { [lim]: c.start[lim].value / 3, [exc]: c.change[exc].value },
        says: /klárast\. Hve mörg mól/,
      },
      {
        type: 'used',
        values: { [lim]: c.start[lim].value, [exc]: c.start[exc].value },
        says: /klárast ekki|1 : 1/,
      },
      {
        type: 'used',
        values: { [lim]: c.start[lim].value, [exc]: c.start[lim].value },
        says: /1 : 1|klárast ekki/,
      },
      {
        type: 'used',
        values: {
          [lim]: c.start[lim].value,
          [exc]: (c.start[lim].value * COEFFICIENTS[lim]) / COEFFICIENTS[exc],
        },
        says: /snýr öfugt/,
      },
      // What forms: worked from the reactant in excess.
      {
        type: 'formed',
        values: {
          alcl3: (c.start[exc].value * COEFFICIENTS.alcl3) / COEFFICIENTS[exc],
          cu: (c.start[exc].value * COEFFICIENTS.cu) / COEFFICIENTS[exc],
        },
        says: /umframmagni|1 : 1|snýr öfugt/,
      },
      // What is left: the start, the change, the other reactant's moles taken away.
      { type: 'left', values: { [exc]: c.start[exc].value }, says: /í byrjun\. Dragðu frá/ },
      { type: 'left', values: { [exc]: c.change[exc].value }, says: /það sem eyddist af/ },
      {
        type: 'left',
        values: { [exc]: Math.abs(c.start[exc].value - c.start[lim].value) },
        says: /sjálfu, ekki mólfjölda/,
      },
      // Masses at the end: the moles themselves, divided, the start mass.
      {
        type: 'endMasses',
        values: { alcl3: c.end.alcl3.value, cu: c.endMass.cu.value, [exc]: c.endMass[exc].value },
        says: /Þetta er mólfjöldi AlCl₃/,
      },
      {
        type: 'endMasses',
        values: {
          alcl3: c.endMass.alcl3.value,
          cu: c.end.cu.value / M('cu'),
          [exc]: c.endMass[exc].value,
        },
        says: /^Talan fyrir AlCl₃ er rétt\. Hér er deilt hjá Cu/,
      },
      {
        type: 'endMasses',
        values: {
          alcl3: c.endMass.alcl3.value,
          cu: c.endMass.cu.value,
          [exc]: c.mass[exc].value,
        },
        says: /í byrjun\. Hluti efnisins eyddist/,
      },
    ];
    for (const { type, values, says } of cases) {
      const it = item(c, type);
      const verdict = judge(c, it, typedFrom(values));
      const label = `${type} ${JSON.stringify(values)}`;
      expect(verdict.right, label).toBe(false);
      expect(verdict.ask, label).toBeUndefined();
      expect(verdict.hint, label).toMatch(says);
      // The hint never holds a number this item asks for.
      const [printed] = rightAnswers(c, it);
      for (const field of it.fields!) {
        const answer =
          type === 'molarMass'
            ? molarMass(field.species).text
            : formatDecimal(
                printed[field.key],
                type === 'endMasses' ? 2 : c.change[field.species].decimals
              );
        // A right field may be named ("Talan fyrir Al er rétt"), but never printed.
        expect(verdict.hint, label).not.toContain(answer);
      }
    }
  });

  it('asks again, without spending a try, for an answer rounded too far to mark', () => {
    const start = item(c, 'startMoles');
    const coarse = { al: text(Number(c.startRaw.al.toFixed(2))), salt: c.start.salt.text };
    if (Number(c.startRaw.al.toFixed(2)) !== 0) {
      const verdict = judge(c, start, coarse);
      if (!verdict.right) expect(verdict.ask).toBe(true);
    }
    const molar = item(c, 'molarMass');
    expect(judge(c, molar, { salt: '170', alcl3: molarMass('alcl3').text })).toMatchObject({
      right: false,
      ask: true,
    });
    // A whole number that is the salt without its water is a slip, not a rounding.
    expect(judge(c, molar, { salt: '134', alcl3: molarMass('alcl3').text }).ask).toBeUndefined();
  });

  it('writes out each answer from the printed numbers', () => {
    const answers = itemsFor(c).map((it) => answerText(c, it));
    expect(answers[itemIndex('equation')]).toBe(
      '2Al + 3CuCl₂ → 2AlCl₃ + 3Cu. Þá eru 2 Al, 3 Cu og 6 Cl beggja megin við örina.'
    );
    expect(answers[itemIndex('molarMass')]).toBe(
      'M(CuCl₂·2H₂O) = 63,55 + 2 × 35,45 + 2 × (2 × 1,008 + 16,00) = 170,48 g/mól. M(AlCl₃) = 26,98 + 3 × 35,45 = 133,33 g/mól.'
    );
    expect(answers[itemIndex('startMoles')]).toBe(
      `n(Al) = ${c.mass.al.text} g / 26,98 g/mól = ${c.start.al.text} mól. ` +
        `n(CuCl₂·2H₂O) = ${c.mass.salt.text} g / 170,48 g/mól = ${c.start.salt.text} mól. ` +
        'Í hverju móli af CuCl₂·2H₂O er eitt mól af CuCl₂, svo mólfjöldinn er sá sami.'
    );
    expect(answers[itemIndex('endMasses')]).toContain(
      `Samtals eru þetta ${TABLE[id].total.end} g af þeim ${TABLE[id].total.start} g sem voru vigtuð. Það sem vantar er kristalvatnið úr saltinu sem hvarfaðist.`
    );
    // What is left of the salt is counted as it was weighed.
    if (c.excess === 'salt') {
      expect(answers[itemIndex('endMasses')]).toContain(
        `CuCl₂·2H₂O: ${c.end.salt.text} mól × 170,48 g/mól = ${TABLE[id].endMass.left} g.`
      );
    }
    expect(answers[itemIndex('endMasses')]).toContain(
      `Fræðilegar heimtur álklóríðs eru því ${TABLE[id].endMass.alcl3} g.`
    );
    for (const answer of answers) {
      expect(answer).not.toBe('');
      expect(answer).not.toMatch(/\d\.\d|undefined|NaN/);
    }
  });
});

describe('hópur 3, where little of the salt is left', () => {
  const c = chain(3);
  const RIGHT = { right: true, hint: '' };

  it('takes the moles left as the table has them and as a careful student has them', () => {
    const left = item(c, 'left');
    expect(c.end.salt.text).toBe('0,0008');
    // 0,0147 − 0,0139 is 0,0008 mól. With every digit carried it is 0,000767,
    // which is 4 % from that and still the same number to the table's four decimals.
    for (const typed of ['0,0008', '0,00077', '0,000767', '0,00080']) {
      expect(judge(c, left, { salt: typed }), typed).toEqual(RIGHT);
    }
    // To three decimals it is what a right answer rounds to: asked for again, no try spent.
    expect(judge(c, left, { salt: '0,001' })).toMatchObject({ right: false, ask: true });
    // The numbers a right answer does not round to are marked wrong.
    for (const typed of ['0,0009', '0,003']) {
      const far = judge(c, left, { salt: typed });
      expect(far.right, typed).toBe(false);
      expect(far.ask, typed).toBeUndefined();
    }
  });

  it('asks again for what is left when a term was rounded before the subtraction', () => {
    const left = item(c, 'left');
    // 0,0147 − 0,014 and 0,015 − 0,0139: the right method, with one term rounded
    // to two figures a line too soon. Asked for again, and no try is spent.
    for (const typed of ['0,0007', '0,00070', '0,0011']) {
      const verdict = judge(c, left, { salt: typed });
      expect(verdict, typed).toEqual({ right: false, hint: ROUNDED_EARLY, ask: true });
    }
    // The line names the rounding and holds no number of the table.
    expect(ROUNDED_EARLY).toMatch(/námundað áður en dregið var frá/);
    expect(ROUNDED_EARLY).not.toMatch(/\d,\d/);
  });

  it('takes the mass of what is left from either of them', () => {
    const masses = item(c, 'endMasses');
    const typed = (salt: string) => ({ alcl3: c.endMass.alcl3.text, cu: c.endMass.cu.text, salt });
    expect(c.endMass.salt.text).toBe('0,14');
    // 0,0008 mól × 170,48 g/mól is 0,14 g; the careful 0,000767 mól is 0,13 g,
    // which is 4 % under and outside the tolerance. Both are the mass of an
    // amount the line above takes as right.
    expect(Math.abs(0.13 - c.endMassRaw.salt) / c.endMassRaw.salt).toBeGreaterThan(TOLERANCE);
    for (const salt of ['0,14', '0,13', '0,136', '0,1307']) {
      expect(judge(c, masses, typed(salt)), salt).toEqual(RIGHT);
    }
    // One step further out is the mass of another amount, and is refused.
    for (const salt of ['0,12', '0,15']) {
      const verdict = judge(c, masses, typed(salt));
      expect(verdict.right, salt).toBe(false);
      expect(verdict.ask, salt).toBeUndefined();
    }
    // So is what is left weighed without its crystal water, which gets its own hint.
    const dryMolar = atomicMass('Cu').value + 2 * atomicMass('Cl').value;
    const dry = formatDecimal(c.end.salt.value * dryMolar, 2);
    expect(dry).toBe('0,11');
    expect(judge(c, masses, typed(dry)).hint).toContain('eins og það var vigtað');
  });

  it('widens nothing in a group where plenty is left', () => {
    // Hópur 6 has 0,0213 mól of salt left, 3,63 g. Half a unit of the fourth
    // decimal is a quarter of a per cent there, inside the tolerance already.
    const six = chain(6);
    const masses = item(six, 'endMasses');
    const typed = (salt: string) => ({
      alcl3: six.endMass.alcl3.text,
      cu: six.endMass.cu.text,
      salt,
    });
    expect(judge(six, masses, typed('3,63'))).toEqual(RIGHT);
    expect(judge(six, masses, typed('3,90')).right).toBe(false);
    expect(judge(six, masses, typed('3,40')).right).toBe(false);
  });

  it('says in the prediction that the colour is faint there, and nowhere else', () => {
    const faint =
      /Af því eru þó aðeins um 5 % eftir í lausninni\. Hún er því enn blágræn en mjög ljós/;
    expect(predictionFor(c).outcome).toBe('blagraen-ekkert-al');
    expect(predictionFor(c).explanation).toMatch(faint);
    for (const id of IDS.filter((other) => other !== 3)) {
      expect(predictionFor(chain(id)).explanation, `hópur ${id}`).not.toMatch(/mjög ljós/);
    }
    for (const id of [4, 6] as GroupId[]) {
      expect(predictionFor(chain(id)).explanation).toContain('ljósari en í byrjun');
    }
  });
});

describe('a term rounded to two figures before the subtraction', () => {
  /** A value to two significant figures, half-way values up, as on paper. */
  const two = (value: number) => Number((value * (1 + 1e-12)).toPrecision(2));

  /** What is left with the start, the amount used or both rounded first. */
  const early = (c: Chain): number[] => {
    const from = c.start[c.excess].value;
    const used = c.change[c.excess].value;
    return [from - two(used), two(from) - used, two(from) - two(used)];
  };

  it.each(IDS)('hópur %i: never costs a try', (id) => {
    const c = chain(id);
    const left = item(c, 'left');
    for (const value of early(c)) {
      const typed = formatDecimal(value, 4);
      const verdict = judge(c, left, { [c.excess]: typed });
      // Close terms move the answer out of the tolerance; far ones leave it inside.
      if (!verdict.right) expect(verdict.ask, `${typed} in hópur ${id}`).toBe(true);
    }
  });

  it('is named wherever it moves the answer out of the tolerance', () => {
    const named = IDS.flatMap((id) => {
      const c = chain(id);
      const left = item(c, 'left');
      return early(c)
        .map((value) => formatDecimal(value, 4))
        .filter((typed) => judge(c, left, { [c.excess]: typed }).hint === ROUNDED_EARLY)
        .map((typed) => `${id}: ${typed}`);
    });
    // In hópur 1 and hópur 6 the terms are far apart and every such answer is still right.
    expect([...new Set(named)]).toEqual([
      '2: 0,0112',
      '3: 0,0007',
      '3: 0,0011',
      '3: 0,0010',
      '4: 0,0070',
      '5: 0,0170',
    ]);
  });

  it('is asked for as too coarse where it is written with fewer decimals than the table', () => {
    // 0,015 − 0,014 written 0,001 is also what the right 0,0008 rounds to.
    for (const [id, typed] of [
      [3, '0,001'],
      [4, '0,007'],
      [5, '0,017'],
    ] as [GroupId, string][]) {
      const c = chain(id);
      const verdict = judge(c, item(c, 'left'), { [c.excess]: typed });
      expect(verdict.ask, `${typed} in hópur ${id}`).toBe(true);
      expect(verdict.hint).toMatch(/of gróft námundað/);
    }
  });

  it('is not what a wrong method is taken for', () => {
    // The start, the amount used and their sum keep their own hints in every group.
    for (const id of IDS) {
      const c = chain(id);
      const left = item(c, 'left');
      const from = c.start[c.excess];
      const used = c.change[c.excess];
      for (const typed of [from.text, used.text, text(from.value + used.value)]) {
        const verdict = judge(c, left, { [c.excess]: typed });
        expect(verdict.ask, `${typed} in hópur ${id}`).toBeUndefined();
        expect(verdict.hint).not.toBe(ROUNDED_EARLY);
      }
    }
  });
});

describe('the worked answers of hópur 1 and hópur 4', () => {
  it('carry the moles over by the ratio of coefficients', () => {
    const one = chain(1);
    expect(answerText(one, item(one, 'used'))).toBe(
      'CuCl₂ er takmarkandi og klárast: 0,0117 mól eyðast. Af Al eyðast 0,0117 mól × 2/3 = 0,00780 mól.'
    );
    expect(answerText(one, item(one, 'left'))).toBe(
      'Al í lokin: 0,0371 mól − 0,00780 mól = 0,0293 mól. CuCl₂ klárast, svo af því eru 0 mól eftir.'
    );
    const four = chain(4);
    expect(answerText(four, item(four, 'formed'))).toBe(
      'AlCl₃: 0,0185 mól × 2/2 = 0,0185 mól. Cu: 0,0185 mól × 3/2 = 0,0278 mól. Hlutföllin eru stuðlarnir í stilltu jöfnunni.'
    );
  });
});

describe('the tolerances', () => {
  it('sit between what rounding moves an answer and the nearest wrong method', () => {
    // The yield worked from the reactant in excess is the nearest wrong
    // answer of any group: hópur 3, where the two reactants are nearly in the
    // ratio of the equation and that yield is 5,7 % over the right one.
    let nearest = Infinity;
    let widest = 0;
    for (const id of IDS) {
      const c = chain(id);
      const exact = exactChain(c);
      const wrong = (c.start[c.excess].value * COEFFICIENTS.alcl3) / COEFFICIENTS[c.excess];
      nearest = Math.min(nearest, Math.abs(wrong - c.changeRaw.alcl3) / c.changeRaw.alcl3);
      for (const s of SPECIES) {
        if (c.endMassRaw[s] === 0) continue;
        // What is left of the salt in hópur 3 is a difference of two close
        // numbers, 4 % from the careful value. No tolerance should reach that
        // far: the table's own decimals hold it, as the tests of hópur 3 show.
        if (id === 3 && s === c.excess) continue;
        widest = Math.max(
          widest,
          Math.abs(exact.endMass[s] - c.endMassRaw[s]) / c.endMassRaw[s],
          Math.abs(exact.end[s] - c.endRaw[s]) / c.endRaw[s]
        );
      }
    }
    expect(widest).toBeLessThan(0.01);
    expect(nearest).toBeGreaterThan(0.057);
    expect(nearest).toBeGreaterThan(TOLERANCE);
    // A wrong yield carried as loosely as a right answer is still outside the right one's band.
    expect((1 + nearest) * (1 - widest)).toBeGreaterThan(1 + TOLERANCE);
    // The two molar masses asked for are told apart, and a sum to one decimal passes.
    const apart = Math.abs(molarMass('salt').value - molarMass('alcl3').value);
    expect(apart / molarMass('salt').value).toBeGreaterThan(2 * MOLAR_TOLERANCE);
    expect(0.05 / molarMass('alcl3').value).toBeLessThan(MOLAR_TOLERANCE);
    // So does the salt's from atomic masses to two decimals (1,01 for hydrogen)
    // or with every digit, and a water molecule too few does not.
    const hydrate = molarMass('salt').value;
    for (const sum of [170.49, molarMassOf(weighedFormulaOf('salt'))]) {
      expect(Math.abs(sum - hydrate) / hydrate).toBeLessThan(MOLAR_TOLERANCE);
    }
    expect(18.016 / hydrate).toBeGreaterThan(2 * MOLAR_TOLERANCE);
  });
});

describe('the items', () => {
  it('are the nine steps of the worksheet, in its order', () => {
    expect(ITEM_COUNT).toBe(9);
    for (const id of IDS) {
      expect(itemsFor(chain(id)).map((it) => it.type)).toEqual([
        'equation',
        'observe',
        'molarMass',
        'startMoles',
        'limiting',
        'used',
        'formed',
        'left',
        'endMasses',
      ]);
    }
  });

  it.each(IDS)('hópur %i: each choice has one right answer, and it is the true one', (id) => {
    const c = chain(id);
    const observe = item(c, 'observe').options!;
    expect(observe.filter((o) => o.correct).map((o) => o.text)).toEqual(['Kopar, Cu']);
    const limiting = item(c, 'limiting').options!;
    expect(limiting).toHaveLength(3);
    const right = limiting.filter((o) => o.correct);
    expect(right).toHaveLength(1);
    expect(right[0].text).toContain(formulaOf(c.limiting));
    expect(right[0].explanation).toContain(
      `Al: ${c.start.al.text} mól / 2 = ${c.quotient.al.text}. CuCl₂: ${c.start.salt.text} mól / 3 = ${c.quotient.salt.text}.`
    );
    // A wrong pick is told what misled it, never which answer is right.
    for (const option of limiting.filter((o) => !o.correct)) {
      expect(option.explanation).not.toContain('takmarkandi hvarfefnið');
      expect(option.explanation).not.toContain(c.quotient.al.text);
    }
  });

  it('tells the student who picks the reactant with fewer moles what misled them', () => {
    // No group of the table has fewer moles of the reactant in excess since
    // hópur 3 weighs 2,50 g of salt. The line of the printed sheet still has.
    const printed = chainFor({ id: 3, al: '0,25', salt: '2,00' });
    const al = item(printed, 'limiting').options!.find((o) => o.text.startsWith('Ál'))!;
    expect(al.correct).toBe(false);
    expect(al.explanation).toMatch(/^Færri mól eru af Al/);
    const one = chain(1);
    const picked = item(one, 'limiting').options!.find((o) => o.text.startsWith('Ál'))!;
    expect(picked.explanation).toMatch(/^Minni massi er af Al/);
    // In hópur 3 the salt has more moles and more grams, so neither comparison misleads.
    const three = chain(3);
    const salt = item(three, 'limiting').options!.find((o) => o.text.startsWith('Kopar'))!;
    expect(salt.correct).toBe(false);
    expect(salt.explanation).toMatch(/^Efnin hvarfast ekki í hlutföllunum 1 : 1/);
  });

  it('gives a first wrong pick its own reason, and the answer only after the second', () => {
    const c = chain(1);
    const it = item(c, 'limiting');
    const wrongId = it.options!.find((o) => !o.correct)!.id;
    const rightOption = it.options!.find((o) => o.correct)!;
    expect(choiceReason(it, wrongId, false)).not.toContain('Rétt svar');
    expect(choiceReason(it, wrongId, true)).toContain(`Rétt svar: ${rightOption.text}.`);
    expect(choiceReason(it, rightOption.id, false)).toBe(rightOption.explanation);
  });

  it('predicts the glass from the limiting reactant, before the changes are worked out', () => {
    for (const id of IDS) {
      const c = chain(id);
      const prediction = predictionFor(c);
      expect(prediction.before).toBe(itemIndex('used'));
      expect(prediction.outcome).toBe(c.limiting === 'salt' ? 'litlaus-al' : 'blagraen-ekkert-al');
      expect(prediction.options.map((o) => o.id)).toContain(prediction.outcome);
      expect(prediction.setup).toContain(`${formulaOf(c.limiting)} er takmarkandi hvarfefnið`);
      // The question itself is the same for every group, and names no substance.
      expect(prediction.question).toBe('Hvernig lítur glasið út ef hvarfið gengur til enda?');
    }
  });

  it('prints no decimal point and no flattened unit anywhere', () => {
    for (const id of IDS) {
      const c = chain(id);
      const texts = [
        ...itemsFor(c).flatMap((it) => [
          it.prompt,
          it.note ?? '',
          ...(it.options ?? []).flatMap((o) => [o.text, o.explanation]),
          ...(it.fields ?? []).map((f) => `${f.label} ${f.unit}`),
          answerText(c, it),
        ]),
        predictionFor(c).question,
        predictionFor(c).explanation,
        ...[0, 1, 2, 3, 4].map((done) => labStatus(c.group, done)),
        groupLabel(c.group),
      ];
      for (const line of texts) {
        expect(line).not.toMatch(/\d\.\d/);
        expect(line).not.toMatch(/\bmol\b/);
        expect(line).not.toMatch(/undefined|NaN|\[object/);
      }
    }
  });

  it('names the reactants of each side of the equation once each', () => {
    expect(REACTANTS.map(formulaOf)).toEqual(['Al', 'CuCl₂']);
    expect(PRODUCTS.map(formulaOf)).toEqual(['AlCl₃', 'Cu']);
    expect(Object.keys(ATOMIC_MASSES)).toEqual(expect.arrayContaining(['Al', 'Cu', 'Cl']));
  });
});
