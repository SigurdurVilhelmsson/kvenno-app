import { describe, expect, it } from 'vitest';

import {
  ADDITIONS,
  ADDITIONS_AGAIN,
  CAPACITY_ROWS,
  CAPACITY_SHARES,
  GLASSES,
  GLASS_OPTIONS,
  ORDERS,
  ORDERS_AGAIN,
  ORDER_CLOSING,
  ORDER_ITEMS,
  ORDER_ROUNDS,
  ORDER_SUBTITLE,
  ORDER_TEACHING,
  PAIRS,
  PH_TOLERANCE,
  RATIO_TOLERANCE,
  SORT_CLOSING,
  SORT_SUBTITLE,
  SORT_TEACHING,
  WATER,
  additionAnswer,
  additionLead,
  additionVerdict,
  additionWhy,
  glassAnswer,
  gradeAddition,
  gradeRatio,
  modelAnswer,
  modelWords,
  ph,
  ratioVerdict,
  ratioWhy,
  recipeFields,
  recipeVerdict,
  twoSig,
  written,
  type OrderItem,
  type TeachPage,
} from '../data/aefingar';
import { BUFFER_PROBLEMS } from '../data/problems';
import { hendersonPH, isBuffer, testRecipe } from '../engine/blanda';
import { RATIO_METHOD, RATIO_SLIP_TEXT } from '../engine/slips';

/**
 * The two practices' data: every number is worked out from what was put in the
 * glass, so these tests hold the claims the Icelandic makes about the numbers,
 * and that each graded item can be told right from wrong.
 */

type Choice = Extract<OrderItem, { kind: 'choice' }>;
const choices = ORDER_ITEMS.filter((item): item is Choice => item.kind === 'choice');

describe('the numbers as they are written', () => {
  it('writes a pH with two decimals and a comma', () => {
    expect(ph(4.7)).toBe('4,70');
    expect(ph(7)).toBe('7,00');
  });

  it('writes a given amount to two figures', () => {
    expect(twoSig(0.05)).toBe('0,050');
    expect(twoSig(0.3)).toBe('0,30');
    expect(twoSig(5)).toBe('5,0');
    expect(twoSig(10)).toBe('10');
    expect(twoSig(100)).toBe('100');
    expect(twoSig(0.0018197)).toBe('0,0018');
    expect(twoSig(0)).toBe('0');
  });

  it('writes a sum of typed amounts without the float’s last bit', () => {
    expect(written(0.1 + 0.2)).toBe('0,3');
    expect(written(0.846)).toBe('0,846');
  });

  it('takes each pair’s pKa from the levels’ own problems', () => {
    const levels = new Set(BUFFER_PROBLEMS.map((problem) => problem.pKa));
    for (const pair of Object.values(PAIRS)) expect(levels.has(pair.spec.pKa)).toBe(true);
    expect(PAIRS.acetate.spec).toEqual({ pKa: 4.74, acidCharge: 0 });
    expect(PAIRS.ammonium.spec).toEqual({ pKa: 9.26, acidCharge: 1 });
    expect(PAIRS.phosphate.spec).toEqual({ pKa: 7.2, acidCharge: -1 });
    expect(PAIRS.formate.spec).toEqual({ pKa: 3.74, acidCharge: 0 });
  });
});

describe('Er þetta stuðpúði?: the eight glasses', () => {
  const shifts = (glass: (typeof GLASSES)[number]) => [
    Math.abs(glass.readings.afterAcid - glass.readings.before),
    Math.abs(glass.readings.afterBase - glass.readings.before),
  ];

  it('has eight, half of them buffers, in an order no rule of thumb answers', () => {
    expect(GLASSES.map((glass) => glass.buffer)).toEqual([
      true,
      false,
      false,
      true,
      false,
      true,
      false,
      true,
    ]);
    expect(new Set(GLASSES.map((glass) => glass.id)).size).toBe(8);
  });

  it('calls a glass a buffer by what is in it, and its test shows the same', () => {
    for (const glass of GLASSES) {
      expect(glass.buffer).toBe(isBuffer(glass.mixture));
      const [acid, base] = shifts(glass);
      if (glass.buffer) {
        // A buffer moves little either way.
        expect(Math.max(acid, base)).toBeLessThanOrEqual(0.2);
      } else {
        // What is no buffer moves most of a unit at least one way.
        expect(Math.max(acid, base)).toBeGreaterThanOrEqual(0.8);
      }
      expect(glassAnswer(glass)).toBe(glass.buffer ? 'buffer' : 'not');
    }
    expect(GLASS_OPTIONS.map((option) => option.id)).toEqual(['buffer', 'not']);
  });

  it('reads water as 7, 2 and 12 in the same test', () => {
    expect(WATER).toEqual({ before: 7, afterAcid: 2, afterBase: 12 });
  });

  it('sets a strong acid beside the first buffer at the same pH, and it behaves as water', () => {
    const [first, second] = GLASSES;
    expect(second.readings.before).toBe(first.readings.before);
    expect(second.readings.afterAcid).toBe(WATER.afterAcid);
    expect(Math.abs(second.readings.afterBase - WATER.afterBase)).toBeLessThanOrEqual(0.011);
    expect(second.why).toContain('fyrsta glasinu');
    expect(second.contents).toHaveLength(2);
  });

  it('moves the weak acid alone nearly a unit each way, as its reason says', () => {
    const third = GLASSES[2];
    expect(third.why).toContain('nærri heila einingu');
    for (const shift of shifts(third)) {
      expect(shift).toBeGreaterThan(0.8);
      expect(shift).toBeLessThan(1);
    }
  });

  it('makes the fifth and the seventh glass the same solution, as the seventh says', () => {
    expect(GLASSES[6].readings).toEqual(GLASSES[4].readings);
    expect(GLASSES[6].why).toContain('fimmta glasinu');
    expect(GLASSES[4].why).toContain('þriðja glasinu');
  });

  it('says what is left in the two half-neutralised glasses', () => {
    for (const index of [5, 7]) {
      const glass = GLASSES[index];
      expect(glass.why.match(/5,0 mmól/g)).toHaveLength(2);
      expect(glass.buffer).toBe(true);
    }
    // Fewer of both forms than in the first glass, so the reading moves more, as it says.
    expect(shifts(GLASSES[5])[0]).toBeGreaterThan(shifts(GLASSES[0])[0]);
  });

  it('lists what went into each glass in mmól', () => {
    for (const glass of GLASSES) {
      expect(glass.contents.length).toBeGreaterThan(0);
      for (const line of glass.contents) expect(line).toMatch(/^\d[\d,]* mmól af \S+ \(\S+\)$/);
    }
  });
});

describe('Stuðpúði eftir pöntun: pH after an addition', () => {
  it('has an acid into one buffer and a base into another', () => {
    expect(ADDITIONS.map((item) => item.reagent)).toEqual(['HCl', 'NaOH']);
    expect(ADDITIONS.map((item) => ph(item.answer))).toEqual(['4,56', '9,20']);
  });

  it('gets the same pH from the amounts as from the charge balance', () => {
    for (const item of [...ADDITIONS, ...ADDITIONS_AGAIN]) {
      expect(Math.abs(item.answer - item.exact)).toBeLessThan(0.005);
      const { pKa } = PAIRS[item.pair].spec;
      expect(item.answer).toBeCloseTo(hendersonPH(pKa, item.acidAfter, item.baseAfter), 12);
      // Amounts are conserved: what one form loses the other gains.
      expect(item.acidAfter + item.baseAfter).toBeCloseTo(item.acid + item.base, 12);
    }
  });

  it('takes the answer either way it is worked out, and nothing far from it', () => {
    for (const item of [...ADDITIONS, ...ADDITIONS_AGAIN]) {
      expect(gradeAddition(item, item.answer)).toBe(true);
      expect(gradeAddition(item, item.exact)).toBe(true);
      expect(gradeAddition(item, Number(item.answer.toFixed(2)))).toBe(true);
      expect(gradeAddition(item, item.answer + PH_TOLERANCE)).toBe(true);
      expect(gradeAddition(item, item.answer - PH_TOLERANCE)).toBe(true);
      expect(gradeAddition(item, item.answer + PH_TOLERANCE + 0.011)).toBe(false);
      for (const wrong of [0, item.answer * 2, item.answer / 2, NaN, Infinity, -item.answer]) {
        expect(gradeAddition(item, wrong)).toBe(false);
      }
    }
  });

  it('marks every usual slip wrong and tells each what it is', () => {
    for (const item of [...ADDITIONS, ...ADDITIONS_AGAIN]) {
      // A value on the right side of the start that is none of the slips.
      const method = additionVerdict(item, item.answer + (item.reagent === 'HCl' ? -0.26 : 0.3));
      expect(method).toContain('Finndu fyrst mólin');
      const slips: [number, string][] = [
        [item.before, 'Þetta er pH áður'],
        [item.slips.strongAlone, 'hreint vatn'],
        ...item.slips.oneForm.map((slip): [number, string] => [slip, 'aðeins mól annars efnisins']),
      ];
      for (const [value, words] of slips) {
        expect(gradeAddition(item, value)).toBe(false);
        expect(additionVerdict(item, value)).toContain(words);
        expect(additionVerdict(item, value)).not.toBe(method);
      }
      // The upside-down ratio: where it sends the pH the wrong way it is told that first;
      // where it lands on the right side it is told the ratio.
      const acidic = item.reagent === 'HCl';
      const wrongWay = acidic
        ? item.slips.inverted > item.before
        : item.slips.inverted < item.before;
      expect(gradeAddition(item, item.slips.inverted)).toBe(false);
      expect(additionVerdict(item, item.slips.inverted)).toContain(
        wrongWay ? (acidic ? 'á að lækka' : 'á að hækka') : 'snýr öfugt'
      );
      expect(additionVerdict(item, item.slips.inverted)).toContain('fyrir ofan strik');
    }
  });

  it('never gives the answer in a first verdict', () => {
    for (const item of [...ADDITIONS, ...ADDITIONS_AGAIN]) {
      const tried = [
        0,
        1.23,
        7,
        13,
        item.before,
        item.slips.strongAlone,
        item.slips.inverted,
        ...item.slips.oneForm,
      ];
      for (const value of tried) {
        const said = additionVerdict(item, value);
        expect(said).not.toContain(ph(item.answer));
        expect(said).not.toContain(additionAnswer(item));
        expect(said.length).toBeGreaterThan(20);
      }
    }
  });

  it('states what is given, and after the answer how it is reached', () => {
    const [acid, base] = ADDITIONS;
    expect(additionLead(acid)).toContain('1,0 L');
    expect(additionLead(acid)).toContain('0,050 mól af CH₃COOH');
    // A number whose one digit is 1 takes the singular, wherever the 1 stands (Siggi, 2026-12-29).
    expect(additionLead(acid)).toContain('0,010 móli af HCl');
    expect(additionLead(base)).toContain('0,020 mólum af NaOH');
    expect(additionLead(base)).toContain('0,50 L');
    expect(additionLead(base)).toContain('0,10 mól af NH₄⁺');
    expect(additionLead(base)).toContain('pKa = 9,26');
    expect(additionWhy(acid)).toContain('0,060 mól af CH₃COOH');
    expect(additionWhy(acid)).toContain('0,040 mól af CH₃COO⁻');
    expect(additionWhy(acid)).toContain('= 4,56');
    expect(additionWhy(base)).toContain('0,080 mól af NH₄⁺');
    expect(additionWhy(base)).toContain('0,070 mól af NH₃');
    expect(additionWhy(base)).toContain('= 9,20');
    expect(additionAnswer(base)).toBe('pH = 9,20');
  });
});

describe('Stuðpúði eftir pöntun: three buffers', () => {
  const item = choices.find((choice) => choice.id === 'capacity')!;

  it('starts all three at one pH and lets only the largest hold', () => {
    expect(new Set(CAPACITY_ROWS.map((row) => row.before)).size).toBe(1);
    expect(CAPACITY_ROWS.map((row) => row.holds)).toEqual([false, false, true]);
    expect(CAPACITY_ROWS.map((row) => ph(row.shift))).toEqual(['1,51', '0,18', '0,03']);
    // No row stands on the limit, where rounding would decide.
    for (const row of CAPACITY_ROWS) expect(Math.abs(row.shift - 0.1)).toBeGreaterThan(0.05);
  });

  it('has one option that says so, and it is the first', () => {
    expect(item.right).toBe('c');
    expect(item.options.map((option) => option.id)).toEqual(['c', 'bc', 'abc']);
    expect(item.rows).toBe(CAPACITY_ROWS);
  });

  it('holds what its reason says of A and of B', () => {
    // "Í A eyðir saltsýran öllum basanum … Í B fer fimmtungur hans."
    expect(item.why).toContain('öllum basanum');
    expect(item.why).toContain('fimmtungur');
    expect(CAPACITY_SHARES[0]).toBeCloseTo(1, 12);
    expect(CAPACITY_SHARES[1]).toBeCloseTo(0.2, 12);
  });

  it('points a wrong pick at the buffer it got wrong, without the answer', () => {
    const [, bc, abc] = item.options;
    expect(bc.look).toContain('Reiknaðu B');
    expect(abc.look).toContain('Skoðaðu A');
    for (const option of [bc, abc]) {
      expect(option.look).not.toContain('Aðeins í C');
      for (const row of CAPACITY_ROWS) expect(option.look).not.toContain(ph(row.after));
    }
  });
});

describe('Stuðpúði eftir pöntun: the orders', () => {
  it('has two, one tested with acid and one with base', () => {
    expect(ORDERS.map((order) => order.reagent)).toEqual(['HCl', 'NaOH']);
    expect(ORDERS.map((order) => order.pair)).toEqual(['acetate', 'phosphate']);
    expect(ORDERS.map((order) => ph(order.ratio))).toEqual(['1,82', '1,58']);
  });

  it('offers one pair within a unit of the pH, and two that are not', () => {
    for (const order of [...ORDERS, ...ORDERS_AGAIN]) {
      expect(order.choices).toHaveLength(3);
      const within = order.choices.filter(
        (id) => Math.abs(order.targetPH - PAIRS[id].spec.pKa) <= 1
      );
      expect(within).toEqual([order.pair]);
    }
  });

  it('puts the right option in a different place in each of the three choices', () => {
    const places = choices.map((choice) =>
      choice.options.findIndex((option) => option.id === choice.right)
    );
    expect(places).toEqual([0, 1, 2]);
  });

  it('takes the ratio to three per cent and nothing far from it', () => {
    for (const order of [...ORDERS, ...ORDERS_AGAIN]) {
      expect(gradeRatio(order, order.ratio)).toBe(true);
      expect(gradeRatio(order, Number(order.ratio.toFixed(2)))).toBe(true);
      expect(gradeRatio(order, Number(order.ratio.toFixed(order.ratio < 1 ? 2 : 1)))).toBe(true);
      expect(gradeRatio(order, order.ratio * (1 + RATIO_TOLERANCE + 0.01))).toBe(false);
      const diff = order.targetPH - PAIRS[order.pair].spec.pKa;
      for (const wrong of [
        0,
        order.ratio * 2,
        order.ratio / 2,
        NaN,
        -order.ratio,
        1 / order.ratio,
        diff,
      ]) {
        expect(gradeRatio(order, wrong)).toBe(false);
      }
    }
  });

  it('reads a wrong ratio with the levels’ own slips', () => {
    for (const order of [...ORDERS, ...ORDERS_AGAIN]) {
      const diff = Math.abs(order.targetPH - PAIRS[order.pair].spec.pKa);
      const made = Math.exp(order.targetPH - PAIRS[order.pair].spec.pKa);
      expect(ratioVerdict(order, 1 / order.ratio)).toBe(RATIO_SLIP_TEXT.ofugt);
      expect(ratioVerdict(order, diff)).toBe(RATIO_SLIP_TEXT.mismunur);
      expect(ratioVerdict(order, made)).toBe(RATIO_SLIP_TEXT.e);
      expect(ratioVerdict(order, 99)).toBe(RATIO_METHOD);
      for (const value of [1 / order.ratio, diff, made, 99]) {
        expect(ratioVerdict(order, value)).not.toContain(ph(order.ratio));
      }
      expect(ratioWhy(order)).toContain(`= ${ph(order.ratio)}`);
    }
  });

  it('prints a model recipe that fills the order with room to spare', () => {
    expect(ORDERS.map((order) => order.model)).toEqual([
      { acid: 0.1, base: 0.18 },
      { acid: 0.05, base: 0.079 },
    ]);
    for (const order of [...ORDERS, ...ORDERS_AGAIN]) {
      expect(order.modelTest.passes).toBe(true);
      expect(order.modelTest.before).toBe(order.targetPH);
      expect(order.modelTest.shift).toBeLessThanOrEqual(order.limit - 0.02 + 1e-9);
      expect(order.model.acid + order.model.base).toBeLessThanOrEqual(order.cap);
      expect(modelAnswer(order)).toBe(`Rétt svar, til dæmis: ${modelWords(order)}`);
    }
    expect(modelWords(ORDERS[0])).toBe(
      '0,10 mól af ediksýru (CH₃COOH) og 0,18 mól af natríumasetati (CH₃COONa)'
    );
  });

  it('takes any recipe that fills an order, and the ratio alone is not enough', () => {
    for (const order of [...ORDERS, ...ORDERS_AGAIN]) {
      const fits = [1, 1.2, 1.5].map((times) => order.model.acid * times);
      for (const acid of fits) {
        expect(testRecipe(order.spec, acid, acid * order.ratio).passes).toBe(true);
      }
      // The right ratio in a tenth of the amounts starts right and does not hold.
      const thin = testRecipe(
        order.spec,
        order.model.acid / 10,
        (order.model.acid / 10) * order.ratio
      );
      expect(thin.startsRight).toBe(true);
      expect(thin.holds).toBe(false);
    }
  });

  it('tells a recipe that fails what its own test showed, and never the model', () => {
    for (const order of [...ORDERS, ...ORDERS_AGAIN]) {
      const { acid } = order.model;
      const thin = testRecipe(order.spec, acid / 10, (acid / 10) * order.ratio);
      const low = testRecipe(order.spec, acid, (acid * order.ratio) / 4);
      const high = testRecipe(order.spec, acid, acid * order.ratio * 4);
      const much = testRecipe(order.spec, order.cap, order.cap * order.ratio);
      expect(recipeVerdict(order, thin)).toContain('fleiri mól af báðum efnum');
      expect(recipeVerdict(order, thin)).toContain(ph(thin.before));
      expect(recipeVerdict(order, thin)).toContain(ph(thin.after));
      expect(recipeVerdict(order, low)).toContain('meira af basanum');
      expect(recipeVerdict(order, low)).toContain(ph(low.before));
      expect(recipeVerdict(order, high)).toContain('minna af basanum');
      expect(recipeVerdict(order, much)).toContain('nota má í mesta lagi');
      expect(recipeVerdict(order, much)).toContain(written(much.total));
      for (const test of [thin, low, high, much]) {
        expect(test.passes).toBe(false);
        expect(recipeVerdict(order, test)).not.toContain(modelWords(order));
        expect(recipeVerdict(order, test)).not.toContain(ph(order.ratio));
      }
      // A recipe that passes is told nothing is wrong.
      expect(recipeVerdict(order, order.modelTest)).toBe('');
    }
  });

  it('states each order on its card', () => {
    const [first, second] = ORDERS;
    expect(first.title).toBe('Pöntun 1');
    expect(first.lines).toEqual([
      '1,0 L af stuðpúða með pH 5,00 (± 0,05)',
      'Þolir 0,010 mól af HCl: pH breytist í mesta lagi um 0,10',
      'Í mesta lagi 0,50 mól af efnum samtals',
    ]);
    expect(second.lines[0]).toBe('0,50 L af stuðpúða með pH 7,40 (± 0,05)');
    expect(second.lines[1]).toContain('0,0050 mól af NaOH');
    expect(recipeFields(first)).toEqual({
      acid: 'Mól af ediksýru (CH₃COOH)',
      base: 'Mól af natríumasetati (CH₃COONa)',
    });
  });
});

describe('the run of Stuðpúði eftir pöntun', () => {
  it('is nine steps: two additions, three buffers, then two orders of three steps', () => {
    expect(ORDER_ITEMS.map((item) => item.id)).toEqual([
      'add-acid',
      'add-base',
      'capacity',
      'pair-1',
      'ratio-1',
      'recipe-1',
      'pair-2',
      'ratio-2',
      'recipe-2',
    ]);
  });

  it('teaches before the first step and before the first order', () => {
    expect(Object.keys(ORDER_TEACHING).map(Number)).toEqual([0, 3]);
    expect(ORDER_ITEMS[3].id).toBe('pair-1');
  });

  it('gives the recipe step the ratio the step before it asked for', () => {
    for (const [i, order] of [...ORDERS, ...ORDERS_AGAIN].entries()) {
      const items = ORDER_ROUNDS[Math.floor(i / ORDERS.length)];
      const recipe = items.find((item) => item.id === `recipe-${order.number}`)!;
      expect(recipe.kind).toBe('recipe');
      if (recipe.kind === 'recipe') expect(recipe.lead).toContain(ph(order.ratio));
      const ratio = items.find((item) => item.id === `ratio-${order.number}`)!;
      if (ratio.kind === 'ratio') expect(ratio.lead).not.toContain(ph(order.ratio));
    }
  });
});

describe('every sentence', () => {
  const pageText = (page: TeachPage): string[] =>
    page.blocks.flatMap((block) =>
      block.kind === 'text' ? [block.text] : block.kind === 'list' ? block.items : block.lines
    );

  const all: string[] = [
    SORT_SUBTITLE,
    SORT_CLOSING,
    ORDER_SUBTITLE,
    ORDER_CLOSING,
    ...pageText(SORT_TEACHING),
    ...Object.values(ORDER_TEACHING).flatMap(pageText),
    ...GLASSES.flatMap((glass) => [...glass.contents, glass.why]),
    ...[...ADDITIONS, ...ADDITIONS_AGAIN].flatMap((item) => [
      additionLead(item),
      additionWhy(item),
      additionAnswer(item),
    ]),
    ...choices.flatMap((choice) => [
      choice.lead,
      choice.question,
      choice.why,
      choice.after ?? '',
      ...(choice.list ?? []),
      ...choice.options.flatMap((option) => [option.label, option.look]),
    ]),
    ...[...ORDERS, ...ORDERS_AGAIN].flatMap((order) => [
      order.title,
      ...order.lines,
      ratioWhy(order),
      modelWords(order),
    ]),
  ];

  it('writes every decimal with a comma', () => {
    expect(all.length).toBeGreaterThan(80);
    for (const text of all) expect(text).not.toMatch(/\d\.\d/);
  });

  it('writes H⁺ and never the hydronium ion', () => {
    for (const text of all) expect(text).not.toContain('H₃O');
  });
});
