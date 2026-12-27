/**
 * Blöðrutilraunin: the numbers and the judging.
 *
 * The bench is the class lab Tilraun 3 (Hlutleysing sýru með gasmyndun). Its
 * numbers are worked out from the worksheet's quantities and the readings the
 * bench invents, never stored, so these tests work each one out a second way
 * and hold the judging to the rules every bench follows: a value worked
 * without rounding on the way is right, a known slip gets a hint that names it,
 * a first verdict never prints the answer, and an entry the bench cannot read
 * is asked again without spending a try.
 */
import { describe, expect, it } from 'vitest';

import { formatDecimal, molarMassOf } from '@shared/utils';

import {
  AT,
  COMMA,
  FACTS,
  items,
  judge,
  judgeField,
  LABS,
  PERCENT_POINTS,
  PREDICTION,
  RECORD,
  SHOWN,
  STEPS,
  TARGETS,
  UNREADABLE,
  withAirLitres,
  type BenchItem,
  type FieldKey,
} from '../data/blodrubekkur';
import {
  ACID,
  acidMoles,
  balloonLitres,
  balloonLitresRaw,
  co2Moles,
  co2MolesRaw,
  DECIMALS,
  HPA_PER_ATM,
  limiting,
  mostLitres,
  mostLitresRaw,
  mostMoles,
  predictedRadiusRatio,
  pressureAtm,
  pressureAtmRaw,
  radiusCm,
  radiusCmRaw,
  READINGS,
  relativeStep,
  roomKelvin,
  rounded,
  SODA,
  sodaGrams,
  sodaGramsRaw,
  sodaMolarMass,
  sodaMoles,
  volumeStep,
  WORKSHEET,
  yieldPercent,
  yieldPercentRaw,
} from '../engine/blodrubekkur';
import { R } from '../types';

const KEYS = Object.keys(TARGETS) as FieldKey[];
/** A number as a student types it, with a comma. */
const typed = (value: number): string => String(value).replace('.', ',');

describe('the numbers, worked out a second way', () => {
  it('weighs 0,05 mól of matarsódi as 4,20 g', () => {
    // Na + H + C + 3 O, from the shared table.
    expect(sodaMolarMass()).toBeCloseTo(84.01, 2);
    expect(sodaGramsRaw()).toBeCloseTo(0.05 * molarMassOf(SODA), 10);
    expect(sodaGrams()).toBe(4.2);
    expect(sodaMoles()).toBe(0.05);
  });

  it('has more ediksýra than matarsódi, so the matarsódi limits', () => {
    // 4 % of 100 mL is 4 g, and CH₃COOH is 60,05 g/mól.
    expect(acidMoles()).toBeCloseTo(4 / molarMassOf(ACID), 3);
    expect(acidMoles()).toBeGreaterThan(sodaMoles());
    expect(limiting()).toBe('soda');
    expect(mostMoles()).toBe(sodaMoles());
  });

  it('turns the day’s hPa into atm with the book’s 1013,25', () => {
    expect(HPA_PER_ATM).toBeCloseTo(1013.25, 6);
    expect(pressureAtmRaw()).toBeCloseTo(READINGS.pressureHpa / 1013.25, 10);
    expect(pressureAtm()).toBe(0.99);
  });

  it('works each step from the Mæliblað’s own lines', () => {
    expect(roomKelvin()).toBe(READINGS.celsius + 273);
    expect(mostLitresRaw()).toBeCloseTo((0.05 * R * 294) / 0.99, 10);
    expect(mostLitres()).toBe(1.22);
    expect(radiusCmRaw()).toBeCloseTo(39 / (2 * Math.PI), 10);
    expect(radiusCm()).toBe(6.21);
    expect(balloonLitresRaw()).toBeCloseTo((4 * Math.PI * 6.21 ** 3) / 3 / 1000, 10);
    expect(balloonLitres()).toBe(1);
    expect(co2MolesRaw()).toBeCloseTo((0.99 * 1) / (R * 294), 10);
    expect(co2Moles()).toBe(0.041);
    expect(yieldPercentRaw()).toBeCloseTo(82, 6);
    expect(yieldPercent()).toBe(82);
  });

  it('counts only the balloon as CO₂: the bottle’s air is in neither number', () => {
    const litresOfAir = WORKSHEET.airMl / 1000;
    // With the air added the balloon alone would have to hold more than can form.
    expect(withAirLitres).toBeCloseTo(mostLitres() + litresOfAir, 10);
    const withAir = ((pressureAtm() * (balloonLitres() + litresOfAir)) / (R * roomKelvin())) * 1;
    expect(withAir / mostMoles()).toBeGreaterThan(1);
    expect(co2Moles()).toBeLessThan(mostMoles());
    expect(balloonLitres()).toBeLessThan(mostLitres());
  });

  it('prints every value it records with the decimals of its line', () => {
    expect(SHOWN.grams.text).toBe(formatDecimal(sodaGrams(), DECIMALS.grams));
    expect(SHOWN.atm.text).toBe('0,990');
    expect(SHOWN.mostLitres.text).toBe('1,22');
    expect(SHOWN.radius.text).toBe('6,21');
    expect(SHOWN.litres.text).toBe('1,00');
    expect(SHOWN.co2.text).toBe('0,0410');
    expect(SHOWN.percent.text).toBe('82,0');
    for (const shown of Object.values(SHOWN)) expect(shown.text).not.toContain('.');
  });

  it('finds the tape the least exact tool, three times over in the volume', () => {
    expect(relativeStep.tape()).toBeGreaterThan(relativeStep.balance());
    expect(relativeStep.tape()).toBeGreaterThan(relativeStep.pressure());
    expect(volumeStep()).toBeCloseTo(3 * relativeStep.tape(), 10);
    const right = items[AT.ovissa].options!.filter((option) => option.correct);
    expect(right.map((option) => option.id)).toEqual(['ummal']);
  });

  it('draws the sphere of all the gas wider than the balloon', () => {
    expect(predictedRadiusRatio()).toBeCloseTo(Math.cbrt(1.22 / 1), 10);
    expect(predictedRadiusRatio()).toBeGreaterThan(1);
  });
});

describe('the run', () => {
  it('is eight items and one prediction', () => {
    expect(items).toHaveLength(8);
    expect(STEPS).toBe(9);
    expect(new Set(items.map((item) => item.id)).size).toBe(8);
  });

  it('writes each item on a line of the Mæliblað', () => {
    const lines = RECORD.map((line) => line.key);
    expect(new Set(lines).size).toBe(lines.length);
    for (const item of items) {
      // What is asked about the readings' least certain step is not written down: marking the
      // line it is about would give the answer away.
      if (item.id === 'ovissa') expect(item.line).toBeUndefined();
      else expect(lines).toContain(item.line);
    }
  });

  it('has one right option in each choice, and a typed field for every other item', () => {
    for (const item of items) {
      if (item.options) {
        expect(item.options.filter((option) => option.correct)).toHaveLength(1);
        expect(item.fields).toBeUndefined();
      } else {
        expect(item.fields!.length).toBeGreaterThan(0);
        for (const field of item.fields!) expect(KEYS).toContain(field.key);
      }
    }
  });

  it('predicts before the balloon is measured, and the balloon comes out smaller', () => {
    expect(PREDICTION.before).toBe(AT.blodran);
    expect(PREDICTION.options.map((option) => option.id)).toContain(PREDICTION.outcome);
    expect(PREDICTION.outcome).toBe('minna');
  });

  it('names each worksheet word once beside the governed one', () => {
    const prompts = items.map((item) => item.prompt).join(' ');
    expect(prompts.match(/gaslíkingin/g)).toHaveLength(1);
    expect(prompts.match(/nýtni/g)).toHaveLength(1);
    expect(prompts).toContain('kjörgaslögmálið');
    expect(prompts).toContain('prósentuheimturnar');
  });

  it('says that the air above the vinegar does not count', () => {
    expect(items[AT.mol].prompt).toContain('Loft var í flöskunni fyrir hvarfið');
  });
});

describe('judging a typed number', () => {
  /** Each field worked without rounding anything on the way, at 273 and at 273,15. */
  function unrounded(zero: number): Record<FieldKey, number> {
    const kelvin = READINGS.celsius + zero;
    const moles = WORKSHEET.sodaMol;
    const atm = READINGS.pressureHpa / 1013.25;
    const radius = READINGS.circumferenceCm / (2 * Math.PI);
    const litres = (4 * Math.PI * radius ** 3) / 3000;
    const co2 = (atm * litres) / (R * kelvin);
    return {
      m: moles * molarMassOf(SODA),
      P: atm,
      V: (moles * R * kelvin) / atm,
      r: radius,
      Vb: litres,
      n: co2,
      pct: (100 * co2) / moles,
    };
  }

  it.each([273, 273.15])('takes the value worked without rounding on the way (%s)', (zero) => {
    const values = unrounded(zero);
    for (const key of KEYS) {
      expect(judgeField(key, typed(values[key])), key).toEqual({ right: true, hint: '' });
    }
  });

  it('takes the value as the Mæliblað prints it', () => {
    for (const key of KEYS) {
      expect(judgeField(key, TARGETS[key].printed.text).right, key).toBe(true);
    }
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

  it('marks prósentuheimtur to the percentage point', () => {
    expect(PERCENT_POINTS).toBe(1);
    expect(judgeField('pct', '82').right).toBe(true);
    expect(judgeField('pct', '83').right).toBe(true);
    expect(judgeField('pct', '84').right).toBe(false);
    expect(judgeField('pct', '80').right).toBe(false);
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
    expect(slips).toBeGreaterThanOrEqual(25);
  });

  it('sees the bottle’s air added to the balloon, and says why it does not count', () => {
    const withAir = (pressureAtm() * (balloonLitres() + 0.45)) / (R * roomKelvin());
    const verdict = judgeField('n', typed(rounded(withAir, 4)));
    expect(verdict.right).toBe(false);
    expect(verdict.hint).toContain('Það loft var þar fyrir hvarfið');
  });

  it('sees a comma in the wrong place', () => {
    expect(judgeField('m', '42,0')).toEqual({ right: false, hint: COMMA });
    expect(judgeField('n', '0,410')).toEqual({ right: false, hint: COMMA });
    expect(judgeField('Vb', '10,0')).toEqual({ right: false, hint: COMMA });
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
    // A whole number of atm, grams or mól says too little to mark.
    expect(asked).toBeGreaterThanOrEqual(3);
    expect(judgeField('P', '1').ask).toBe(true);
    expect(judgeField('m', '4').ask).toBe(true);
    expect(judgeField('n', '0,04').ask).toBe(true);
  });

  it('judges two fields together: asked again first, else the first that is wrong', () => {
    const item = items[AT.blodran];
    const r = SHOWN.radius.text;
    const litres = SHOWN.litres.text;
    expect(judge(item, { r, Vb: litres })).toEqual({ right: true, hint: '' });
    expect(judge(item, { r: 'x', Vb: '5' }).ask).toBe(true);
    expect(judge(item, { r: '5', Vb: 'x' }).ask).toBe(true);
    const diameter = judge(item, { r: typed(rounded(2 * radiusCmRaw(), 2)), Vb: litres });
    expect(diameter.right).toBe(false);
    expect(diameter.hint).toContain('þvermálið');
    const volume = judge(item, { r, Vb: typed(rounded(1000 * balloonLitresRaw(), 0)) });
    expect(volume.right).toBe(false);
    expect(volume.hint).toContain('cm³');
  });

  it('refuses to judge a choice as a typed item', () => {
    expect(() => judge(items[AT.ovissa], {})).toThrow();
  });
});

describe('what a first verdict and the screen may show', () => {
  /** Everything a student can read on an item's screen before its answer is in. */
  function onScreen(item: BenchItem): string {
    const facts = FACTS[item.id];
    const lab = item.lab ? LABS[item.lab] : null;
    return [
      item.prompt,
      facts?.caption ?? '',
      ...(facts?.rows ?? []).flat(),
      facts?.note ?? '',
      lab?.task ?? '',
      ...(lab?.status ?? []),
      ...(lab?.actions ?? []),
      ...(item.fields ?? []).flatMap((field) => [field.label, field.unit]),
    ].join(' | ');
  }

  it('prints no hint that holds the answer', () => {
    for (const key of KEYS) {
      const { printed, slips, general, coarse } = TARGETS[key];
      for (const hint of [...slips.map((slip) => slip.text), general, coarse, UNREADABLE, COMMA]) {
        expect(hint, `${key}: ${hint}`).not.toContain(printed.text);
      }
    }
  });

  it('prints no typed answer on the screen that asks for it', () => {
    for (const item of items) {
      for (const field of item.fields ?? []) {
        const answer = TARGETS[field.key as FieldKey].printed.text;
        expect(onScreen(item), `${item.id} ${field.key}`).not.toContain(answer);
      }
    }
  });

  it('points a wrong choice at what to look at, without naming the right one', () => {
    for (const item of items.filter((entry) => entry.options)) {
      const right = item.options!.find((option) => option.correct)!;
      for (const option of item.options!.filter((entry) => !entry.correct)) {
        const look = option.look ?? item.look;
        expect(look, `${item.id} ${option.id}`).toBeTruthy();
        expect(look).not.toContain(right.text);
      }
    }
  });

  it('writes every explanation with a comma for the decimals', () => {
    for (const item of items) expect(item.answer, item.id).not.toMatch(/\d\.\d/);
  });
});
