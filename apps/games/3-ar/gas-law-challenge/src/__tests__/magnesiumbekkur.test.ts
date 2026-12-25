/**
 * Magnesíumtilraunin: the numbers, the equations and the judging.
 *
 * The screen is the class lab Tilraun 1 (Upprifjun með athugunum). Its numbers
 * are worked out from the worksheet's quantities and the one reading the screen
 * invents, never stored, so these tests work each one out a second way, hold
 * every equation balanced and in lowest whole numbers, and hold the judging to
 * the rules every lab screen follows: a value worked without rounding on the
 * way is right, and so is one written to the data's two figures; a known slip
 * gets a hint that names it; a first verdict never prints the answer; and an
 * entry the screen cannot read is asked again without spending a try.
 */
import { describe, expect, it } from 'vitest';

import { formatDecimal, molarMassOf } from '@shared/utils';

import {
  AT,
  COEFFICIENT_FIELDS,
  COMMA,
  EQUATION,
  FACTS,
  items,
  judge,
  judgeEquation,
  judgeField,
  LABS,
  NOT_BALANCED,
  NOT_REDUCED,
  PICTURE,
  PREDICTION,
  RECORD,
  SHOWN,
  SHOWN_STRIP,
  STEPS,
  TARGETS,
  TOLERANCE,
  UNREADABLE,
  WHOLE_COEFFICIENTS,
  type FieldKey,
} from '../data/magnesiumbekkur';
import {
  ACID,
  acidLitres,
  acidMoles,
  acidPerMetal,
  acidUsed,
  DECIMALS,
  ionMolar,
  ionMolarRaw,
  ionsPerMetal,
  isBalanced,
  isReduced,
  longestCm,
  longestCmRaw,
  METAL,
  metalMolarMass,
  mostGrams,
  mostGramsRaw,
  mostMoles,
  OXIDE,
  REACTIONS,
  READINGS,
  rounded,
  SALT,
  stockMl,
  stockMlRaw,
  stripDissolves,
  stripGrams,
  stripMoles,
  stripMolesRaw,
  tally,
  withCoefficients,
  WORKSHEET,
  written,
} from '../engine/magnesiumbekkur';

const KEYS = Object.keys(TARGETS) as FieldKey[];
/** A number as a student types it, with a comma. */
const typed = (value: number): string => String(value).replace('.', ',');
/** The four coefficients of magnesium in acid, as typed. */
const coefficients = (...values: (number | string)[]) =>
  Object.fromEntries(COEFFICIENT_FIELDS.map((field, i) => [field.key, String(values[i] ?? '')]));

describe('the equations', () => {
  it('are balanced, in atoms and in charge, and in lowest whole numbers', () => {
    for (const [name, reaction] of Object.entries(REACTIONS)) {
      expect(isBalanced(reaction), name).toBe(true);
      expect(isReduced(reaction), name).toBe(true);
      for (const { symbol, left, right } of tally(reaction)) {
        expect(left, `${name} ${symbol}`).toBe(right);
        expect(left, `${name} ${symbol}`).toBeGreaterThan(0);
      }
    }
  });

  it('are written as the class writes them', () => {
    expect(EQUATION.burning).toBe('2Mg(s) + O₂(g) → 2MgO(s)');
    expect(EQUATION.inAcid).toBe('Mg(s) + 2HCl(aq) → MgCl₂(aq) + H₂(g)');
    expect(EQUATION.net).toBe('Mg(s) + 2H⁺(aq) → Mg²⁺(aq) + H₂(g)');
    expect(EQUATION.hydrogen).toBe('2H₂(g) + O₂(g) → 2H₂O(g)');
  });

  it('sees an equation that is not balanced, and one that is not reduced', () => {
    const { IN_ACID, IN_ACID_NET } = REACTIONS;
    expect(isBalanced(withCoefficients(IN_ACID, [1, 1, 1, 1]))).toBe(false);
    expect(isBalanced(withCoefficients(IN_ACID, [2, 4, 2, 2]))).toBe(true);
    expect(isReduced(withCoefficients(IN_ACID, [2, 4, 2, 2]))).toBe(false);
    // Atoms alone do not balance an ionic equation: the charge must too.
    expect(isBalanced(withCoefficients(IN_ACID_NET, [1, 2, 1, 1]))).toBe(true);
    const neutral = { ...IN_ACID_NET, right: IN_ACID_NET.right.map(({ charge: _, ...t }) => t) };
    expect(isBalanced(neutral)).toBe(false);
    expect(() => withCoefficients(IN_ACID, [1, 2, 1])).toThrow();
  });

  it('takes the ratios the sums use from the coefficients', () => {
    expect(acidPerMetal()).toBe(2);
    expect(ionsPerMetal()).toBe(1);
    expect(written(REACTIONS.IN_ACID)).toContain(`2${ACID}`);
    expect(written(REACTIONS.IN_ACID)).toContain(SALT);
    expect(written(REACTIONS.BURNING)).toContain(OXIDE);
  });

  it('offers the right equation once among the choices, and no other balanced one', () => {
    for (const id of ['bruni', 'vatn'] as const) {
      const options = items[AT[id]].options!;
      expect(options.filter((option) => option.correct)).toHaveLength(1);
      expect(new Set(options.map((option) => option.text)).size).toBe(options.length);
    }
    expect(items[AT.bruni].options!.find((option) => option.correct)!.text).toBe(EQUATION.burning);
    expect(items[AT.vatn].options!.find((option) => option.correct)!.text).toBe(EQUATION.hydrogen);
  });
});

describe('the numbers, worked out a second way', () => {
  it('takes magnesium at 24,31 g/mól, as the class’s table prints it', () => {
    expect(metalMolarMass()).toBe(rounded(molarMassOf(METAL), 2));
    expect(metalMolarMass()).toBe(24.31);
    expect(SHOWN.molarMass.text).toBe('24,31');
  });

  it('finds the most magnesium 5,0 mL of 2,0 M acid can dissolve', () => {
    // 0,0050 L × 2,0 M = 0,010 mól of HCl, and each Mg takes two.
    expect(acidLitres()).toBeCloseTo(0.005, 12);
    expect(acidMoles()).toBe(0.01);
    expect(mostMoles()).toBe(0.005);
    expect(mostGramsRaw()).toBeCloseTo(0.005 * 24.31, 12);
    expect(mostGrams()).toBe(0.122);
    expect(longestCmRaw()).toBeCloseTo(0.122 / 0.016, 12);
    expect(longestCm()).toBe(7.6);
  });

  it('finds the mól in the group’s piece and the Mg²⁺ it leaves in the acid', () => {
    expect(stripGrams()).toBe(rounded(READINGS.stripCm * WORKSHEET.gramsPerCm, 4));
    expect(stripGrams()).toBe(0.0336);
    expect(stripMolesRaw()).toBeCloseTo(0.0336 / 24.31, 12);
    expect(stripMoles()).toBe(0.00138);
    expect(ionMolarRaw()).toBeCloseTo(0.00138 / 0.005, 12);
    expect(ionMolar()).toBe(0.28);
    expect(acidUsed()).toBe(0.00276);
  });

  it('gives the group a piece the acid dissolves whole, with acid to spare', () => {
    expect(stripDissolves()).toBe(true);
    expect(READINGS.stripCm).toBeLessThan(longestCm());
    expect(acidUsed()).toBeLessThan(acidMoles());
    // "ca 2 cm": the invented length is near the worksheet's, and not the round 2.
    expect(Math.abs(READINGS.stripCm - WORKSHEET.burntCm)).toBeLessThanOrEqual(0.3);
    expect(READINGS.stripCm).not.toBe(WORKSHEET.burntCm);
  });

  it('dilutes 12,0 M acid to 500 mL of 2,0 M with M₁V₁ = M₂V₂', () => {
    expect(stockMlRaw()).toBeCloseTo((2.0 * 500) / 12.0, 12);
    expect(stockMl()).toBe(83);
    // The HCl is the same before and after.
    expect(WORKSHEET.stockMolar * stockMlRaw()).toBeCloseTo(
      WORKSHEET.acidMolar * WORKSHEET.dilutedMl,
      9
    );
  });

  it('prints every value with the decimals of its line, and a comma', () => {
    expect(SHOWN.acidMoles.text).toBe('0,010');
    expect(SHOWN.mostMoles.text).toBe('0,0050');
    expect(SHOWN.mostGrams.text).toBe('0,122');
    expect(SHOWN.longest.text).toBe('7,6');
    expect(SHOWN.stripGrams.text).toBe('0,0336');
    expect(SHOWN.stripMoles.text).toBe('0,00138');
    expect(SHOWN.acidUsed.text).toBe('0,00276');
    expect(SHOWN.ionMolar.text).toBe('0,28');
    expect(SHOWN.stockMl.text).toBe('83');
    expect(SHOWN_STRIP.text).toBe(formatDecimal(READINGS.stripCm, DECIMALS.cm));
    for (const shown of Object.values(SHOWN)) expect(shown.text).not.toContain('.');
  });

  it('lets each worked answer be followed from the numbers it prints', () => {
    const lengd = items[AT.lengd].answer;
    for (const key of ['acidMoles', 'mostMoles', 'molarMass', 'mostGrams', 'longest'] as const) {
      expect(lengd, key).toContain(SHOWN[key].text);
    }
    const styrkur = items[AT.styrkur].answer;
    for (const key of ['stripGrams', 'molarMass', 'stripMoles', 'ionMolar', 'acidUsed'] as const) {
      expect(styrkur, key).toContain(SHOWN[key].text);
    }
    expect(items[AT.thynning].answer).toContain(`${SHOWN.stockMl.text} mL`);
    expect(items[AT.jafna].answer).toContain(EQUATION.inAcid);
    expect(items[AT.gerd].answer).toContain(EQUATION.net);
  });
});

describe('the run', () => {
  it('is eleven items and one prediction', () => {
    expect(items).toHaveLength(11);
    expect(STEPS).toBe(12);
    expect(new Set(items.map((item) => item.id)).size).toBe(11);
  });

  it('writes each item that is about a line on a line of the Mæliblað', () => {
    const lines = RECORD.map((line) => line.key);
    expect(new Set(lines).size).toBe(lines.length);
    for (const item of items) if (item.line) expect(lines, item.id).toContain(item.line);
    // Balancing the equation is about no one line.
    expect(items[AT.jafna].line).toBeUndefined();
  });

  it('has one right option in each choice, a way to look again at every wrong one', () => {
    for (const item of items) {
      if (item.options) {
        expect(
          item.options.filter((option) => option.correct),
          item.id
        ).toHaveLength(1);
        expect(item.fields).toBeUndefined();
        for (const option of item.options.filter((each) => !each.correct)) {
          expect(option.look, `${item.id} ${option.id}`).toBeTruthy();
        }
      } else {
        expect(item.fields!.length, item.id).toBeGreaterThan(0);
        if (item.id === 'jafna') continue;
        for (const field of item.fields!) expect(KEYS, item.id).toContain(field.key);
      }
    }
  });

  it('never says the right option in what a wrong one is told to look at', () => {
    for (const item of items.filter((each) => each.options)) {
      const right = item.options!.find((option) => option.correct)!;
      for (const option of item.options!.filter((each) => !each.correct)) {
        expect(option.look, `${item.id} ${option.id}`).not.toContain(right.text);
        expect(option.look, `${item.id} ${option.id}`).not.toBe(item.answer);
      }
    }
  });

  it('does each set of acts once, before the question it leads to', () => {
    const used = items.flatMap((item) => (item.lab ? [item.lab] : []));
    expect(used).toEqual(['brenna', 'syra', 'butur', 'eldspyta']);
    for (const lab of Object.values(LABS)) {
      expect(lab.status).toHaveLength(lab.actions.length + 1);
      expect(lab.status[0]).toBeNull();
    }
  });

  it('asks whether the ash dissolves before it is put in water, and it does not', () => {
    expect(PREDICTION.before).toBe(AT.oxun);
    expect(PREDICTION.options.map((option) => option.id)).toContain(PREDICTION.outcome);
    expect(PREDICTION.outcome).toBe('eftir');
    expect(PREDICTION.explanation).toContain('torleyst');
  });

  it('names each worksheet word once beside the governed one', () => {
    const words = [...items.map((item) => item.prompt), ...Object.values(LABS).map((l) => l.task)];
    const text = words.join(' ');
    expect(text.match(/magníumborði/g)).toHaveLength(1);
    expect(text.match(/hvarfavarmi/g)).toHaveLength(1);
    expect(text.match(/óþynnt/g)).toHaveLength(1);
    expect(text).toContain('magnesíumborða');
    expect(text).toContain('vermibreyting');
    expect(text).toContain('Megn saltsýra');
  });

  it('gives a fact sheet or a drawing only where the data has one', () => {
    for (const id of Object.keys(FACTS)) expect(Object.keys(AT)).toContain(id);
    for (const sheet of Object.values(FACTS)) {
      expect(sheet!.rows.length).toBeGreaterThan(0);
      for (const [label, value] of sheet!.rows) {
        expect(label).toBeTruthy();
        expect(value).toBeTruthy();
        expect(value).not.toMatch(/\d\.\d/);
      }
    }
    for (const label of Object.values(PICTURE)) expect(label.length).toBeGreaterThan(10);
  });

  it('prints no answer beside the question that asks for it', () => {
    const beside = (id: 'lengd' | 'styrkur' | 'thynning') =>
      [items[AT[id]].prompt, ...FACTS[id]!.rows.flat(), FACTS[id]!.note ?? ''].join(' ');
    expect(beside('lengd')).not.toContain(SHOWN.mostGrams.text);
    expect(beside('lengd')).not.toContain(`${SHOWN.longest.text} cm`);
    expect(beside('styrkur')).not.toContain(SHOWN.stripMoles.text);
    expect(beside('styrkur')).not.toContain(`${SHOWN.ionMolar.text} M`);
    expect(beside('thynning')).not.toContain(`${SHOWN.stockMl.text} mL`);
    // The equation to balance is shown with every coefficient one.
    expect(items[AT.jafna].prompt).toContain('Mg(s) + HCl(aq) → MgCl₂(aq) + H₂(g)');
    expect(items[AT.jafna].prompt).not.toContain(EQUATION.inAcid);
  });
});

describe('judging the coefficients', () => {
  it('takes one, two, one, one', () => {
    expect(judgeEquation(coefficients(1, 2, 1, 1))).toEqual({ right: true, hint: '' });
    expect(judge(items[AT.jafna], coefficients(1, 2, 1, 1)).right).toBe(true);
  });

  it('says a balanced equation is not in lowest whole numbers, and spends the try', () => {
    for (const double of [coefficients(2, 4, 2, 2), coefficients(3, 6, 3, 3)]) {
      expect(judgeEquation(double)).toEqual({ right: false, hint: NOT_REDUCED });
    }
  });

  it('names the atoms that do not add up in the student’s own equation', () => {
    const untouched = judgeEquation(coefficients(1, 1, 1, 1));
    expect(untouched.right).toBe(false);
    expect(untouched.ask).toBeUndefined();
    expect(untouched.hint).toContain(NOT_BALANCED);
    expect(untouched.hint).toContain('Vetni: 1 vinstra megin en 2 hægra megin.');
    expect(untouched.hint).toContain('Klór: 1 vinstra megin en 2 hægra megin.');
    expect(untouched.hint).not.toContain('Magnesíum');

    const metal = judgeEquation(coefficients(2, 2, 1, 1));
    expect(metal.hint).toContain('Magnesíum: 2 vinstra megin en 1 hægra megin.');
    expect(metal.hint).not.toContain('Vetni');
  });

  it('never prints the coefficients in a first verdict', () => {
    for (const attempt of [
      coefficients(1, 1, 1, 1),
      coefficients(2, 2, 1, 1),
      coefficients(1, 2, 1, 2),
      coefficients(2, 4, 2, 2),
      coefficients(1, 3, 1, 1),
    ]) {
      const { hint, right } = judgeEquation(attempt);
      expect(right).toBe(false);
      expect(hint).not.toContain(EQUATION.inAcid);
      expect(hint).not.toContain('2HCl');
    }
  });

  it('asks again, spending no try, for a coefficient that is no whole number of one or more', () => {
    for (const attempt of [
      coefficients(1, '', 1, 1),
      coefficients(1, '1,5', 1, 1),
      coefficients(1, 'tveir', 1, 1),
      coefficients(0, 2, 1, 1),
      coefficients(1, -2, 1, 1),
      coefficients(),
    ]) {
      expect(judgeEquation(attempt)).toEqual({
        right: false,
        hint: WHOLE_COEFFICIENTS,
        ask: true,
      });
    }
  });
});

describe('judging a typed number', () => {
  /** Each field worked without rounding anything on the way. */
  function unrounded(): Record<FieldKey, number> {
    const litres = WORKSHEET.acidMl / 1000;
    const most = (WORKSHEET.acidMolar * litres) / 2;
    const grams = most * molarMassOf(METAL);
    const moles = (READINGS.stripCm * WORKSHEET.gramsPerCm) / molarMassOf(METAL);
    return {
      m: grams,
      L: grams / WORKSHEET.gramsPerCm,
      n: moles,
      c: moles / litres,
      V: (WORKSHEET.acidMolar * WORKSHEET.dilutedMl) / WORKSHEET.stockMolar,
    };
  }

  it('takes the value worked without rounding on the way', () => {
    const values = unrounded();
    for (const key of KEYS) {
      expect(judgeField(key, typed(values[key])), key).toEqual({ right: true, hint: '' });
    }
  });

  it('takes the value as the Mæliblað prints it', () => {
    for (const key of KEYS) {
      expect(judgeField(key, TARGETS[key].printed.text).right, key).toBe(true);
    }
  });

  it('takes the answer written to the data’s two figures, and what follows from it', () => {
    // 2,0 M, 5,0 mL and 0,016 g/cm carry two figures each.
    expect(judgeField('m', '0,12').right).toBe(true);
    // 0,12 g / 0,016 g/cm = 7,5 cm.
    expect(judgeField('L', '7,5').right).toBe(true);
    expect(judgeField('n', '0,0014').right).toBe(true);
    // 0,034 g / 24,31 g/mól, and 0,0014 mól / 0,0050 L.
    expect(judgeField('n', '0,00140').right).toBe(true);
    expect(judgeField('c', '0,28').right).toBe(true);
    expect(judgeField('c', '0,276').right).toBe(true);
    expect(judgeField('V', '83').right).toBe(true);
    expect(judgeField('V', '83,3').right).toBe(true);
    expect(judgeField('n', '1,38e-3').right).toBe(true);
  });

  it('marks to the share its tolerance names, and no wider', () => {
    for (const share of Object.values(TOLERANCE)) expect(share).toBeLessThanOrEqual(0.02);
    expect(judgeField('m', '0,13').right).toBe(false);
    expect(judgeField('m', '0,11').right).toBe(false);
    expect(judgeField('L', '7,2').right).toBe(false);
    expect(judgeField('L', '8,0').right).toBe(false);
    expect(judgeField('c', '0,26').right).toBe(false);
    expect(judgeField('c', '0,30').right).toBe(false);
    expect(judgeField('V', '80').right).toBe(false);
    expect(judgeField('V', '85').right).toBe(false);
  });

  it('rejects zero, double, half and a number it cannot read', () => {
    for (const key of KEYS) {
      const { raw, accepts } = TARGETS[key];
      for (const value of [0, 2 * raw, raw / 2, Number.NaN, -raw]) {
        expect(accepts(value), `${key} ${value}`).toBe(false);
      }
      expect(judgeField(key, '0').right, key).toBe(false);
      expect(judgeField(key, typed(2 * raw)).right, key).toBe(false);
      expect(judgeField(key, typed(raw / 2)).right, key).toBe(false);
    }
  });

  it('names each slip it knows, and counts none of them as right', () => {
    let slips = 0;
    for (const key of KEYS) {
      for (const slip of TARGETS[key].slips) {
        slips += 1;
        expect(TARGETS[key].accepts(slip.value), `${key} ${slip.value}`).toBe(false);
        expect(judgeField(key, typed(slip.value)), `${key} ${slip.value}`).toEqual({
          right: false,
          hint: slip.text,
        });
      }
    }
    expect(slips).toBeGreaterThanOrEqual(20);
  });

  it('keeps every slip apart from the others of its field', () => {
    for (const key of KEYS) {
      const values = TARGETS[key].slips.map((slip) => slip.value);
      values.forEach((value, i) => {
        for (const other of values.slice(i + 1)) {
          expect(Math.abs(value - other) / Math.abs(other), `${key} ${value}`).toBeGreaterThan(
            0.02
          );
        }
      });
    }
  });

  it('never prints the answer in a slip’s hint or in the general one', () => {
    for (const key of KEYS) {
      const { printed, slips, general, coarse } = TARGETS[key];
      for (const text of [...slips.map((slip) => slip.text), general, coarse]) {
        expect(text, key).not.toContain(printed.text);
      }
    }
  });

  it('sees the one-to-one slip in the grams: half the acid’s mól is what dissolves', () => {
    const verdict = judgeField('m', typed(rounded(acidMoles() * metalMolarMass(), 3)));
    expect(verdict.right).toBe(false);
    expect(verdict.hint).toContain('stuðlana');
  });

  it('sees a comma in the wrong place', () => {
    expect(judgeField('m', '1,22')).toEqual({ right: false, hint: COMMA });
    expect(judgeField('L', '76')).toEqual({ right: false, hint: COMMA });
    expect(judgeField('n', '0,0138')).toEqual({ right: false, hint: COMMA });
    expect(judgeField('c', '2,76')).toEqual({ right: false, hint: COMMA });
    expect(judgeField('V', '8,3')).toEqual({ right: false, hint: COMMA });
  });

  it('gives the general hint when it cannot say what went wrong', () => {
    for (const key of KEYS) {
      const off = TARGETS[key].raw * 1.37;
      expect(judgeField(key, typed(off)), key).toEqual({
        right: false,
        hint: TARGETS[key].general,
      });
    }
  });

  it('asks again, spending no try, for an entry it cannot read', () => {
    for (const key of KEYS) {
      for (const entry of ['', 'abc', '4,2,0', 'fjögur']) {
        expect(judgeField(key, entry), `${key} "${entry}"`).toEqual({
          right: false,
          hint: UNREADABLE,
          ask: true,
        });
      }
    }
  });

  it('never marks a right value wrong for being rounded further', () => {
    let asked = 0;
    for (const key of KEYS) {
      const { raw, printed, coarse } = TARGETS[key];
      for (let decimals = 0; decimals < printed.decimals; decimals += 1) {
        const value = rounded(raw, decimals);
        if (value === 0) continue;
        const verdict = judgeField(key, formatDecimal(value, decimals));
        if (verdict.right) continue;
        asked += 1;
        expect(verdict, `${key} ${value}`).toEqual({ right: false, hint: coarse, ask: true });
      }
    }
    // One figure of grams, mól or M, or a whole number of cm, says too little to mark.
    expect(asked).toBeGreaterThanOrEqual(4);
    expect(judgeField('m', '0,1').ask).toBe(true);
    expect(judgeField('L', '8').ask).toBe(true);
    expect(judgeField('n', '0,001').ask).toBe(true);
    expect(judgeField('c', '0,3').ask).toBe(true);
  });

  it('judges two fields together: asked again first, else the first that is wrong', () => {
    const item = items[AT.lengd];
    const m = SHOWN.mostGrams.text;
    const L = SHOWN.longest.text;
    expect(judge(item, { m, L })).toEqual({ right: true, hint: '' });
    expect(judge(item, { m: 'x', L: '5' }).ask).toBe(true);
    expect(judge(item, { m: '5', L: 'x' }).ask).toBe(true);
    const doubled = judge(item, { m: typed(rounded(acidMoles() * metalMolarMass(), 3)), L });
    expect(doubled.right).toBe(false);
    expect(doubled.hint).toContain('stuðlana');
    const multiplied = judge(item, { m, L: typed(mostGrams() * WORKSHEET.gramsPerCm) });
    expect(multiplied.right).toBe(false);
    expect(multiplied.hint).toContain('margfaldaðir');
  });

  it('refuses to judge a choice as a typed item', () => {
    expect(() => judge(items[AT.bruni], {})).toThrow();
  });
});
