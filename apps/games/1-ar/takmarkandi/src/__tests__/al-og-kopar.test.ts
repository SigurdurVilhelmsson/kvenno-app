import { describe, expect, it } from 'vitest';

import { ATOMIC_MASSES } from '@shared/data/elements';
import { formatDecimal, molarMassOf } from '@shared/utils';

import {
  COEFFICIENTS,
  GROUPS,
  GROUP_HEADINGS,
  ITEM_COUNT,
  MOLAR_TOLERANCE,
  PRODUCTS,
  REACTANTS,
  SPECIES,
  TOLERANCE,
  UNREADABLE,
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

describe('molar masses', () => {
  it('prints each to two decimals from the shared atomic masses', () => {
    expect(SPECIES.map((s) => `${formulaOf(s)} ${molarMass(s).text}`)).toEqual([
      'Al 26,98',
      'CuCl₂ 134,45',
      'AlCl₃ 133,33',
      'Cu 63,55',
    ]);
    for (const species of SPECIES) {
      expect(molarMass(species).value).toBeCloseTo(molarMassOf(formulaOf(species)), 2);
    }
  });

  it('a compound is the sum of its atoms as printed, so the sum can be done by hand', () => {
    const cl = atomicMass('Cl').value;
    expect(atomicMass('Cu').value + 2 * cl).toBeCloseTo(molarMass('salt').value, 9);
    expect(atomicMass('Al').value + 3 * cl).toBeCloseTo(molarMass('alcl3').value, 9);
    expect(atomicMass('Cl').text).toBe('35,45');
  });
});

/**
 * The six groups' tables, as worked out line by line from the printed values
 * with half-way values rounded up. Group 4's 0,0278 is 0,0185 × 3/2 = 0,02775,
 * which a float holds a hair under.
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
    total: string;
  }
> = {
  1: {
    start: ['0,0371', '0,0149'],
    quotient: ['0,0186', '0,00497'],
    limiting: 'salt',
    change: ['0,00993', '0,0149', '0,00993', '0,0149'],
    left: '0,0272',
    endMass: { alcl3: '1,32', cu: '0,95', left: '0,73' },
    total: '3,00',
  },
  2: {
    start: ['0,0185', '0,0149'],
    quotient: ['0,00925', '0,00497'],
    limiting: 'salt',
    change: ['0,00993', '0,0149', '0,00993', '0,0149'],
    left: '0,0086',
    endMass: { alcl3: '1,32', cu: '0,95', left: '0,23' },
    total: '2,50',
  },
  3: {
    start: ['0,00927', '0,0149'],
    quotient: ['0,00464', '0,00497'],
    limiting: 'al',
    change: ['0,00927', '0,0139', '0,00927', '0,0139'],
    left: '0,0010',
    endMass: { alcl3: '1,24', cu: '0,88', left: '0,13' },
    total: '2,25',
  },
  4: {
    start: ['0,0185', '0,0446'],
    quotient: ['0,00925', '0,0149'],
    limiting: 'al',
    change: ['0,0185', '0,0278', '0,0185', '0,0278'],
    left: '0,0168',
    endMass: { alcl3: '2,47', cu: '1,77', left: '2,26' },
    total: '6,50',
  },
  5: {
    start: ['0,0371', '0,0372'],
    quotient: ['0,0186', '0,0124'],
    limiting: 'salt',
    change: ['0,0248', '0,0372', '0,0248', '0,0372'],
    left: '0,0123',
    endMass: { alcl3: '3,31', cu: '2,36', left: '0,33' },
    total: '6,00',
  },
  6: {
    start: ['0,00927', '0,0446'],
    quotient: ['0,00464', '0,0149'],
    limiting: 'al',
    change: ['0,00927', '0,0139', '0,00927', '0,0139'],
    left: '0,0307',
    endMass: { alcl3: '1,24', cu: '0,88', left: '4,13' },
    total: '6,25',
  },
};

describe('the six groups', () => {
  it('carries the masses of the worksheet', () => {
    expect(GROUPS.map((g) => `${g.id}: ${g.al} / ${g.salt}`)).toEqual([
      '1: 1,00 / 2,00',
      '2: 0,50 / 2,00',
      '3: 0,25 / 2,00',
      '4: 0,50 / 6,00',
      '5: 1,00 / 5,00',
      '6: 0,25 / 6,00',
    ]);
    expect(groupLabel(group(3))).toBe('Hópur 3: 0,25 g ál og 2,00 g kopar(II)klóríð');
    expect(GROUP_HEADINGS).toEqual(['Hópur', 'Massi áls', 'Massi kopar(II)klóríðs']);
    expect(groupCells(group(3))).toEqual(['Hópur 3', '0,25 g', '2,00 g']);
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

  it.each(IDS)('keeps the mass of hópur %i from start to end', (id) => {
    const totals = massTotals(chain(id));
    expect(totals.start.text).toBe(TABLE[id].total);
    expect(totals.end.text).toBe(TABLE[id].total);
  });

  it.each(IDS)('agrees with the exact calculation for hópur %i', (id) => {
    // The game's own engine, with every digit carried: the same limiting
    // reactant, and a yield and a remainder the printed table lands beside.
    const reaction: Reaction = {
      id: 'al-og-kopar',
      equation: equationText(),
      reactant1: { formula: formulaOf('al'), coeff: COEFFICIENTS.al, color: '' },
      reactant2: { formula: formulaOf('salt'), coeff: COEFFICIENTS.salt, color: '' },
      products: PRODUCTS.map((p) => ({ formula: formulaOf(p), coeff: COEFFICIENTS[p], color: '' })),
      difficulty: 'hard',
    };
    const c = chain(id);
    const exact = solveMassYield(reaction, c.mass.al.value, c.mass.salt.value, 0.1, 'AlCl₃');
    expect(exact.limitingFormula).toBe(formulaOf(c.limiting));
    expect(exact.excessFormula).toBe(formulaOf(c.excess));
    expect(Math.abs(c.endMass.alcl3.value - exact.theoreticalGrams)).toBeLessThan(0.01);
    expect(Math.abs(c.endMass[c.excess].value - exact.excessLeftGrams)).toBeLessThan(0.01);
  });

  it('has both kinds of group, and one where fewer moles do not limit', () => {
    expect(IDS.filter((id) => chain(id).limiting === 'al')).toEqual([3, 4, 6]);
    const five = chain(5);
    expect(five.start.al.value).toBeLessThan(five.start.salt.value);
    expect(five.limiting).toBe('salt');
  });
});

// ------------------------------------------------------------------ grading

/** The table with every digit carried, from the exact atomic masses. */
function exactChain(c: Chain) {
  const molar = (s: Species) => molarMassOf(formulaOf(s));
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
    '%s: takes the printed answer rounded to two figures',
    (type) => {
      const it = item(c, type);
      const [printed] = rightAnswers(c, it);
      const rounded = Object.fromEntries(
        Object.entries(printed).map(([key, value]) => [key, twoFigures(value)])
      );
      expect(judge(c, it, typedFrom(rounded)).right, JSON.stringify(rounded)).toBe(true);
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
    const cases: { type: ItemType; values: Record<string, number>; says: RegExp }[] = [
      // Molar masses: the subscript left out, and the two swapped.
      {
        type: 'molarMass',
        values: { salt: atomicMass('Cu').value + atomicMass('Cl').value, alcl3: M('alcl3') },
        says: /Litla talan í CuCl₂/,
      },
      {
        type: 'molarMass',
        values: { salt: M('salt'), alcl3: atomicMass('Al').value + atomicMass('Cl').value },
        says: /^Talan fyrir CuCl₂ er rétt\. Litla talan í AlCl₃/,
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
        says: /^Talan fyrir Al er rétt\. Notaðu mólmassa efnisins sjálfs, CuCl₂/,
      },
      {
        type: 'startMoles',
        values: { al: c.start.al.value, salt: c.mass.salt.value },
        says: /massi CuCl₂ í grömmum/,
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
    expect(judge(c, molar, { salt: '134', alcl3: molarMass('alcl3').text })).toMatchObject({
      right: false,
      ask: true,
    });
  });

  it('writes out each answer from the printed numbers', () => {
    const answers = itemsFor(c).map((it) => answerText(c, it));
    expect(answers[itemIndex('equation')]).toBe(
      '2Al + 3CuCl₂ → 2AlCl₃ + 3Cu. Þá eru 2 Al, 3 Cu og 6 Cl beggja megin við örina.'
    );
    expect(answers[itemIndex('molarMass')]).toBe(
      'M(CuCl₂) = 63,55 + 2 × 35,45 = 134,45 g/mól. M(AlCl₃) = 26,98 + 3 × 35,45 = 133,33 g/mól.'
    );
    expect(answers[itemIndex('startMoles')]).toContain(
      `n(Al) = ${c.mass.al.text} g / 26,98 g/mól = ${c.start.al.text} mól.`
    );
    expect(answers[itemIndex('endMasses')]).toContain(
      `Samtals eru þetta ${TABLE[id].total} g, sami massi og var vigtaður í byrjun.`
    );
    expect(answers[itemIndex('endMasses')]).toContain(
      `Fræðilegar heimtur álklóríðs eru því ${TABLE[id].endMass.alcl3} g.`
    );
    for (const answer of answers) {
      expect(answer).not.toBe('');
      expect(answer).not.toMatch(/\d\.\d|undefined|NaN/);
    }
  });
});

describe('the worked answers of hópur 1 and hópur 4', () => {
  it('carry the moles over by the ratio of coefficients', () => {
    const one = chain(1);
    expect(answerText(one, item(one, 'used'))).toBe(
      'CuCl₂ er takmarkandi og klárast: 0,0149 mól eyðast. Af Al eyðast 0,0149 mól × 2/3 = 0,00993 mól.'
    );
    expect(answerText(one, item(one, 'left'))).toBe(
      'Al í lokin: 0,0371 mól − 0,00993 mól = 0,0272 mól. CuCl₂ klárast, svo af því eru 0 mól eftir.'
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
    // answer of any group: hópur 3, where the two reactants nearly match.
    let nearest = Infinity;
    let widest = 0;
    for (const id of IDS) {
      const c = chain(id);
      const exact = exactChain(c);
      const wrong = (c.start[c.excess].value * COEFFICIENTS.alcl3) / COEFFICIENTS[c.excess];
      nearest = Math.min(nearest, Math.abs(wrong - c.changeRaw.alcl3) / c.changeRaw.alcl3);
      for (const s of SPECIES) {
        if (c.endMassRaw[s] === 0) continue;
        widest = Math.max(
          widest,
          Math.abs(exact.endMass[s] - c.endMassRaw[s]) / c.endMassRaw[s],
          Math.abs(exact.end[s] - c.endRaw[s]) / c.endRaw[s]
        );
      }
    }
    expect(widest).toBeLessThan(TOLERANCE);
    expect(nearest).toBeGreaterThan(2 * TOLERANCE);
    // The two molar masses asked for are told apart, and a sum to one decimal passes.
    const apart = Math.abs(molarMass('salt').value - molarMass('alcl3').value);
    expect(apart / molarMass('salt').value).toBeGreaterThan(2 * MOLAR_TOLERANCE);
    expect(0.05 / molarMass('alcl3').value).toBeLessThan(MOLAR_TOLERANCE);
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
    const five = chain(5);
    const al = item(five, 'limiting').options!.find((o) => o.text.startsWith('Ál'))!;
    expect(al.correct).toBe(false);
    expect(al.explanation).toMatch(/^Færri mól eru af Al/);
    const one = chain(1);
    const picked = item(one, 'limiting').options!.find((o) => o.text.startsWith('Ál'))!;
    expect(picked.explanation).toMatch(/^Minni massi er af Al/);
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
