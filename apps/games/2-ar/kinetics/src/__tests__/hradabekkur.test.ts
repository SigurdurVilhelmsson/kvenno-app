import { describe, expect, it } from 'vitest';

import { choiceReason } from '@shared/components';
import { formatDecimal } from '@shared/utils';

import {
  BENCH_ITEMS,
  CONSTANT_ROW,
  HALVED_NOTE,
  K_UNIT,
  PREDICTIONS,
  ROWS,
  TOLERANCE,
  answerText,
  apparentOrder,
  clockSpan,
  findings,
  foundOrders,
  inverse,
  inverseText,
  itemIndex,
  judgeConstant,
  judgeInverse,
  judgeMean,
  law,
  linesOf,
  meanConstant,
  meanConstantText,
  measuredLines,
  molarity,
  molarityText,
  order,
  overallOrder,
  rateConstant,
  rateConstantText,
  rateRatio,
  rowByLine,
  runMs,
  seconds,
  seriesFor,
  type BenchItem,
  type Row,
} from '../data/hradabekkur';

const comma = (value: number, decimals: number) => value.toFixed(decimals).replace('.', ',');
const item = (type: BenchItem['type']) => BENCH_ITEMS[itemIndex(type)];
const lines = (rows: Row[]) => rows.map((row) => row.line);

describe('the table is the worksheet’s', () => {
  it('has its five lines, with its solutions and concentrations', () => {
    expect(
      ROWS.map((row) => [
        row.line,
        molarityText(row, 'thio'),
        row.thio,
        molarityText(row, 'acid'),
        row.acid,
      ])
    ).toEqual([
      [1, '0,05', 3, '0,5', 6],
      [2, '0,1', 2, '0,5', 6],
      [3, '0,2', 1, '0,5', 6],
      [4, '0,1', 2, '1,0', 5],
      [5, '0,1', 2, '2,0', 4],
    ]);
  });

  it('stores the clock in whole seconds and nothing worked out from it', () => {
    for (const row of ROWS) {
      expect(row.time).toMatch(/^\d+$/);
      expect(Object.keys(row).sort()).toEqual(['acid', 'line', 'thio', 'time']);
    }
  });
});

describe('what the Mæliblað prints can be redone by hand', () => {
  it('prints 1/t to three figures', () => {
    expect(ROWS.map(inverseText)).toEqual(['0,00725', '0,0141', '0,0294', '0,0147', '0,0152']);
    for (const row of ROWS) {
      expect(inverse(row)).toBeCloseTo(1 / seconds(row), 4);
    }
  });

  it('finds the lines that show each reactant, the other being the same in all of them', () => {
    expect(lines(seriesFor('thio'))).toEqual([1, 2, 3]);
    expect(lines(seriesFor('acid'))).toEqual([2, 4, 5]);
    expect(new Set(seriesFor('thio').map((row) => row.acid)).size).toBe(1);
    expect(new Set(seriesFor('acid').map((row) => row.thio)).size).toBe(1);
  });

  it('doubles the concentration at each step of a series', () => {
    for (const reactant of ['thio', 'acid'] as const) {
      const series = seriesFor(reactant);
      const molar = series.map((row) => Number(molarityText(row, reactant).replace(',', '.')));
      expect(molar[1] / molar[0]).toBeCloseTo(2, 10);
      expect(molar[2] / molar[1]).toBeCloseTo(2, 10);
    }
  });

  it('prints the same ratios from the printed 1/t as the clock itself gives', () => {
    const pairs: [Row, Row, string][] = [
      [rowByLine(1), rowByLine(2), '1,94'],
      [rowByLine(2), rowByLine(3), '2,09'],
      [rowByLine(2), rowByLine(4), '1,04'],
      [rowByLine(4), rowByLine(5), '1,03'],
    ];
    for (const [from, to, text] of pairs) {
      expect(comma(rateRatio(from, to), 2)).toBe(text);
      expect(comma(seconds(from) / seconds(to), 2)).toBe(text);
    }
  });

  it('gives first order in S₂O₃²⁻ and zero order in H⁺, each step near a whole number', () => {
    expect(foundOrders()).toEqual({ thio: 1, acid: 0 });
    for (const reactant of ['thio', 'acid'] as const) {
      const series = seriesFor(reactant);
      for (let i = 1; i < series.length; i += 1) {
        const step = apparentOrder(reactant, series[i - 1], series[i]);
        expect(Math.abs(step - order(reactant))).toBeLessThan(0.15);
      }
    }
  });

  it('gives the law, and the unit of k that goes with it', () => {
    expect(law()).toBe('hraði = k[S₂O₃²⁻]');
    expect(overallOrder()).toBe(1);
    // 1/t in s⁻¹ over one concentration in M.
    expect(K_UNIT).toBe('M⁻¹s⁻¹');
  });

  it('prints k for every line from the printed 1/t, and its mean', () => {
    expect(ROWS.map(rateConstantText)).toEqual(['0,145', '0,141', '0,147', '0,147', '0,152']);
    for (const row of ROWS) {
      const byHand =
        Number(inverseText(row).replace(',', '.')) /
        Number(molarityText(row, 'thio').replace(',', '.'));
      expect(comma(byHand, 3)).toBe(rateConstantText(row));
    }
    const sum = ROWS.reduce(
      (total, row) => total + Number(rateConstantText(row).replace(',', '.')),
      0
    );
    expect(comma(sum / ROWS.length, 3)).toBe(meanConstantText());
    expect(meanConstantText()).toBe('0,146');
  });

  it('prints the same mean from the clock without any rounding on the way', () => {
    const exact =
      ROWS.reduce(
        (total, row) =>
          total + 1 / seconds(row) / 0.1 ** 0 / Number(molarityText(row, 'thio').replace(',', '.')),
        0
      ) / ROWS.length;
    expect(comma(exact, 3)).toBe(meanConstantText());
  });

  it('keeps k the same within a few percent in all five lines, as a constant should be', () => {
    for (const row of ROWS) {
      expect(Math.abs(rateConstant(row) - meanConstant()) / meanConstant()).toBeLessThan(0.05);
    }
  });
});

describe('the items', () => {
  it('are seven, in the order the worksheet asks', () => {
    expect(BENCH_ITEMS.map((entry) => entry.type)).toEqual([
      'inverse',
      'orderThio',
      'rows',
      'orderAcid',
      'law',
      'constant',
      'mean',
    ]);
  });

  it('run lines 1, 3 and 5 on the bench, the last line of each series with its order', () => {
    expect(BENCH_ITEMS.map((entry) => entry.measures?.line ?? null)).toEqual([
      1,
      3,
      null,
      5,
      null,
      null,
      null,
    ]);
  });

  const choices = BENCH_ITEMS.filter((entry) => entry.options);

  it('have one right answer each, lettered in the order shown', () => {
    expect(choices.map((entry) => entry.type)).toEqual(['orderThio', 'rows', 'orderAcid', 'law']);
    for (const entry of choices) {
      const options = entry.options!;
      expect(options.filter((option) => option.correct)).toHaveLength(1);
      expect(options.map((option) => option.id)).toEqual(
        ['a', 'b', 'c', 'd'].slice(0, options.length)
      );
      expect(new Set(options.map((option) => option.text)).size).toBe(options.length);
    }
  });

  it('do not keep the right answer in one place', () => {
    const right = choices.map((entry) => entry.options!.find((option) => option.correct)!.id);
    expect(right).toEqual(['b', 'c', 'a', 'c']);
  });

  it('name the right answers', () => {
    const right = (type: BenchItem['type']) =>
      item(type).options!.find((option) => option.correct)!.text;
    expect(right('orderThio')).toBe('Fyrsta stigs');
    expect(right('rows')).toBe('Línur 2, 4 og 5');
    expect(right('orderAcid')).toBe('Núllta stigs');
    expect(right('law')).toBe('hraði = k[S₂O₃²⁻]');
  });

  it('offer the four sets of lines in the order of their numbers', () => {
    expect(item('rows').options!.map((option) => option.text)).toEqual([
      'Línur 1, 2 og 3',
      'Línur 1, 4 og 5',
      'Línur 2, 4 og 5',
      'Línur 3, 4 og 5',
    ]);
  });

  it('say what is wrong with a wrong answer without giving the right one', () => {
    for (const entry of choices) {
      const right = entry.options!.find((option) => option.correct)!;
      for (const option of entry.options!.filter((other) => !other.correct)) {
        expect(option.explanation.length).toBeGreaterThan(30);
        expect(option.explanation.toLowerCase()).not.toContain(right.text.toLowerCase());
        expect(option.explanation.toLowerCase()).not.toContain(
          right.text.toLowerCase().replace('línur ', '')
        );
      }
    }
  });

  it('give each wrong law a reason that is true of that law', () => {
    const reasons = Object.fromEntries(
      item('law').options!.map((option) => [option.text, option.explanation])
    );
    expect(reasons['hraði = k[S₂O₃²⁻][H⁺]']).toBe(
      'Þetta lögmál er fyrsta stigs með tilliti til H⁺. Þá hefði hraðinn tvöfaldast frá línu 2 til línu 4.'
    );
    expect(reasons['hraði = k[S₂O₃²⁻]²']).toBe(
      'Þetta lögmál er annars stigs með tilliti til S₂O₃²⁻. Þá hefði hraðinn fjórfaldast frá línu 1 til línu 2.'
    );
    expect(reasons['hraði = k[H⁺]']).toBe(
      'Þetta lögmál er núllta stigs með tilliti til S₂O₃²⁻. Þá hefði hraðinn ekki breyst frá línu 1 til línu 2.'
    );
  });

  it('explain each order with the ratios the Mæliblað shows', () => {
    expect(answerText(item('orderThio'))).toBe(
      'Í línum 1, 2 og 3 breytist aðeins [S₂O₃²⁻] og tvöfaldast frá einni línu til næstu. Þá verður 1/t 1,94 og 2,09 sinnum hærra. Hraðinn tvöfaldast því um það bil þegar styrkurinn tvöfaldast: 2ᵐ = 2 gefur m = 1.'
    );
    expect(answerText(item('orderAcid'))).toBe(
      'Í línum 2, 4 og 5 breytist aðeins [H⁺] og tvöfaldast frá einni línu til næstu. Þá verður 1/t aðeins 1,04 og 1,03 sinnum hærra. Hraðinn breytist því nánast ekkert þegar styrkurinn tvöfaldast: 2ⁿ = 1 gefur n = 0. Stig efnahvarfs finnst með tilraun, ekki út frá stuðlum efnajöfnunnar.'
    );
  });

  it('show the worked answer of each typed item with the printed values', () => {
    expect(answerText(item('inverse'))).toContain('1/t = 1 / 138 s = 0,00725 s⁻¹');
    expect(answerText(item('constant'))).toContain('0,0141 s⁻¹ / 0,1 M = 0,141 M⁻¹s⁻¹');
    expect(answerText(item('mean'))).toContain(
      '(0,145 + 0,141 + 0,147 + 0,147 + 0,152) / 5 = 0,146 M⁻¹s⁻¹'
    );
  });
});

describe('the predictions', () => {
  it('stand before the two order items and are not items themselves', () => {
    expect(PREDICTIONS.map((prediction) => [prediction.id, prediction.before])).toEqual([
      ['thiosulfat', itemIndex('orderThio')],
      ['syra', itemIndex('orderAcid')],
    ]);
  });

  it('reveal lines 2 and 4, each against the line that differs in one solution only', () => {
    const [thio, acid] = PREDICTIONS;
    expect([thio.against.line, thio.reveals.line]).toEqual([1, 2]);
    expect([acid.against.line, acid.reveals.line]).toEqual([2, 4]);
    expect(thio.against.acid).toBe(thio.reveals.acid);
    expect(acid.against.thio).toBe(acid.reveals.thio);
  });

  it('take their outcome from the clock', () => {
    expect(PREDICTIONS.map((prediction) => prediction.outcome)).toEqual(['styttri', 'svipad']);
    for (const prediction of PREDICTIONS) {
      expect(prediction.options.map((option) => option.id)).toContain(prediction.outcome);
      expect(prediction.explanation).toContain(`${prediction.reveals.time} s`);
      expect(prediction.explanation).toContain(`${prediction.against.time} s`);
    }
  });

  it('say what happened and leave the order to the item after', () => {
    for (const prediction of PREDICTIONS) {
      expect(prediction.explanation).not.toMatch(/stigs|stig /i);
      // The outcome's own time is not in the question.
      expect(prediction.question).not.toContain(`${prediction.reveals.time} s`);
    }
  });
});

describe('the Mæliblað fills in as the student goes', () => {
  const at = (index: number, predicted = false, measured = false) =>
    measuredLines(index, { predicted, measured });

  it('is empty until line 1 has been run', () => {
    expect(at(0)).toEqual([]);
    expect(at(0, false, true)).toEqual([1]);
  });

  it('gets line 2 from the first prediction and line 3 from the bench', () => {
    expect(at(1)).toEqual([1]);
    expect(at(1, true)).toEqual([1, 2]);
    expect(at(1, true, true)).toEqual([1, 2, 3]);
    expect(at(2)).toEqual([1, 2, 3]);
  });

  it('gets line 4 from the second prediction and line 5 from the bench', () => {
    expect(at(3)).toEqual([1, 2, 3]);
    expect(at(3, true)).toEqual([1, 2, 3, 4]);
    expect(at(3, true, true)).toEqual([1, 2, 3, 4, 5]);
    expect(at(6)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('grading 1/t', () => {
  const row = rowByLine(1);
  const right = (typed: string) => judgeInverse(row, typed).right;

  it('takes the answer however it is rounded or written', () => {
    for (const typed of ['0,00725', '0.00725', '0,0072', '0,007246', '7,25e-3', '0,00725 s⁻¹']) {
      expect(right(typed), typed).toBe(true);
    }
  });

  it('holds the tolerance between what rounding moves it and the nearest wrong answer', () => {
    const target = 1 / seconds(row);
    // Two figures move it 0,6 %; one figure, 3,4 %.
    expect(Math.abs(0.0072 - target) / target).toBeLessThan(TOLERANCE);
    expect(Math.abs(0.007 - target) / target).toBeGreaterThan(TOLERANCE);
    expect(right('0,007')).toBe(false);
    expect(judgeInverse(row, '0,007').hint).toMatch(/of gróft námundað/);
  });

  it('rejects nothing, double, half, a sign and what cannot be read', () => {
    const target = 1 / seconds(row);
    for (const value of [0, target * 2, target / 2, -target]) {
      expect(right(String(value).replace('.', ',')), String(value)).toBe(false);
    }
    expect(right('')).toBe(false);
    expect(right('abc')).toBe(false);
    expect(judgeInverse(row, '1/138').hint).toMatch(/gat ekki lesið/);
  });

  it('asks again, without a try, for what is no answer at all', () => {
    for (const typed of ['', 'abc', '1/138']) {
      expect(judgeInverse(row, typed).invalid, typed).toBe('olaesilegt');
    }
    expect(judgeInverse(row, '0').invalid).toBe('ekki-jakvaett');
    expect(judgeInverse(row, '-0,0072').invalid).toBe('ekki-jakvaett');
    // A real slip is a try: it is marked, and told what it is.
    expect(judgeInverse(row, row.time).invalid).toBeUndefined();
    expect(judgeInverse(row, '0,007').invalid).toBeUndefined();
  });

  it('knows the slips', () => {
    expect(judgeInverse(row, '138').hint).toMatch(/tíminn sjálfur/);
    expect(judgeInverse(row, '0,0725').hint).toMatch(/komman/);
    expect(judgeInverse(row, '0,000725').hint).toMatch(/komman/);
    expect(judgeInverse(row, '0,435').hint).toMatch(/sekúndum/);
    expect(judgeInverse(row, '5').hint).toMatch(/Deildu einum með tímanum/);
  });

  it('never gives the answer in a hint', () => {
    for (const typed of ['138', '0,0725', '0,435', '5', '0,007', 'x']) {
      expect(judgeInverse(row, typed).hint).not.toContain('0,00725');
      expect(judgeInverse(row, typed).hint).not.toContain('0,0072');
    }
  });
});

describe('grading k for one line', () => {
  const row = CONSTANT_ROW;
  const right = (typed: string) => judgeConstant(row, typed).right;

  it('is asked for line 2', () => {
    expect(row.line).toBe(2);
    expect(rateConstantText(row)).toBe('0,141');
  });

  it('takes the answer however it is rounded or written', () => {
    for (const typed of [
      '0,141',
      '0.141',
      '0,14',
      '0,1408',
      '0,14085',
      '1,41e-1',
      '0,141 M⁻¹s⁻¹',
    ]) {
      expect(right(typed), typed).toBe(true);
    }
  });

  it('holds the tolerance between rounding and the nearest other line', () => {
    const target = rateConstant(row);
    // From 1/t to two figures, 0,014: 0,6 % off.
    expect(Math.abs(0.14 - target) / target).toBeLessThan(TOLERANCE);
    for (const peer of ROWS.filter((line) => line !== row)) {
      expect(Math.abs(rateConstant(peer) - target) / target).toBeGreaterThan(TOLERANCE);
      expect(right(rateConstantText(peer)), `line ${peer.line}`).toBe(false);
    }
    expect(right(meanConstantText())).toBe(false);
  });

  it('rejects nothing, double, half, a sign and what cannot be read', () => {
    const target = rateConstant(row);
    for (const value of [0, target * 2, target / 2, -target]) {
      expect(right(String(value).replace('.', ',')), String(value)).toBe(false);
    }
    expect(right('')).toBe(false);
    expect(right('k')).toBe(false);
    expect(judgeConstant(row, 'k').invalid).toBe('olaesilegt');
    expect(judgeConstant(row, '0').invalid).toBe('ekki-jakvaett');
    expect(judgeConstant(row, inverseText(row)).invalid).toBeUndefined();
  });

  it('knows the slips', () => {
    expect(judgeConstant(row, '0,0141').hint).toMatch(/Þetta er 1\/t/);
    expect(judgeConstant(row, '0,00141').hint).toMatch(/margfaldað/);
    expect(judgeConstant(row, '7,09').hint).toMatch(/öfugt/);
    // Divided by [H⁺] as well, or by the concentration in the mixture: both double it.
    expect(judgeConstant(row, '0,282').hint).toMatch(/H⁺ kemur ekki fyrir/);
    expect(judgeConstant(row, '0,145').hint).toMatch(/k fyrir línu 1/);
    expect(judgeConstant(row, '0,152').hint).toMatch(/k fyrir línu 5/);
    expect(judgeConstant(row, '1,41').hint).toMatch(/komman/);
    expect(judgeConstant(row, '3').hint).toMatch(/Leystu hraðalögmálið með tilliti til k/);
  });

  it('never gives the answer in a hint', () => {
    for (const typed of ['0,0141', '0,00141', '7,09', '0,282', '0,145', '1,41', '3', 'x']) {
      expect(judgeConstant(row, typed).hint).not.toContain('0,141');
    }
  });
});

describe('grading the mean of k', () => {
  const right = (typed: string) => judgeMean(typed).right;

  it('takes the mean to the digit the Mæliblað prints, from printed or unrounded values', () => {
    for (const typed of ['0,146', '0.146', '0,1464', '0,1463', '0,14628', '0,146 M⁻¹s⁻¹']) {
      expect(right(typed), typed).toBe(true);
    }
  });

  it('does not take one line’s k for the mean', () => {
    for (const row of ROWS) {
      expect(right(rateConstantText(row)), `line ${row.line}`).toBe(false);
      expect(judgeMean(rateConstantText(row)).hint).toMatch(/k úr einni línu/);
    }
  });

  it('rejects nothing, double, half, a sign and what cannot be read', () => {
    const target = meanConstant();
    for (const value of [0, target * 2, target / 2, -target]) {
      expect(right(String(value).replace('.', ',')), String(value)).toBe(false);
    }
    expect(right('')).toBe(false);
    expect(right('meðaltal')).toBe(false);
    expect(judgeMean('meðaltal').invalid).toBe('olaesilegt');
    expect(judgeMean('0').invalid).toBe('ekki-jakvaett');
    expect(judgeMean(rateConstantText(ROWS[0])).invalid).toBeUndefined();
  });

  it('knows the slips', () => {
    expect(judgeMean('0,732').hint).toMatch(/summan/);
    expect(judgeMean('0,15').hint).toMatch(/of gróft námundað/);
    expect(judgeMean('1,46').hint).toMatch(/komman/);
    expect(judgeMean('0,2').hint).toMatch(/Leggðu k-gildin fimm saman/);
  });

  it('never gives the answer in a hint', () => {
    for (const typed of ['0,732', '0,15', '1,46', '0,2', '0,147', 'x']) {
      expect(judgeMean(typed).hint).not.toContain('0,146');
    }
  });
});

describe('the wording', () => {
  const everything = [
    ...BENCH_ITEMS.flatMap((entry) => [
      entry.prompt,
      entry.note ?? '',
      answerText(entry),
      ...(entry.options ?? []).flatMap((option) => [option.text, option.explanation]),
    ]),
    ...PREDICTIONS.flatMap((prediction) => [
      prediction.question,
      prediction.explanation,
      ...prediction.options.map((option) => option.label),
    ]),
    ...findings(),
  ];

  it('prints every decimal with a comma', () => {
    for (const text of everything) {
      expect(text, text).not.toMatch(/\d\.\d/);
    }
  });

  it('uses the governed words and not the worksheet’s older ones', () => {
    const all = everything.join(' ').toLowerCase();
    expect(all).toContain('hraðalögmál');
    expect(all).toContain('hraðafast');
    expect(all).not.toMatch(/hraðajafn|k-fast|mol\b|mol\//);
  });

  it('says where k is worked out that the glass holds half of each concentration', () => {
    // Siggi, 2026-12-23: k keeps the table's concentration, and one line says what the glass holds.
    expect(HALVED_NOTE).toBe(
      'Í glasinu er styrkur hvors efnis helmingi lægri, því að 20 mL af hvorri lausn er hellt saman.'
    );
    expect(item('constant').note).toBe(
      `Hraðalögmálið er ${law()}. Hér stendur 1/t fyrir hraðann, því að það hækkar í réttu hlutfalli við hann. Styrkurinn er tekinn úr töflunni, eins og á vinnublaðinu. ${HALVED_NOTE} Einingin er s⁻¹/M = ${K_UNIT}, því að 1/t er í s⁻¹.`
    );
    // The line is said once, and the worked answer still divides by the table's value.
    expect(everything.filter((text) => text.includes(HALVED_NOTE))).toHaveLength(1);
    expect(answerText(item('constant'))).toContain(
      `/ ${molarityText(CONSTANT_ROW, 'thio')} M = ${rateConstantText(CONSTANT_ROW)}`
    );
    // The value the halved concentration gives is not right, and its hint names the table's.
    const halved = formatDecimal(inverse(CONSTANT_ROW) / (molarity(CONSTANT_ROW, 'thio') / 2), 3);
    expect(judgeConstant(CONSTANT_ROW, halved).right).toBe(false);
    expect(judgeConstant(CONSTANT_ROW, halved).hint).toContain('með styrkinn úr töflunni');
  });

  it('says mL and M as the other benches do', () => {
    const all = everything.join(' ');
    expect(all).toContain('20 mL');
    expect(all).not.toMatch(/\d ml\b/);
  });
});

describe('the run on screen', () => {
  it('lasts as long as its clock says, at one pace for every line', () => {
    const paces = ROWS.map((row) => runMs(row) / seconds(row));
    expect(new Set(paces).size).toBe(1);
    // Long enough to watch the cross go, short enough not to wait for.
    for (const row of ROWS) {
      expect(runMs(row)).toBeGreaterThanOrEqual(400);
      expect(runMs(row)).toBeLessThanOrEqual(2500);
    }
  });

  it('keeps the order of the times, so a slower line looks slower', () => {
    const byClock = [...ROWS].sort((a, b) => seconds(a) - seconds(b));
    const byScreen = [...ROWS].sort((a, b) => runMs(a) - runMs(b));
    expect(lines(byScreen)).toEqual(lines(byClock));
  });

  it('has a clock bar every reading fits on, ending on a tick', () => {
    expect(clockSpan()).toBe(150);
    expect(clockSpan() % 30).toBe(0);
    for (const row of ROWS) expect(seconds(row)).toBeLessThanOrEqual(clockSpan());
    // No longer than it needs to be: the longest run reaches into its last part.
    expect(Math.max(...ROWS.map(seconds))).toBeGreaterThan(clockSpan() - 30);
  });
});

// The shared `choiceReason`, on this bench's own options.
describe('the reason under a multiple-choice verdict', () => {
  const choiceItems = BENCH_ITEMS.filter((entry) => entry.options);

  it('is the chosen option’s own reason when it is right', () => {
    for (const entry of choiceItems) {
      const right = entry.options!.find((option) => option.correct)!;
      expect(choiceReason(right, entry.options!, false)).toBe(right.explanation);
      expect(choiceReason(right, entry.options!, true)).toBe(right.explanation);
    }
  });

  it('says what is wrong with a first wrong choice and does not name the right one', () => {
    for (const entry of choiceItems) {
      const right = entry.options!.find((option) => option.correct)!;
      for (const option of entry.options!.filter((o) => !o.correct)) {
        const reason = choiceReason(option, entry.options!, false);
        expect(reason).toBe(option.explanation);
        expect(reason, reason).not.toContain(right.text);
        expect(reason, reason).not.toContain('Rétt svar');
      }
    }
  });

  it('prints the right answer and its reason after the second wrong choice', () => {
    for (const entry of choiceItems) {
      const right = entry.options!.find((option) => option.correct)!;
      for (const option of entry.options!.filter((o) => !o.correct)) {
        const reason = choiceReason(option, entry.options!, true);
        expect(reason.startsWith(option.explanation), reason).toBe(true);
        expect(reason, reason).toContain(`Rétt svar: ${right.text}`);
        expect(reason.endsWith(right.explanation), reason).toBe(true);
        // One full stop between the sentences, never two.
        expect(reason, reason).not.toMatch(/\.\.|[^.!?] Rétt svar/);
      }
    }
  });
});

describe('the findings set beside the law item', () => {
  it('are one sentence a reactant, from the orders the series gave', () => {
    expect(findings()).toEqual([
      'Tvöfalt hærri styrkur S₂O₃²⁻ gaf um það bil tvöfalt hærra 1/t.',
      'Tvöfalt hærri styrkur H⁺ breytti 1/t nánast ekkert.',
    ]);
    expect(findings()).toHaveLength(Object.keys(foundOrders()).length);
  });

  it('agree with the ratios the Mæliblað shows', () => {
    const [first, second, third] = seriesFor('thio');
    expect(Math.round(rateRatio(first, second))).toBe(2);
    expect(Math.round(rateRatio(second, third))).toBe(2);
    const [a, b, c] = seriesFor('acid');
    expect(Math.round(rateRatio(a, b))).toBe(1);
    expect(Math.round(rateRatio(b, c))).toBe(1);
  });

  it('state what was seen and leave the law to the student', () => {
    const all = findings().join(' ');
    expect(all).not.toMatch(/stig|hraðalögmál|k\[/);
    for (const option of item('law').options!) expect(all).not.toContain(option.text);
  });
});

describe('a list of lines', () => {
  it('reads as a sentence lists them', () => {
    expect(linesOf(seriesFor('thio'))).toBe('1, 2 og 3');
    expect(linesOf(seriesFor('acid'))).toBe('2, 4 og 5');
    expect(linesOf([rowByLine(2)])).toBe('2');
  });
});
