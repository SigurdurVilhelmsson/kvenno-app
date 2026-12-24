/**
 * Vetnistilraunin: the chemistry and the words behind the screen.
 *
 * Nothing in this lab is typed in as an answer, so these hold what it is worked out from: the
 * worksheet's row of metals against the book's electrode potentials, the two equations against
 * the checker that grades the student, and the salt's ions against its formula. They also hold
 * the rule every game follows: a first wrong verdict says what is wrong with the student's own
 * answer and never gives the answer.
 */
import { describe, expect, it } from 'vitest';

import { ELECTRODE_POTENTIALS } from '@shared/data/electrode-potentials';

import {
  ASKED,
  AT,
  BALANCED,
  LABS,
  NOT_REDUCED,
  PICTURE,
  PREDICTION,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  ROW_CAPTION,
  ROW_RULE,
  SEEN,
  STEPS,
  TOO_FEW,
  TOO_MANY,
  VETNISBEKKUR_TITLE,
  balanceReason,
  choiceReason,
  items,
  severalReason,
  severalRight,
  type BalanceItem,
  type ChoiceItem,
  type SeveralItem,
} from '../data/vetnisbekkur';
import { checkBalance } from '../utils/balanceChecker';
import {
  BURNING,
  COUPLES,
  HYDROGEN,
  IN_TUBE_A,
  LAB_GAS,
  LAB_METAL,
  SALT,
  SERIES,
  balance,
  beforeHydrogen,
  coefficientsOf,
  ionCharge,
  ionText,
  releasesHydrogen,
  saltIons,
  timesLighterThanAir,
  written,
  type Metal,
} from '../utils/vetnisbekkur';

const choices = items.filter((item): item is ChoiceItem => item.kind === 'choice');
const several = items.filter((item): item is SeveralItem => item.kind === 'several');
const equations = items.filter((item): item is BalanceItem => item.kind === 'balance');

/** Every sentence a student can read on the screen. */
const allText = JSON.stringify([
  VETNISBEKKUR_TITLE,
  ROW_CAPTION,
  ROW_RULE,
  items,
  LABS,
  PREDICTION,
  PICTURE,
  RECORD,
  TOO_MANY,
  TOO_FEW,
  BALANCED,
  NOT_REDUCED,
  RESULT_NOTE,
  RESULT_LINE,
]);
const count = (needle: RegExp) => (allText.match(needle) ?? []).length;

describe('the row of metals', () => {
  const tabled = SERIES.filter((entry) => COUPLES[entry] !== undefined);

  it('stands in the order of the book’s electrode potentials', () => {
    const potentials = tabled.map((entry) => ELECTRODE_POTENTIALS[COUPLES[entry]!].e);
    expect(potentials).toEqual([...potentials].sort((a, b) => a - b));
    expect(new Set(potentials).size).toBe(potentials.length);
  });

  it('puts before hydrogen exactly the metals that release it', () => {
    const metals = tabled.filter((entry): entry is Metal => entry !== HYDROGEN);
    expect(metals.length).toBeGreaterThan(15);
    for (const metal of metals) {
      expect(releasesHydrogen(metal), metal).toBe(beforeHydrogen(metal));
    }
  });

  it('asks only about metals the book’s table holds, some on each side of hydrogen', () => {
    for (const { metal } of ASKED) expect(COUPLES[metal], metal).toBeDefined();
    const releasing = ASKED.filter(({ metal }) => releasesHydrogen(metal)).map((m) => m.metal);
    expect(releasing).toEqual(['Zn', 'Fe']);
    expect(ASKED.length - releasing.length).toBe(2);
  });

  it('has the metal of the lab before hydrogen', () => {
    expect(releasesHydrogen(LAB_METAL)).toBe(true);
  });
});

describe('the two equations', () => {
  it('balances tube A and the flame in the lowest whole numbers', () => {
    expect(coefficientsOf(balance(IN_TUBE_A))).toEqual([1, 2, 1, 1]);
    expect(written(balance(IN_TUBE_A))).toBe('Mg + 2 HCl → MgCl₂ + H₂');
    expect(coefficientsOf(balance(BURNING))).toEqual([2, 1, 2]);
    expect(written(balance(BURNING))).toBe('2 H₂ + O₂ → 2 H₂O');
  });

  it('agrees with the checker that grades the student', () => {
    for (const { equation } of equations) {
      const split = equation.reactants.length;
      const all = coefficientsOf(equation);
      const result = checkBalance(
        equation.reactants,
        equation.products,
        all.slice(0, split),
        all.slice(split)
      );
      expect(result.isBalanced && result.isReduced).toBe(true);
    }
  });

  it('refuses an equation the steppers cannot balance', () => {
    expect(() => balance({ reactants: ['H₂'], products: ['O₂'] })).toThrow();
  });

  it('asks for both of the worksheet’s equations, tube A first', () => {
    expect(equations.map((item) => item.id)).toEqual(['jafna', 'bruni']);
    expect(AT.jafna).toBeLessThan(AT.bruni);
  });
});

describe('the ions of the salt', () => {
  it('takes the metal’s charge from the book and the other ion’s from the formula', () => {
    const { cation, anion } = saltIons();
    expect(SALT).toBe('MgCl₂');
    expect(cation).toEqual({ symbol: 'Mg', charge: 2, count: 1 });
    expect(anion).toEqual({ symbol: 'Cl', charge: -1, count: 2 });
    expect(cation.charge * cation.count + anion.charge * anion.count).toBe(0);
    expect(ionCharge('Na')).toBe(1);
    expect(ionCharge('Al')).toBe(3);
  });

  it('writes an ion as the book does', () => {
    expect(ionText('Mg', 2)).toBe('Mg²⁺');
    expect(ionText('Cl', -1)).toBe('Cl⁻');
    expect(ionText('Na', 1)).toBe('Na⁺');
  });

  it('offers one pair of ions that leaves the salt uncharged', () => {
    const item = items[AT.jonir] as ChoiceItem;
    const digits = '⁰¹²³⁴⁵⁶⁷⁸⁹';
    const charge = (ion: string) => {
      const size = [...ion].filter((c) => digits.includes(c)).map((c) => digits.indexOf(c));
      return (size.length ? size[0] : 1) * (ion.endsWith('⁺') ? 1 : -1);
    };
    const { cation, anion } = saltIons();
    const neutral = item.options.filter(({ text }) => {
      const [plus, minus] = text.split(' og ');
      return charge(plus) * cation.count + charge(minus) * anion.count === 0;
    });
    expect(neutral.map((option) => option.id)).toEqual(['rett']);
    expect(neutral[0].correct).toBe(true);
  });
});

describe('lighter than the air', () => {
  it('works out how much lighter the lab’s gas is, and says the number it works out', () => {
    expect(LAB_GAS).toBe('H₂');
    expect(Math.round(timesLighterThanAir())).toBe(14);
    expect(PREDICTION.explanation).toContain('um 14 sinnum léttari');
  });
});

describe('the items', () => {
  it('are eight, with one prediction before the last', () => {
    expect(items.map((item) => item.id)).toEqual([
      'rodin',
      'jafna',
      'hvarfefni',
      'jonir',
      'malmur',
      'upp',
      'bruni',
      'munur',
    ]);
    expect(STEPS).toBe(9);
    expect(PREDICTION.before).toBe(AT.munur);
    expect(PREDICTION.options.map((option) => option.id)).toContain(PREDICTION.outcome);
  });

  it('give every choice one right option and at least three to pick from', () => {
    for (const item of choices) {
      expect(item.options.filter((option) => option.correct).length, item.id).toBe(1);
      expect(item.options.length, item.id).toBeGreaterThanOrEqual(3);
      expect(new Set(item.options.map((option) => option.text)).size).toBe(item.options.length);
    }
  });

  it('do not always put the right option in the same place', () => {
    const places = choices.map((item) => item.options.findIndex((option) => option.correct));
    expect(new Set(places).size).toBeGreaterThan(1);
  });

  it('mark as releasing exactly the metals before hydrogen', () => {
    const [item] = several;
    expect(several.length).toBe(1);
    for (const option of item.options) {
      expect(option.correct, option.id).toBe(releasesHydrogen(option.id as Metal));
    }
    expect(severalRight(item, new Set(['Zn', 'Fe']))).toBe(true);
    expect(severalRight(item, new Set(['Zn']))).toBe(false);
    expect(severalRight(item, new Set(['Zn', 'Fe', 'Cu']))).toBe(false);
  });

  it('do their acts in the order the worksheet does', () => {
    expect(items.filter((item) => item.lab).map((item) => [item.id, item.lab])).toEqual([
      ['hvarfefni', 'glasA'],
      ['upp', 'safna'],
      ['bruni', 'eldspyta'],
    ]);
    for (const lab of Object.values(LABS)) {
      expect(lab.status.length).toBe(lab.actions.length + 1);
      expect(lab.status[0]).toBeNull();
    }
  });
});

describe('a first wrong verdict', () => {
  it('on a choice says where to look and never gives the answer', () => {
    for (const item of choices) {
      const right = item.options.find((option) => option.correct)!;
      for (const wrong of item.options.filter((option) => !option.correct)) {
        const first = choiceReason(item, wrong.id, false);
        expect(first, `${item.id}/${wrong.id}`).not.toBe('');
        expect(first).not.toBe(item.answer);
        expect(first).not.toContain(right.text);
        // The second wrong try prints the worked answer.
        expect(choiceReason(item, wrong.id, true)).toBe(item.answer);
      }
      expect(choiceReason(item, right.id, false)).toBe(item.answer);
    }
  });

  it('on the marks says which way they are off, never which metal', () => {
    const [item] = several;
    const tooMany = severalReason(item, new Set(['Zn', 'Fe', 'Cu']), false);
    const tooFew = severalReason(item, new Set(['Zn']), false);
    const both = severalReason(item, new Set(['Zn', 'Ag']), false);
    expect(tooMany).toBe(TOO_MANY);
    expect(tooFew).toBe(TOO_FEW);
    expect(both).toBe(`${TOO_MANY} ${TOO_FEW}`);
    for (const line of [tooMany, tooFew, both]) {
      for (const { metal, name } of ASKED) {
        expect(line.toLowerCase()).not.toContain(name);
        expect(line).not.toContain(`(${metal})`);
      }
    }
    expect(severalReason(item, new Set(['Zn']), true)).toBe(item.answer);
    expect(severalReason(item, new Set(['Zn', 'Fe']), false)).toBe(item.answer);
  });

  it('on an equation counts the student’s own atoms, and prints the coefficients only at the end', () => {
    for (const item of equations) {
      const { reactants, products } = item.equation;
      const ones = checkBalance(
        reactants,
        products,
        reactants.map(() => 1),
        products.map(() => 1)
      );
      expect(ones.isBalanced).toBe(false);
      const first = balanceReason(item, ones, false);
      expect(first).not.toBe('');
      expect(first).not.toContain(written(item.equation));
      expect(first).not.toContain('Réttir stuðlar');
      expect(balanceReason(item, ones, true)).toContain(
        `Réttir stuðlar eru: ${written(item.equation)}.`
      );

      const doubled = checkBalance(
        reactants,
        products,
        reactants.map((m) => m.coefficient * 2),
        products.map((m) => m.coefficient * 2)
      );
      expect(doubled.isBalanced).toBe(true);
      expect(doubled.isReduced).toBe(false);
      expect(balanceReason(item, doubled, false)).toBe(NOT_REDUCED);

      const right = checkBalance(
        reactants,
        products,
        reactants.map((m) => m.coefficient),
        products.map((m) => m.coefficient)
      );
      expect(balanceReason(item, right, false)).toBe(BALANCED);
    }
  });
});

describe('the Mæliblað', () => {
  it('has a line for everything an item settles and everything the lab shows', () => {
    const keys = RECORD.map((line) => line.key);
    expect(new Set(keys).size).toBe(keys.length);
    const about = items.flatMap((item) => item.lines);
    const seen = SEEN.map((entry) => entry.line);
    expect([...new Set([...about, ...seen])].sort()).toEqual([...keys].sort());
    // What tube B shows is no item's own line: the lab writes it when the match is lit.
    expect(about).not.toContain('glasB');
  });

  it('writes both equations as the worksheet does', () => {
    const value = (key: string) => RECORD.find((line) => line.key === key)!.value;
    expect(value('jafna')).toBe('Mg(s) + 2HCl(aq) → MgCl₂(aq) + H₂(g)');
    expect(value('bruni')).toBe('2 H₂ + O₂ → 2 H₂O');
    expect(value('rodin')).toBe('Sink og járn');
  });
});

describe('the words', () => {
  it('names each of the worksheet’s own words once, beside the governed one', () => {
    expect(ROW_CAPTION).toContain('Virkniröð málma');
    expect(count(/spennuröð/gi)).toBe(1);
    expect(count(/magníum/gi)).toBe(1);
    // The worksheet's shorter word for an ionic compound is not named: the glossary guard
    // refuses that form anywhere in a game.
    expect(count(/jónaefni/gi)).toBeGreaterThan(0);
  });

  it('calls the lab a tilraun, and a product myndefni', () => {
    expect(VETNISBEKKUR_TITLE).toBe('Vetnistilraunin');
    expect(allText).not.toMatch(/bekk/i);
    expect(allText).not.toMatch(/afurð/i);
    expect(allText).not.toMatch(/H₃O/);
  });

  it('describes every picture it draws', () => {
    for (const [stage, words] of Object.entries(PICTURE)) {
      expect(words.length, stage).toBeGreaterThan(10);
    }
  });
});
