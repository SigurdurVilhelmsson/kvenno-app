import { describe, expect, it } from 'vitest';

import { formatDecimal, parseStudentNumber } from '@shared/utils';

import {
  ACID,
  ACID_AMOUNT,
  ACID_MASS,
  BEAKER,
  BENCH_ITEMS,
  EQUATIONS,
  FIRST,
  MIX_EXCHANGED,
  MOLES_ACID,
  MOLES_NAOH,
  NEUTRALISATION,
  PREDICTIONS,
  RUNS,
  TABLE,
  TOLERANCE,
  addedWarmings,
  answerText,
  comparison,
  comparisonOnDirect,
  comparisonText,
  deltaH,
  deltaHShown,
  deltaHText,
  deltaT,
  endTemp,
  firstDeltaHText,
  hessSum,
  hessSumText,
  judgeCompare,
  judgeEnthalpy,
  judgeHess,
  judgeMasses,
  judgeTemperature,
  liquidMass,
  molesAcidShown,
  molesNaohShown,
  qGlass,
  qSolution,
  qTotal,
  runById,
  solutionMass,
  tableText,
  temperatureSeries,
  type Run,
} from '../data/tvaer-leidir';
import {
  C_GLASS,
  C_WATER,
  HEAT_EXCHANGED,
  deltaHShown as saltDeltaHShown,
  deltaT as saltDeltaT,
  qTotal as saltQTotal,
  saltById,
  solutionMass as saltSolutionMass,
  waterMass,
  type Verdict,
} from '../data/varmabekkur';

/**
 * Tvær leiðir: the two runs with acid and what is made of them. As on
 * Varmabekkurinn the readings are built from table values and everything else
 * is worked out, so what is held here is that the bench is a lab a student can
 * do and that it shows what it is there to show: the two routes end in the
 * same solution, their ΔH agree to a few percent and not to the digit, and the
 * grader takes an honestly rounded answer and names each wrong method it knows.
 */

const num = parseStudentNumber;
const d = formatDecimal;
const fig = (value: number, figures: number) => Number(value.toPrecision(figures));
const text = (value: number) => d(value);

const naoh = saltById('naoh');
const run2 = runById('hvarf2');
const run3 = runById('hvarf3');

describe('what the bench starts from', () => {
  it('is the NaOH run of Varmabekkurinn, in the same beaker', () => {
    expect(BEAKER).toBe(naoh.beaker);
    expect(FIRST.solutionMass).toBe(saltSolutionMass(naoh));
    expect(FIRST.deltaT).toBe(saltDeltaT(naoh));
    expect(FIRST.qTotal).toBe(saltQTotal(naoh));
    expect(FIRST.deltaHShown).toBe(saltDeltaHShown(naoh));
    expect(firstDeltaHText()).toBe('-40,7');
  });

  it('neutralises the solution hvarf 1 left: the beaker, its water and the NaOH', () => {
    expect(num(run2.liquid)).toBeCloseTo(num(naoh.withWater) + num(naoh.saltMass), 9);
    expect(liquidMass(run2)).toBe(FIRST.solutionMass);
  });

  it('gives hvarf 3 the same water and the same acid, and the same NaOH', () => {
    expect(liquidMass(run3)).toBeCloseTo(waterMass(naoh) + num(ACID_MASS), 9);
    expect(run3.added).toBe(naoh.saltMass);
    expect(run2.added).toBe(ACID_MASS);
  });

  it('so both routes end in the same mass of solution', () => {
    expect(solutionMass(run2)).toBe(solutionMass(run3));
    expect(d(solutionMass(run2), 2)).toBe('165,60');
  });

  it('weighs 60 mL of 2,0 M saltsýra at a little over a gram per millilitre', () => {
    expect(ACID).toEqual({ millilitres: 60, molarity: 2.0 });
    const density = num(ACID_MASS) / ACID.millilitres;
    expect(density).toBeGreaterThan(1.02);
    expect(density).toBeLessThan(1.04);
  });

  it('has the acid in excess, so the NaOH is what runs out', () => {
    expect(MOLES_ACID).toBeCloseTo(0.12, 12);
    expect(MOLES_ACID).toBeGreaterThan(MOLES_NAOH * 1.1);
    expect(molesNaohShown()).toBe('0,1025');
    expect(molesAcidShown()).toBe('0,12');
    expect(ACID_AMOUNT).toBe('0,060 L × 2,0 mól/L = 0,12 mól');
  });

  it('starts every run at room temperature', () => {
    const starts = [num(naoh.startTemp), num(run2.startTemp), num(run3.startTemp)];
    expect(Math.max(...starts) - Math.min(...starts)).toBeLessThanOrEqual(0.5);
  });
});

describe('the three reactions', () => {
  const sides = (equation: string) => equation.split(' → ').map((side) => side.split(' + '));

  it('are the worksheet’s dissolving, the neutralisation and the two in one', () => {
    expect(EQUATIONS[1]).toBe(naoh.equation);
    expect(EQUATIONS[2]).toBe('H⁺(aq) + OH⁻(aq) → H₂O(l)');
    expect(EQUATIONS[3]).toBe('NaOH(s) + H⁺(aq) → Na⁺(aq) + H₂O(l)');
    expect(RUNS.map((run) => run.equation)).toEqual([EQUATIONS[2], EQUATIONS[3]]);
  });

  it('hvarf 1 and hvarf 2 add up to hvarf 3 once what stands on both sides is struck', () => {
    const [left1, right1] = sides(EQUATIONS[1]);
    const [left2, right2] = sides(EQUATIONS[2]);
    const left = [...left1, ...left2];
    const right = [...right1, ...right2];
    const onBoth = left.filter((species) => right.includes(species));
    expect(onBoth).toEqual(['OH⁻(aq)']);
    const [left3, right3] = sides(EQUATIONS[3]);
    expect(left.filter((species) => !onBoth.includes(species)).sort()).toEqual([...left3].sort());
    expect(right.filter((species) => !onBoth.includes(species)).sort()).toEqual([...right3].sort());
  });

  it('take their table values from the worksheet and the book, and those add up too', () => {
    expect(TABLE[1]).toBe(-44.27);
    expect(NEUTRALISATION).toBeCloseTo(-55.83, 9);
    expect(TABLE[3]).toBeCloseTo(TABLE[1] + TABLE[2], 12);
    expect([1, 2, 3].map((n) => tableText(n as 1 | 2 | 3))).toEqual([
      '-44,27',
      '-55,83',
      '-100,10',
    ]);
    expect(run2.accepted).toBe(TABLE[2]);
    expect(run3.accepted).toBe(TABLE[3]);
  });
});

describe('the readings', () => {
  const temps = (run: Run) => temperatureSeries(run).map((reading) => d(reading.temp, 1));

  it('hvarf 2 is at its warmest at the first reading and then drifts back', () => {
    expect(temps(run2)).toEqual(['21,4', '28,4', '28,3', '28,2', '28,1', '28,0', '27,9']);
  });

  it('hvarf 3 takes a minute and a half to dissolve, as hvarf 1 did', () => {
    expect(temps(run3)).toEqual(['21,6', '27,8', '31,9', '33,6', '33,5', '33,1', '32,8']);
  });

  it.each(RUNS)('$id: one highest reading, after the start and before the end', (run) => {
    const series = temperatureSeries(run);
    expect(series[0]).toEqual({ time: 0, temp: num(run.startTemp) });
    const at = series.filter((reading) => reading.temp === endTemp(run));
    expect(at).toHaveLength(1);
    expect(at[0].time).toBeGreaterThan(0);
    expect(at[0].time).toBeLessThan(series[series.length - 1].time);
    for (const reading of series) expect(reading.temp).toBe(Number(reading.temp.toFixed(1)));
  });

  it('lets less heat away where two solutions are mixed than where a solid dissolves', () => {
    expect(MIX_EXCHANGED).toBeGreaterThan(0);
    expect(MIX_EXCHANGED).toBeLessThan(HEAT_EXCHANGED);
    expect(run2.exchanged).toBe(MIX_EXCHANGED);
    expect(run3.exchanged).toBe(HEAT_EXCHANGED);
  });
});

describe('what the readings give', () => {
  it('hvarf 2', () => {
    expect(deltaT(run2)).toBe(7);
    expect([qSolution(run2), qGlass(run2), qTotal(run2)]).toEqual([4845, 661, 5506]);
    expect(deltaHText(run2)).toBe('-53,7');
  });

  it('hvarf 3', () => {
    expect(deltaT(run3)).toBe(12);
    expect([qSolution(run3), qGlass(run3), qTotal(run3)]).toEqual([8306, 1133, 9439]);
    expect(deltaHText(run3)).toBe('-92,1');
  });

  it('the two steps added, and how far the direct route is from that', () => {
    expect(hessSumText()).toBe('-94,4');
    expect(comparisonText()).toBe('-2,4');
    expect(d(comparisonOnDirect(), 1)).toBe('-2,5');
  });

  it.each(RUNS)('$id is smaller in size than its table value, by a few percent', (run) => {
    expect(Math.sign(deltaH(run))).toBe(-1);
    const short = (deltaH(run) - run.accepted) / run.accepted;
    expect(short).toBeLessThan(-0.02);
    expect(short).toBeGreaterThan(-0.1);
  });

  it('the two routes agree to a few percent and not to the digit', () => {
    // To the digit would make the last item a 0 and the bench look rigged.
    expect(Math.abs(comparison())).toBeGreaterThan(1);
    expect(Math.abs(comparison())).toBeLessThan(5);
    // The direct route lost the more heat: its solid took longer to dissolve.
    expect(Math.abs(deltaHShown(run3))).toBeLessThan(Math.abs(hessSum()));
  });

  it('the heats add up over the two steps, and the temperature changes do not', () => {
    const heats = FIRST.qTotal + qTotal(run2);
    expect(Math.abs(qTotal(run3) - heats) / heats).toBeLessThan(0.05);
    expect(d(addedWarmings(), 1)).toBe('14,9');
    expect(deltaT(run3)).toBeLessThan(addedWarmings() - 2);
  });
});

describe.each(RUNS)('$id: the arithmetic on screen can be redone by hand', (run) => {
  it('the mass of the solution, from the three weighings', () => {
    expect(solutionMass(run)).toBeCloseTo(num(run.liquid) - num(BEAKER) + num(run.added), 9);
  });

  it('the heats, from the printed masses and ΔT', () => {
    expect(qSolution(run)).toBe(Math.round(C_WATER * solutionMass(run) * deltaT(run)));
    expect(qGlass(run)).toBe(Math.round(C_GLASS * num(BEAKER) * deltaT(run)));
    expect(qTotal(run)).toBe(qSolution(run) + qGlass(run));
  });

  it('ΔH, from the printed q(heild) and the printed number of moles', () => {
    const fromPrinted = -(qTotal(run) / 1000) / num(molesNaohShown());
    expect(fig(fromPrinted, 3)).toBe(deltaHShown(run));
    expect(d(fromPrinted, 1)).toBe(deltaHText(run));
  });
});

describe('the last two lines can be redone from the printed values', () => {
  it('the sum', () => {
    expect(d(num(firstDeltaHText()) + num(deltaHText(run2)), 1)).toBe(hessSumText());
  });

  it('the difference', () => {
    const sum = num(hessSumText());
    expect(d(((num(deltaHText(run3)) - sum) / sum) * 100, 1)).toBe(comparisonText());
  });
});

// ---------------------------------------------------------------- grading

const temperature = (run: Run, over: Partial<Record<'end' | 'deltaT', string>>) =>
  judgeTemperature(run, { end: text(endTemp(run)), deltaT: text(deltaT(run)), ...over });
const enthalpy = (run: Run, over: Partial<Record<'q' | 'deltaH', string>>) =>
  judgeEnthalpy(run, { q: text(qTotal(run)), deltaH: text(deltaHShown(run)), ...over });

interface Field {
  name: string;
  /** The bench's own value. */
  value: number;
  /** Judge the item with this field typed as given and any other field right. */
  judge: (typed: string) => Verdict;
}

const runFields = (run: Run): Field[] => [
  { name: 'Massi lausnar', value: solutionMass(run), judge: (t) => judgeMasses(run, t) },
  { name: 'Lokahiti', value: endTemp(run), judge: (t) => temperature(run, { end: t }) },
  { name: 'ΔT', value: deltaT(run), judge: (t) => temperature(run, { deltaT: t }) },
  { name: 'q(heild)', value: qTotal(run), judge: (t) => enthalpy(run, { q: t }) },
  { name: 'ΔH', value: deltaHShown(run), judge: (t) => enthalpy(run, { deltaH: t }) },
];

const FIELDS: Field[] = [
  ...runFields(run2).map((field) => ({ ...field, name: `hvarf 2, ${field.name}` })),
  ...runFields(run3).map((field) => ({ ...field, name: `hvarf 3, ${field.name}` })),
  { name: 'ΔH₁ + ΔH₂', value: hessSum(), judge: judgeHess },
  { name: 'Munur', value: comparison(), judge: judgeCompare },
];

describe('every graded field', () => {
  it('covers every item on the bench', () => {
    expect(BENCH_ITEMS.map((item) => `${item.run.id}:${item.type}`)).toEqual([
      'hvarf2:masses',
      'hvarf2:temperature',
      'hvarf2:enthalpy',
      'hvarf3:hess',
      'hvarf3:masses',
      'hvarf3:temperature',
      'hvarf3:enthalpy',
      'hvarf3:compare',
    ]);
  });

  it.each(FIELDS)('$name takes the bench’s own answer', ({ value, judge }) => {
    expect(judge(text(fig(value, 5)))).toEqual({ right: true, hint: '' });
  });

  it.each(FIELDS)('$name refuses 0, double, half and a non-number, with a hint', (field) => {
    for (const typed of ['0', text(field.value * 2), text(field.value / 2), 'abc', '']) {
      const verdict = field.judge(typed);
      expect(verdict.right, `${field.name} = "${typed}"`).toBe(false);
      expect(verdict.hint, `${field.name} = "${typed}"`).not.toBe('');
    }
  });

  // Siggi, 2026-12-23: every bench asks again for an entry it cannot read.
  it.each(FIELDS)('$name asks again for an entry that is not a number', (field) => {
    for (const typed of ['abc', '']) {
      expect(field.judge(typed).ask, `${field.name} = "${typed}"`).toBe(true);
    }
    // A number, however wrong, is marked: it uses a try.
    for (const typed of ['0', text(field.value * 2)]) {
      expect(field.judge(typed).ask ?? false, `${field.name} = "${typed}"`).toBe(false);
    }
  });

  it.each(FIELDS)('$name: a first-try hint never prints the answer', (field) => {
    for (const typed of ['0', text(field.value * 2), text(-field.value)]) {
      const { hint } = field.judge(typed);
      for (const shown of [text(fig(field.value, 3)), text(fig(field.value, 4))]) {
        // A short number can sit inside another by chance.
        if (shown.replace(/\D/g, '').length < 3) continue;
        expect(hint, `${field.name} = "${typed}"`).not.toContain(shown);
      }
    }
  });
});

describe.each(RUNS)('$id: an answer rounded at every step is still right', (run) => {
  it.each([2, 3])('to %i significant figures', (figures) => {
    const qs = fig(qSolution(run), figures);
    const qg = fig(qGlass(run), figures);
    const qt = fig(qs + qg, figures);
    for (const n of [0.102, 0.103, 0.1025]) {
      const dH = fig(-qt / 1000 / n, figures);
      expect(judgeEnthalpy(run, { q: text(qt), deltaH: text(dH) }).right, `n = ${n}`).toBe(true);
    }
  });

  it('the tolerance sits between honest rounding and the nearest wrong method', () => {
    const noGlass = (qTotal(run) - qSolution(run)) / qTotal(run);
    expect(noGlass).toBeGreaterThan(TOLERANCE * 3);
    const acidMoles = 1 - MOLES_NAOH / MOLES_ACID;
    expect(acidMoles).toBeGreaterThan(TOLERANCE * 3);
  });
});

describe('the sum and the comparison', () => {
  it('take a sum of values rounded to two figures', () => {
    for (const second of [-54, -53]) expect(judgeHess(text(-41 + second)).right).toBe(true);
  });

  it('do not take the direct value or the table value for the sum', () => {
    expect(judgeHess(deltaHText(run3)).right).toBe(false);
    expect(judgeHess(tableText(3)).right).toBe(false);
  });

  it('take the difference with either sign, on either value, to one decimal', () => {
    for (const typed of ['-2,4', '2,4', '2,44', '2,5', '−2,5', '2,4 %']) {
      expect(judgeCompare(typed).right, typed).toBe(true);
    }
  });

  it('do not take the difference in kJ/mól, which is nearly the same number', () => {
    const inKj = Math.abs(deltaHShown(run3) - hessSum());
    expect(d(inKj, 1)).toBe('2,3');
    expect(judgeCompare('2,3')).toEqual({
      right: false,
      hint: expect.stringMatching(/í kJ\/mól/),
    });
  });
});

describe('a wrong method is named, so the second try has something to go on', () => {
  it.each(RUNS)('$id: what was added left out of the solution', (run) => {
    expect(judgeMasses(run, text(liquidMass(run))).hint).toMatch(/bættu massa/);
  });

  it.each(RUNS)('$id: the beaker left in', (run) => {
    const withBeaker = num(run.liquid) + num(run.added);
    expect(judgeMasses(run, text(withBeaker)).hint).toMatch(/Dragðu massa tóma bikarglassins/);
    expect(judgeMasses(run, run.liquid).hint).toMatch(/Dragðu massa tóma bikarglassins/);
  });

  it.each(RUNS)('$id: the last reading taken for the highest, and ΔT backwards', (run) => {
    const last = temperatureSeries(run).at(-1)!.temp;
    expect(temperature(run, { end: text(last) }).hint).toMatch(/hæsta hitastigið/);
    expect(temperature(run, { deltaT: text(-deltaT(run)) }).hint).toMatch(/ΔT er jákvætt/);
  });

  it.each(RUNS)('$id: q(heild) with the wrong sign, in kJ, or without the glass', (run) => {
    expect(enthalpy(run, { q: text(-qTotal(run)) }).hint).toMatch(/q\(heild\) er jákvætt/);
    expect(enthalpy(run, { q: text(qTotal(run) / 1000) }).hint).toMatch(/Skráðu það í J/);
    expect(enthalpy(run, { q: text(qSolution(run)) }).hint).toMatch(/Bikarglasið hitnaði líka/);
  });

  it.each(RUNS)('$id: q(heild) from the mass of the solution in hvarf 1', (run) => {
    const slip = (C_WATER * FIRST.solutionMass + C_GLASS * num(BEAKER)) * deltaT(run);
    expect(enthalpy(run, { q: text(Math.round(slip)) }).hint).toMatch(/úr hvarfi 1/);
  });

  it.each(RUNS)('$id: ΔH with the wrong sign, in J/mól, or not per mole', (run) => {
    expect(enthalpy(run, { deltaH: text(-deltaHShown(run)) }).hint).toMatch(/útvermið/);
    expect(enthalpy(run, { deltaH: text(Math.round(deltaH(run) * 1000)) }).hint).toMatch(/kJ\/mól/);
    expect(enthalpy(run, { deltaH: text(-qTotal(run) / 1000) }).hint).toMatch(/á hvert mól/);
  });

  it.each(RUNS)('$id: ΔH per mole of the acid, which is in excess', (run) => {
    const perAcid = fig(-qTotal(run) / 1000 / MOLES_ACID, 3);
    expect(enthalpy(run, { deltaH: text(perAcid) }).hint).toMatch(/umframmagni/);
  });

  it('the two steps subtracted, averaged, or one taken alone', () => {
    const first = FIRST.deltaHShown;
    const second = deltaHShown(run2);
    expect(judgeHess(text(fig(-hessSum(), 3))).hint).toMatch(/summan er neikvæð/);
    expect(judgeHess(text(fig(first - second, 3))).hint).toMatch(/mismunurinn/);
    expect(judgeHess(text(fig(second - first, 3))).hint).toMatch(/mismunurinn/);
    expect(judgeHess(text(fig((first + second) / 2, 3))).hint).toMatch(/meðaltalið/);
    expect(judgeHess(text(first)).hint).toMatch(/annað hvarfið/);
    expect(judgeHess(text(second)).hint).toMatch(/annað hvarfið/);
  });

  it('the difference left as a ratio or rounded to a whole percent', () => {
    expect(judgeCompare('0,024').hint).toMatch(/Margfaldaðu með 100/);
    expect(judgeCompare('2').hint).toMatch(/of gróft námundaður/);
  });
});

describe('what a student types is read as written', () => {
  it('takes a decimal comma, a full stop, a typographic minus and a unit', () => {
    expect(enthalpy(run2, { deltaH: '−53,7' }).right).toBe(true);
    expect(enthalpy(run2, { deltaH: '-53.7 kJ/mól' }).right).toBe(true);
    expect(enthalpy(run3, { q: `${qTotal(run3)} J` }).right).toBe(true);
    expect(judgeHess('−94,4').right).toBe(true);
  });

  it('takes a mass or a temperature written without its trailing zero', () => {
    expect(judgeMasses(run2, '165,6').right).toBe(true);
    expect(temperature(run2, { deltaT: '7' }).right).toBe(true);
    expect(temperature(run3, { deltaT: '12' }).right).toBe(true);
  });
});

describe('the worked answers', () => {
  it.each(BENCH_ITEMS)('$run.id $type prints a decimal comma and no full stop', (item) => {
    expect(answerText(item)).not.toMatch(/\d\.\d/);
  });

  it('carry the numbers the Mæliblað and Úrvinnsla then show', () => {
    const at = (run: Run, type: string) =>
      answerText(BENCH_ITEMS.find((item) => item.run === run && item.type === type)!);
    expect(at(run2, 'masses')).toContain('216,15 g − 112,45 g = 103,70 g');
    expect(at(run2, 'masses')).toContain('103,70 g + 61,90 g = 165,60 g');
    expect(at(run3, 'masses')).toContain('273,95 g − 112,45 g = 161,50 g');
    expect(at(run3, 'masses')).toContain('161,50 g + 4,10 g = 165,60 g');
    expect(at(run2, 'temperature')).toContain('28,4 °C − 21,4 °C = 7,0 °C');
    expect(at(run3, 'temperature')).toContain('33,6 °C − 21,6 °C = 12,0 °C');
    expect(at(run2, 'enthalpy')).toContain('−5,506 kJ / 0,1025 mól = -53,7 kJ/mól');
    expect(at(run3, 'enthalpy')).toContain('−9,439 kJ / 0,1025 mól = -92,1 kJ/mól');
    expect(at(run3, 'hess')).toContain('-40,7 + (-53,7) = -94,4 kJ/mól');
    expect(at(run3, 'compare')).toContain('(-92,1 − (-94,4)) / (-94,4) × 100 % = -2,4 %');
  });
});

describe('the two predictions', () => {
  const at = (id: string) => {
    const prediction = PREDICTIONS.find((entry) => entry.id === id)!;
    const item = BENCH_ITEMS[prediction.before];
    return `${item.run.id}:${item.type}`;
  };

  it('each come before the readings they bear on', () => {
    expect(at('blondun')).toBe('hvarf2:temperature');
    expect(at('hitabreyting')).toBe('hvarf3:temperature');
    for (const prediction of PREDICTIONS) {
      expect(BENCH_ITEMS[prediction.before].run).toBe(prediction.run);
    }
  });

  it('predict what the readings then show', () => {
    for (const prediction of PREDICTIONS) {
      expect(prediction.options.map((option) => option.id)).toContain(prediction.outcome);
    }
    const outcome = (id: string) => PREDICTIONS.find((entry) => entry.id === id)!.outcome;
    expect(outcome('blondun')).toBe(deltaT(run2) > 0 ? 'haekkar' : 'laekkar');
    expect(outcome('hitabreyting')).toBe(deltaT(run3) < addedWarmings() ? 'minna' : 'summa');
  });

  it('the first does not print the sign of ΔH or the word asked for later', () => {
    expect(PREDICTIONS[0].explanation).not.toMatch(/útvermi|innvermi|ΔH/);
  });

  it('the second works from the two warmings measured so far and both solution masses', () => {
    const second = PREDICTIONS[1];
    expect(second.question).toContain('7,9 °C');
    expect(second.question).toContain('7,0 °C');
    expect(second.options.map((option) => option.label)).toEqual([
      'Um 14,9 °C, summuna',
      'Minna en 14,9 °C',
      'Meira en 14,9 °C',
    ]);
    expect(second.explanation).toContain('103,70 g');
    expect(second.explanation).toContain('165,60 g');
    // It must not give the reading away before the thermometer does.
    expect(second.explanation).not.toContain(d(deltaT(run3), 1));
    expect(second.explanation).not.toContain(d(endTemp(run3), 1));
  });
});
