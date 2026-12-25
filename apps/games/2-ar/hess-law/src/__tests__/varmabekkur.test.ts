import { describe, expect, it } from 'vitest';

import { parseStudentNumber, printDecimal } from '@shared/utils';

import {
  BENCH_ITEMS,
  C_GLASS,
  C_WATER,
  DIFFERENCE_POINTS,
  PREDICTIONS,
  SALTS,
  TOLERANCE,
  answerText,
  deltaH,
  deltaHShown,
  deltaT,
  difference,
  differenceText,
  endTemp,
  judgeDifference,
  judgeEnthalpy,
  judgeHeat,
  judgeMasses,
  judgeTemperature,
  molarMass,
  moles,
  molesShown,
  qGlass,
  qSolution,
  qTotal,
  saltById,
  solutionMass,
  temperatureSeries,
  warms,
  waterMass,
  type Salt,
  type Verdict,
} from '../data/varmabekkur';

/**
 * Varmatilraunin's readings and its grading. The readings are written once and
 * everything else is worked out from them, so what is checked here is that the
 * bench is a lab a student can do: one extreme to find, arithmetic that can be
 * redone from the numbers on screen, and a grader that takes a sensibly rounded
 * answer and refuses every wrong method it knows of.
 */

const num = parseStudentNumber;
const d = printDecimal;
const fig = (value: number, figures: number) => Number(value.toPrecision(figures));
const text = (value: number) => d(value);

const naoh = saltById('naoh');
const nh4no3 = saltById('nh4no3');

describe('the two salts and what the worksheet gives', () => {
  it('are the worksheet two, with its accepted values and specific heats', () => {
    expect(SALTS.map((salt) => salt.formula)).toEqual(['NaOH', 'NH₄NO₃']);
    expect(naoh.accepted).toBe(-44.27);
    expect(nh4no3.accepted).toBe(25.69);
    expect(C_WATER).toBe(4.18);
    expect(C_GLASS).toBe(0.84);
  });

  it('weighs out about 4 g of NaOH and about 10,0 g of NH₄NO₃, neither a round number', () => {
    expect(num(naoh.saltMass)).toBeGreaterThan(3.9);
    expect(num(naoh.saltMass)).toBeLessThan(4.15);
    expect(naoh.saltMass).not.toBe('4,00');
    expect(num(nh4no3.saltMass)).toBeGreaterThan(9.9);
    expect(num(nh4no3.saltMass)).toBeLessThan(10.1);
    expect(nh4no3.saltMass).not.toBe('10,00');
  });

  it('puts about 100 mL of water in the beaker', () => {
    for (const salt of SALTS) {
      expect(waterMass(salt)).toBeGreaterThan(99);
      expect(waterMass(salt)).toBeLessThan(101);
    }
  });

  it('prints the molar masses the class would work out', () => {
    expect(molarMass(naoh)).toBe(40);
    expect(molarMass(nh4no3)).toBe(80.04);
  });
});

describe.each(SALTS)('$formula: the readings', (salt) => {
  const series = temperatureSeries(salt);

  it('start at the starting temperature, before the salt goes in', () => {
    expect(series[0]).toEqual({ time: 0, temp: num(salt.startTemp) });
  });

  it('have one extreme, and it is not the last reading', () => {
    const extreme = endTemp(salt);
    const at = series.filter((reading) => reading.temp === extreme);
    expect(at).toHaveLength(1);
    expect(at[0].time).toBeGreaterThan(0);
    expect(at[0].time).toBeLessThan(series[series.length - 1].time);
  });

  it('move the way the accepted value says: warmer for an exothermic dissolving', () => {
    expect(warms(salt)).toBe(salt.accepted < 0);
    expect(deltaT(salt) > 0).toBe(warms(salt));
  });

  it('are thermometer readings, to 0,1 °C', () => {
    for (const reading of series) expect(reading.temp).toBe(Number(reading.temp.toFixed(1)));
  });

  it('give a measured value smaller in size than the accepted one, by a few percent', () => {
    expect(Math.abs(deltaH(salt))).toBeLessThan(Math.abs(salt.accepted));
    expect(Math.sign(deltaH(salt))).toBe(Math.sign(salt.accepted));
    expect(Math.abs(difference(salt))).toBeGreaterThan(4);
    expect(Math.abs(difference(salt))).toBeLessThan(12);
  });
});

describe.each(SALTS)('$formula: the arithmetic on screen can be redone by hand', (salt) => {
  it('masses', () => {
    expect(waterMass(salt)).toBeCloseTo(num(salt.withWater) - num(salt.beaker), 9);
    expect(solutionMass(salt)).toBeCloseTo(waterMass(salt) + num(salt.saltMass), 9);
  });

  it('the three heats, from the printed masses and ΔT', () => {
    expect(qSolution(salt)).toBe(Math.round(C_WATER * solutionMass(salt) * deltaT(salt)));
    expect(qGlass(salt)).toBe(Math.round(C_GLASS * num(salt.beaker) * deltaT(salt)));
    expect(qTotal(salt)).toBe(qSolution(salt) + qGlass(salt));
  });

  it('ΔH, from the printed q(heild) and the printed number of moles', () => {
    const fromPrinted = -(qTotal(salt) / 1000) / num(molesShown(salt));
    expect(fig(fromPrinted, 3)).toBe(deltaHShown(salt));
  });

  it('the difference, from the printed ΔH and the accepted value', () => {
    const fromPrinted = ((deltaHShown(salt) - salt.accepted) / salt.accepted) * 100;
    expect(d(fromPrinted, 1)).toBe(differenceText(salt));
  });

  it('prints a decimal comma and no full stop between digits', () => {
    for (const item of BENCH_ITEMS.filter((entry) => entry.salt === salt)) {
      expect(answerText(item)).not.toMatch(/\d\.\d/);
    }
  });
});

// ---------------------------------------------------------------- grading

interface Field {
  name: string;
  /** The bench's own value. */
  value: (salt: Salt) => number;
  /** Judge the item with this field typed as given and the others right. */
  judge: (salt: Salt, typed: string) => Verdict;
}

const masses = (salt: Salt, over: Partial<Record<'water' | 'solution', string>>) =>
  judgeMasses(salt, {
    water: text(waterMass(salt)),
    solution: text(solutionMass(salt)),
    ...over,
  });
const temperature = (salt: Salt, over: Partial<Record<'end' | 'deltaT', string>>) =>
  judgeTemperature(salt, { end: text(endTemp(salt)), deltaT: text(deltaT(salt)), ...over });
const heat = (salt: Salt, over: Partial<Record<'solution' | 'glass' | 'total', string>>) =>
  judgeHeat(salt, {
    solution: text(qSolution(salt)),
    glass: text(qGlass(salt)),
    total: text(qTotal(salt)),
    ...over,
  });
const enthalpy = (salt: Salt, over: Partial<Record<'moles' | 'deltaH', string>>) =>
  judgeEnthalpy(salt, { moles: molesShown(salt), deltaH: text(deltaHShown(salt)), ...over });

const FIELDS: Field[] = [
  { name: 'Massi vatns', value: waterMass, judge: (s, t) => masses(s, { water: t }) },
  { name: 'Massi lausnar', value: solutionMass, judge: (s, t) => masses(s, { solution: t }) },
  { name: 'Lokahiti', value: endTemp, judge: (s, t) => temperature(s, { end: t }) },
  { name: 'ΔT', value: deltaT, judge: (s, t) => temperature(s, { deltaT: t }) },
  { name: 'q(lausn)', value: qSolution, judge: (s, t) => heat(s, { solution: t }) },
  { name: 'q(gler)', value: qGlass, judge: (s, t) => heat(s, { glass: t }) },
  { name: 'q(heild)', value: qTotal, judge: (s, t) => heat(s, { total: t }) },
  { name: 'Mólfjöldi', value: moles, judge: (s, t) => enthalpy(s, { moles: t }) },
  { name: 'ΔH', value: deltaHShown, judge: (s, t) => enthalpy(s, { deltaH: t }) },
  { name: 'Munur', value: difference, judge: (s, t) => judgeDifference(s, t) },
];

describe.each(SALTS)('$formula: every graded field', (salt) => {
  it.each(FIELDS)('$name takes the bench’s own answer', ({ value, judge }) => {
    expect(judge(salt, text(fig(value(salt), 5)))).toEqual({ right: true, hint: '' });
  });

  it.each(FIELDS)('$name refuses 0, double, half and a non-number, with a hint', (field) => {
    const answer = field.value(salt);
    for (const typed of ['0', text(answer * 2), text(answer / 2), 'abc', '']) {
      const verdict = field.judge(salt, typed);
      expect(verdict.right, `${field.name} = "${typed}"`).toBe(false);
      expect(verdict.hint, `${field.name} = "${typed}"`).not.toBe('');
    }
  });

  // Siggi, 2026-12-23: every bench asks again for an entry it cannot read.
  it.each(FIELDS)('$name asks again for an entry that is not a number', (field) => {
    for (const typed of ['abc', '']) {
      expect(field.judge(salt, typed).ask, `${field.name} = "${typed}"`).toBe(true);
    }
    // A number, however wrong, is marked: it uses a try.
    for (const typed of ['0', text(field.value(salt) * 2)]) {
      expect(field.judge(salt, typed).ask ?? false, `${field.name} = "${typed}"`).toBe(false);
    }
  });

  it('a first-try hint never prints the answer', () => {
    for (const field of FIELDS) {
      const answer = field.value(salt);
      for (const typed of ['0', text(answer * 2), text(-answer)]) {
        const { hint } = field.judge(salt, typed);
        for (const shown of [text(fig(answer, 3)), text(fig(answer, 4))]) {
          // A short number can sit inside another by chance (0,84 is the glass's c).
          if (shown.replace(/\D/g, '').length < 3) continue;
          expect(hint, `${field.name} = "${typed}"`).not.toContain(shown);
        }
      }
    }
  });
});

describe.each(SALTS)('$formula: an answer rounded at every step is still right', (salt) => {
  // ΔT has two figures, so two is what the measurements carry; three is what
  // most students write. The number of moles needs three (a hint says so).
  it.each([2, 3])('to %i significant figures', (figures) => {
    const qs = fig(qSolution(salt), figures);
    const qg = fig(qGlass(salt), figures);
    const qt = fig(qs + qg, figures);
    expect(
      judgeHeat(salt, { solution: text(qs), glass: text(qg), total: text(qt) }).right,
      'heat'
    ).toBe(true);

    const n = fig(moles(salt), 3);
    const dH = fig(-qt / 1000 / n, figures);
    expect(judgeEnthalpy(salt, { moles: text(n), deltaH: text(dH) }).right, 'enthalpy').toBe(true);

    const munur = ((dH - salt.accepted) / salt.accepted) * 100;
    expect(judgeDifference(salt, text(fig(munur, 2))).right, 'difference').toBe(true);
    // Either sign: the worksheet asks how large the difference is.
    expect(judgeDifference(salt, text(fig(-munur, 2))).right, 'difference, unsigned').toBe(true);
  });

  it('the tolerance sits between honest rounding and the nearest wrong method', () => {
    const withWaterMass = C_WATER * waterMass(salt) * deltaT(salt);
    const off = Math.abs(withWaterMass - qSolution(salt)) / Math.abs(qSolution(salt));
    expect(off).toBeGreaterThan(TOLERANCE);
    expect(DIFFERENCE_POINTS).toBeLessThan(Math.abs(difference(salt)) / 2);
  });
});

describe('a wrong method is named, so the second try has something to go on', () => {
  it('the beaker’s mass left in the water', () => {
    expect(masses(naoh, { water: naoh.withWater }).hint).toMatch(/Dragðu massa tóma bikarglassins/);
  });

  it('the salt left out of the solution', () => {
    expect(masses(naoh, { solution: text(waterMass(naoh)) }).hint).toMatch(
      /vatnið og saltið saman/
    );
  });

  it('the last reading taken for the extreme', () => {
    const last = temperatureSeries(naoh).at(-1)!.temp;
    expect(temperature(naoh, { end: text(last) }).hint).toMatch(/hæsta hitastigið/);
    const lastCold = temperatureSeries(nh4no3).at(-1)!.temp;
    expect(temperature(nh4no3, { end: text(lastCold) }).hint).toMatch(/lægsta hitastigið/);
  });

  it('ΔT without its sign where the solution cools', () => {
    expect(temperature(nh4no3, { deltaT: text(-deltaT(nh4no3)) }).hint).toMatch(/ΔT er neikvætt/);
    expect(temperature(naoh, { deltaT: text(-deltaT(naoh)) }).hint).toMatch(/ΔT er jákvætt/);
  });

  it('q with the wrong sign', () => {
    expect(heat(nh4no3, { solution: text(-qSolution(nh4no3)) }).hint).toMatch(/q eru neikvæð/);
    expect(heat(naoh, { glass: text(-qGlass(naoh)) }).hint).toMatch(/q eru jákvæð/);
  });

  it('q in kJ', () => {
    expect(heat(naoh, { solution: text(qSolution(naoh) / 1000) }).hint).toMatch(/Skráðu það í J/);
    expect(heat(naoh, { glass: text(qGlass(naoh) / 1000) }).hint).toMatch(/Skráðu það í J/);
  });

  it.each(SALTS)('$formula: the water’s mass used for the solution’s', (salt) => {
    const slip = C_WATER * waterMass(salt) * deltaT(salt);
    expect(heat(salt, { solution: text(Math.round(slip)) }).hint).toMatch(/massa lausnar/);
  });

  it('the glass worked with the wrong mass or the water’s specific heat', () => {
    const wrongMass = C_GLASS * solutionMass(naoh) * deltaT(naoh);
    expect(heat(naoh, { glass: text(Math.round(wrongMass)) }).hint).toMatch(
      /massi tóma bikarglassins/
    );
    const wrongHeat = C_WATER * num(naoh.beaker) * deltaT(naoh);
    expect(heat(naoh, { glass: text(Math.round(wrongHeat)) }).hint).toMatch(/eðlisvarmi glers/);
  });

  it('a number of moles rounded too hard', () => {
    // 0,13 for 0,1252 moves ΔH by nearly 4 %.
    expect(enthalpy(nh4no3, { moles: '0,13' }).hint).toMatch(/of gróft námundaður/);
    expect(enthalpy(naoh, { moles: '0,1' }).hint).toMatch(/of gróft námundaður/);
  });

  it('mass times molar mass', () => {
    expect(enthalpy(naoh, { moles: text(num(naoh.saltMass) * molarMass(naoh)) }).hint).toMatch(
      /deilt með mólmassa/
    );
  });

  it.each(SALTS)('$formula: ΔH with the wrong sign says which way the heat went', (salt) => {
    const { right, hint } = enthalpy(salt, { deltaH: text(-deltaHShown(salt)) });
    expect(right).toBe(false);
    expect(hint).toMatch(warms(salt) ? /útvermin/ : /innvermin/);
  });

  it('ΔH in J/mól, from q(lausn) alone, or not per mole', () => {
    expect(enthalpy(naoh, { deltaH: text(Math.round(deltaH(naoh) * 1000)) }).hint).toMatch(
      /kJ\/mól/
    );
    const noGlass = -qSolution(naoh) / 1000 / moles(naoh);
    expect(enthalpy(naoh, { deltaH: text(fig(noGlass, 3)) }).hint).toMatch(/q\(heild\), ekki/);
    expect(enthalpy(naoh, { deltaH: text(-qTotal(naoh) / 1000) }).hint).toMatch(/á hvert mól/);
  });

  it('the difference left as a ratio or in kJ/mól', () => {
    expect(judgeDifference(naoh, text(fig(Math.abs(difference(naoh)) / 100, 2))).hint).toMatch(
      /Margfaldaðu með 100/
    );
    const inKj = Math.abs(deltaHShown(naoh) - naoh.accepted);
    expect(judgeDifference(naoh, text(fig(inKj, 3))).hint).toMatch(/í kJ\/mól/);
  });
});

describe('what a student types is read as written', () => {
  it('takes a decimal comma, a full stop, a typographic minus and a unit', () => {
    expect(temperature(nh4no3, { deltaT: '−5,4' }).right).toBe(true);
    expect(temperature(nh4no3, { deltaT: '-5.4' }).right).toBe(true);
    expect(heat(naoh, { solution: `${qSolution(naoh)} J` }).right).toBe(true);
    expect(judgeDifference(naoh, '8,1 %').right).toBe(true);
  });

  it('takes a mass written without its trailing zero', () => {
    expect(masses(naoh, { water: '99,6', solution: '103,7' }).right).toBe(true);
  });
});

describe.each(SALTS)('$formula: the worked answers', (salt) => {
  it('put a negative number after an operator in brackets', () => {
    for (const item of BENCH_ITEMS.filter((entry) => entry.salt === salt)) {
      expect(answerText(item), item.type).not.toMatch(/[×+/−] ?−\d/);
    }
  });
});

describe('the items and the predictions', () => {
  it('ask five things of each salt, in the worksheet’s order', () => {
    expect(BENCH_ITEMS.map((item) => `${item.salt.id}:${item.type}`)).toEqual([
      'naoh:masses',
      'naoh:temperature',
      'naoh:heat',
      'naoh:enthalpy',
      'naoh:difference',
      'nh4no3:masses',
      'nh4no3:temperature',
      'nh4no3:heat',
      'nh4no3:enthalpy',
      'nh4no3:difference',
    ]);
  });

  it('put each prediction before the item it bears on', () => {
    const at = (id: string) => {
      const prediction = PREDICTIONS.find((entry) => entry.id === id)!;
      const item = BENCH_ITEMS[prediction.before];
      return `${item.salt.id}:${item.type}`;
    };
    expect(at('naoh-stefna')).toBe('naoh:temperature');
    expect(at('opid-bikarglas')).toBe('naoh:difference');
    expect(at('nh4no3-stefna')).toBe('nh4no3:temperature');
  });

  it('predict what the readings then show', () => {
    for (const prediction of PREDICTIONS) {
      expect(prediction.options.map((option) => option.id)).toContain(prediction.outcome);
    }
    const outcome = (id: string) => PREDICTIONS.find((entry) => entry.id === id)!.outcome;
    expect(outcome('naoh-stefna')).toBe(warms(naoh) ? 'haekkar' : 'laekkar');
    expect(outcome('nh4no3-stefna')).toBe(warms(nh4no3) ? 'haekkar' : 'laekkar');
    // The open beaker: the measured value is the smaller in size for both salts.
    expect(outcome('opid-bikarglas')).toBe('minna');
    for (const salt of SALTS) {
      expect(Math.abs(deltaH(salt))).toBeLessThan(Math.abs(salt.accepted));
    }
  });

  it('a direction prediction does not print the sign of ΔH or the word asked for later', () => {
    for (const prediction of PREDICTIONS) {
      expect(prediction.explanation).not.toMatch(/útvermi|innvermi|ΔH/);
    }
  });
});
