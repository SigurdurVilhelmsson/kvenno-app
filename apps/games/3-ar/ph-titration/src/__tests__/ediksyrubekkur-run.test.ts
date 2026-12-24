/**
 * Ediksýrutilraunin: the run and the judging.
 *
 * The numbers are held by `ediksyrubekkur.test.ts`. These tests hold what the screen asks
 * and in what order, what stands beside each question, how far the curve is drawn at each
 * stage, and the marking. The marking follows the rules every lab screen follows: a value
 * worked without rounding on the way is right, and so is the one the Mæliblað prints; a
 * known slip gets a hint that names it; a first verdict never prints the answer; and an
 * entry the screen cannot read, or one rounded too far to mark, is asked again without
 * spending a try. Two values are read off the curve, and each is right anywhere between
 * the two readings that bracket it.
 */
import { describe, expect, it } from 'vitest';

import { formatDecimal } from '@shared/utils';
import { rounded } from '@shared/utils/labNumbers';

import {
  AT,
  CHART,
  COMMA,
  CURVE_TO,
  curveLabel,
  curveUpTo,
  EDIKSYRUBEKKUR_TITLE,
  FACTS,
  items,
  judge,
  judgeField,
  judgeRead,
  LABS,
  MARKS,
  PICTURE,
  PREDICTIONS,
  READS,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  RESULT_REST,
  SHOWN,
  STEPS,
  STRIP,
  STRIPS,
  TARGETS,
  TOLERANCE,
  UNREADABLE,
  type ItemId,
  type LabId,
  type ReadKey,
  type TargetKey,
} from '../data/ediksyrubekkur';
import {
  acidByIndicator,
  acidByMeter,
  aroundHalf,
  deviationOverIndicator,
  deviationRaw,
  equivalenceMl,
  halfMl,
  lastCoarseMl,
  meterTable,
  READINGS,
  reading,
  steepest,
  WORKSHEET,
} from '../utils/ediksyrubekkur';

const KEYS = Object.keys(TARGETS) as TargetKey[];
const READ_KEYS = Object.keys(READS) as ReadKey[];
/** The slip that stands for "near, but the last figure is off": its value is the answer. */
const isNearMiss = (key: TargetKey, value: number) => value === TARGETS[key].raw;
/** A number as a student types it, with a comma. */
const typed = (value: number): string => String(value).replace('.', ',');
const RIGHT = { right: true, hint: '' };

const textOf = {
  item: (id: ItemId): string[] => {
    const item = items[AT[id]];
    return [
      item.prompt,
      item.answer,
      ...(item.options ?? []).flatMap((option) => [option.text, option.look ?? '']),
      ...(item.fields ?? []).map((field) => field.label),
    ];
  },
  lab: (id: LabId): string[] =>
    [LABS[id].task, ...LABS[id].actions, ...LABS[id].status].filter(
      (text): text is string => typeof text === 'string'
    ),
  facts: (id: ItemId): string[] => {
    const sheet = FACTS[id];
    return sheet ? [sheet.caption, ...sheet.rows.flat(), sheet.note ?? ''] : [];
  },
  predictions: (upTo: number): string[] =>
    PREDICTIONS.filter((prediction) => prediction.before <= upTo).flatMap((prediction) => [
      prediction.setup,
      prediction.question,
      prediction.seen,
      prediction.explanation,
      ...prediction.options.map((option) => option.label),
    ]),
};

/** Every sentence the run can show, joined. */
const everyText = (): string =>
  [
    ...items.flatMap((item) => [...textOf.item(item.id), ...textOf.facts(item.id)]),
    ...(Object.keys(LABS) as LabId[]).flatMap(textOf.lab),
    ...textOf.predictions(items.length),
    ...RECORD.flatMap((line) => [line.label, line.value]),
    ...Object.values(PICTURE),
    ...Object.values(STRIP),
    RESULT_NOTE,
    RESULT_LINE,
    RESULT_REST,
  ].join(' ');

/** What a student has read when an item's question is in front of them, answers aside. */
function readBefore(id: ItemId): string {
  const item = items[AT[id]];
  const earlier = items.slice(0, AT[id]);
  return [
    ...earlier.flatMap((each) => [
      ...textOf.item(each.id),
      ...textOf.facts(each.id),
      ...(each.lab ? textOf.lab(each.lab) : []),
    ]),
    ...textOf.predictions(AT[id]),
    ...(item.lab ? textOf.lab(item.lab) : []),
    item.prompt,
    ...(item.options ?? []).flatMap((option) => [option.text, option.look ?? '']),
    ...textOf.facts(id),
  ].join(' ');
}

describe('the run', () => {
  it('is eleven items and one prediction', () => {
    expect(EDIKSYRUBEKKUR_TITLE).toBe('Ediksýrutilraunin');
    expect(items.map((item) => item.id)).toEqual([
      'naoh',
      'styrkur',
      'notad',
      'syra1',
      'upphaf',
      'jafngildi',
      'syra2',
      'fravik',
      'halft',
      'pka',
      'basisk',
    ]);
    expect(new Set(items.map((item) => item.id)).size).toBe(11);
    expect(PREDICTIONS).toHaveLength(1);
    expect(STEPS).toBe(12);
    items.forEach((item, i) => expect(AT[item.id]).toBe(i));
  });

  it('writes each line of the Mæliblað once, in the worksheet’s order', () => {
    const lines = RECORD.map((line) => line.key);
    expect(lines).toEqual([
      'tharf',
      'vigtad',
      'styrkur',
      'byrjun',
      'lok',
      'notad',
      'syra1',
      'upphaf',
      'jafngildi',
      'syra2',
      'fravik',
      'pka',
    ]);
    expect(new Set(lines).size).toBe(lines.length);
    const asked = items.flatMap((item) => (item.line ? [item.line] : []));
    expect(new Set(asked).size).toBe(asked.length);
    for (const line of asked) expect(lines).toContain(line);
    // The three lines no question writes are readings, written as the group takes them.
    expect(lines.filter((line) => !asked.includes(line))).toEqual(['vigtad', 'byrjun', 'lok']);
  });

  it('prints on the Mæliblað what the numbers come to', () => {
    expect(RECORD.map((line) => line.value)).toEqual([
      '1,00',
      '1,02',
      '0,102',
      '0,50',
      '21,85',
      '21,35',
      '0,0871',
      '2,90',
      '21,25',
      '0,0867',
      '0,5',
      '4,74',
    ]);
    for (const line of RECORD) expect(line.label, line.key).toBeTruthy();
    // Each unit stands in its line's label, so the cell holds the number alone.
    expect(RECORD.filter((line) => /\((g|M|mL|%)\)$/.test(line.label))).toHaveLength(10);
  });

  it('ends each worked answer on the number its line records', () => {
    for (const item of items) {
      if (!item.line) continue;
      const line = RECORD.find((each) => each.key === item.line)!;
      expect(item.answer, item.id).toContain(line.value);
    }
    // Each sum can be followed on a calculator from what is printed before it.
    expect(items[AT.naoh].answer).toContain(`${SHOWN.neededMoles.text} mól × `);
    expect(items[AT.styrkur].answer).toContain(`${SHOWN.weighedMoles.text} mól / `);
    expect(items[AT.syra1].answer).toContain(`${SHOWN.usedMoles.text} mól / `);
    expect(items[AT.syra2].answer).toContain(`${SHOWN.meterMoles.text} mól / `);
    expect(items[AT.fravik].answer).toContain(
      `(${SHOWN.acidByIndicator.text} − ${SHOWN.acidByMeter.text}) / ${SHOWN.acidByMeter.text}`
    );
  });

  it('asks each typed number in one field, with its unit', () => {
    const typedItems = items.filter((item) => item.fields);
    expect(typedItems.map((item) => item.id)).toEqual([
      'naoh',
      'styrkur',
      'notad',
      'syra1',
      'jafngildi',
      'syra2',
      'fravik',
      'pka',
    ]);
    for (const item of typedItems) {
      expect(item.options).toBeUndefined();
      expect(item.fields, item.id).toHaveLength(1);
      expect(item.fields![0].key, item.id).toBe(item.id);
      expect([...KEYS, ...READ_KEYS], item.id).toContain(item.fields![0].key);
    }
    expect(typedItems.map((item) => item.fields![0].unit)).toEqual([
      'g',
      'M',
      'mL',
      'M',
      'mL',
      'M',
      '%',
      '',
    ]);
    // No label is one long word that would break on a narrow phone.
    for (const item of typedItems) {
      for (const word of item.fields![0].label.split(' ')) {
        expect(word.length, item.id).toBeLessThanOrEqual(10);
      }
    }
  });

  it('has one right option in each choice, and a way to look again for each wrong one', () => {
    const choices = items.filter((item) => item.options);
    expect(choices.map((item) => item.id)).toEqual(['upphaf', 'halft', 'basisk']);
    for (const item of choices) {
      expect(item.fields).toBeUndefined();
      expect(item.options, item.id).toHaveLength(3);
      expect(
        item.options!.filter((option) => option.correct),
        item.id
      ).toHaveLength(1);
      expect(new Set(item.options!.map((option) => option.id)).size).toBe(3);
      for (const option of item.options!.filter((each) => !each.correct)) {
        expect(option.look, `${item.id} ${option.id}`).toBeTruthy();
      }
    }
  });

  it('does not keep the right option in one place', () => {
    const places = items
      .filter((item) => item.options)
      .map((item) => item.options!.findIndex((option) => option.correct));
    expect(places).toEqual([2, 1, 0]);
  });

  it('never says the right option in what a wrong one is told to look at', () => {
    for (const item of items.filter((each) => each.options)) {
      const right = item.options!.find((option) => option.correct)!;
      for (const option of item.options!.filter((each) => !each.correct)) {
        expect(option.look, `${item.id} ${option.id}`).not.toContain(right.text);
        expect(option.look, `${item.id} ${option.id}`).not.toBe(item.answer);
      }
    }
    for (const option of items[AT.upphaf].options!) expect(option.look ?? '').not.toMatch(/veik/);
    for (const option of items[AT.halft].options!) {
      expect(option.look ?? '').not.toMatch(/helming|hálf/);
    }
    for (const option of items[AT.basisk].options!) {
      expect(option.look ?? '').not.toMatch(/asetat|CH₃COO⁻/i);
    }
  });

  it('does each set of acts once, before the question it leads to', () => {
    const used = items.flatMap((item) => (item.lab ? [item.lab] : []));
    expect(used).toEqual(['lausn', 'litvisir', 'byrja', 'titra']);
    expect(Object.keys(LABS)).toEqual(used);
    expect(items.filter((item) => item.lab).map((item) => item.id)).toEqual([
      'styrkur',
      'notad',
      'upphaf',
      'jafngildi',
    ]);
    for (const lab of Object.values(LABS)) {
      expect(lab.actions.length).toBeGreaterThan(0);
      expect(new Set(lab.actions).size).toBe(lab.actions.length);
      expect(lab.status).toHaveLength(lab.actions.length + 1);
      expect(lab.status[0]).toBeNull();
      for (const line of lab.status.slice(1)) expect(line).toBeTruthy();
    }
    // The worksheet's quantities are in the tasks and on the buttons.
    expect(LABS.lausn.task).toContain(`${WORKSHEET.flaskMl} mL`);
    expect(LABS.litvisir.task).toContain('25,00 mL');
    expect(LABS.byrja.task).toContain('25,00 mL');
    expect(LABS.titra.actions[0]).toContain('0,5 mL');
    expect(LABS.titra.actions[1]).toContain(`${WORKSHEET.windowMl} mL`);
    // What the group reads at the bench is said as it is read.
    expect(LABS.lausn.status[1]).toContain(`${SHOWN.weighedGrams.text} g`);
    expect(LABS.litvisir.status[1]).toContain(`${SHOWN.start.text} mL`);
    expect(LABS.litvisir.status[3]).toContain(`${SHOWN.end.text} mL`);
    expect(LABS.byrja.status[2]).toContain(SHOWN.startPH.text);
  });

  it('asks how flat the curve stays before it is seen', () => {
    const [prediction] = PREDICTIONS;
    expect(prediction.id).toBe('ferill');
    expect(prediction.before).toBe(AT.jafngildi);
    expect(prediction.options.map((option) => option.id)).toEqual(['undir', 'milli', 'yfir']);
    // How it turns out is read off the game's own curve, not written down.
    const pH = reading(lastCoarseMl());
    expect(pH).toBeLessThan(6);
    expect(prediction.outcome).toBe('undir');
    const seen = formatDecimal(pH, 2);
    expect(prediction.seen).toContain(seen);
    for (const text of [
      prediction.setup,
      prediction.question,
      ...prediction.options.map((option) => option.label),
    ]) {
      expect(text).not.toContain(seen);
      expect(text).not.toMatch(/stuðpúð|flat/);
    }
    // Nothing a student has read by then says it either.
    const earlier = [
      ...items.slice(0, AT.jafngildi).flatMap((item) => textOf.item(item.id)),
      ...textOf.lab('lausn'),
      ...textOf.lab('litvisir'),
      ...textOf.lab('byrja'),
    ].join(' ');
    expect(earlier).not.toContain(seen);
    expect(earlier).not.toMatch(/stuðpúð|buffer/);
  });

  it('names each worksheet word once beside the governed one', () => {
    const text = everyText();
    expect(text.match(/að marki/g)).toHaveLength(1);
    expect(text.match(/fenólþalein/g)).toHaveLength(1);
    expect(text.match(/buffersvæði/g)).toHaveLength(1);
    expect(text.match(/tilsvarandi basi/g)).toHaveLength(1);
    expect(text).toContain('að strikinu');
    expect(text).toContain('fenólftalín');
    expect(text).toContain('stuðpúði');
    expect(text).toContain('samoka basi');
    // A student reads `tilraun`, and H⁺ for the acid's ion.
    expect(text).not.toMatch(/bekk(ur|inn|num|jar)/i);
    expect(text).not.toMatch(/H₃O⁺/);
  });

  it('gives a sheet of facts where a sum is asked', () => {
    expect(Object.keys(FACTS)).toEqual(['naoh', 'styrkur', 'syra1', 'syra2', 'fravik']);
    for (const sheet of Object.values(FACTS)) {
      expect(sheet!.caption).toBe('Gögn');
      expect(sheet!.rows.length).toBeGreaterThan(1);
      for (const [label, value] of sheet!.rows) {
        expect(label).toBeTruthy();
        expect(value).toBeTruthy();
      }
    }
    expect(FACTS.naoh!.rows.flat().join(' ')).toContain(`${SHOWN.molarMass.text} g/mól`);
    expect(FACTS.styrkur!.rows.flat().join(' ')).toContain(`${SHOWN.weighedGrams.text} g`);
    expect(FACTS.syra1!.rows.flat().join(' ')).toContain(`${SHOWN.used.text} mL`);
    expect(FACTS.syra2!.rows.flat().join(' ')).toContain(`${SHOWN.equivalence.text} mL`);
    // The equation stands under the two sums that need its one-to-one ratio.
    expect(FACTS.syra1!.note).toContain('→');
    expect(FACTS.syra2!.note).toBe(FACTS.syra1!.note);
    const labels = Object.values(PICTURE);
    for (const label of labels) expect(label.length).toBeGreaterThan(10);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it('prints no answer before the question that asks for it is answered', () => {
    const UNIT: Partial<Record<ItemId, string>> = {
      naoh: ' g',
      styrkur: ' M',
      notad: ' mL',
      syra1: ' M',
      jafngildi: ' mL',
      syra2: ' M',
      fravik: ' %',
      pka: '',
    };
    for (const item of items) {
      if (!item.fields) continue;
      const line = RECORD.find((each) => each.key === item.line)!;
      expect(readBefore(item.id), item.id).not.toContain(`${line.value}${UNIT[item.id]}`);
    }
    // The steps on the way to a sum are held back with it.
    expect(readBefore('naoh')).not.toContain(`${SHOWN.neededMoles.text} mól`);
    expect(readBefore('styrkur')).not.toContain(SHOWN.weighedMoles.text);
    expect(readBefore('syra1')).not.toContain(SHOWN.usedMoles.text);
    expect(readBefore('syra2')).not.toContain(SHOWN.meterMoles.text);
    // Where the half-way point is, and what it is called, come with the answer to `halft`.
    expect(readBefore('halft')).not.toContain(`${SHOWN.half.text} mL`);
    expect(readBefore('halft')).not.toMatch(/hálfjafngildis/);
    expect(readBefore('pka')).not.toMatch(/pH = pKₐ/);
  });

  it('writes every number with a comma, and mól as the unit', () => {
    const text = everyText();
    expect(text).not.toMatch(/\d\.\d/);
    expect(text).not.toMatch(/\bmol\b/);
    expect(text).toContain('g/mól');
  });

  it('closes on how the two methods did against the acid on the shelf', () => {
    expect(RESULT_NOTE).toContain('telst ekki með');
    const shelf = `${formatDecimal(READINGS.acidMolar, 4)} M`;
    expect(RESULT_LINE).toContain(shelf);
    expect(RESULT_LINE).toContain(`${SHOWN.acidByIndicator.text} M`);
    expect(RESULT_LINE).toContain(`${SHOWN.acidByMeter.text} M`);
    for (const found of [acidByIndicator(), acidByMeter()]) {
      expect(Math.abs(found - READINGS.acidMolar) / READINGS.acidMolar).toBeLessThan(0.005);
    }
    expect(RESULT_REST).toContain('verkseðlinum');
    // The shelf's value is the unknown: it is said nowhere before the result.
    const run = [
      ...items.flatMap((item) => [...textOf.item(item.id), ...textOf.facts(item.id)]),
      ...(Object.keys(LABS) as LabId[]).flatMap(textOf.lab),
      ...textOf.predictions(items.length),
    ].join(' ');
    expect(run).not.toContain(shelf);
  });
});

describe('the curve', () => {
  const table = meterTable();
  const jump = steepest();
  const half = aroundHalf();

  it('is drawn further at each stage of the second titration', () => {
    expect(CURVE_TO.first).toBeLessThan(CURVE_TO.flat);
    expect(CURVE_TO.flat).toBeLessThan(CURVE_TO.jump);
    expect(CURVE_TO.jump).toBeLessThan(CURVE_TO.all);
    expect(CURVE_TO.flat).toBe(lastCoarseMl());
    expect(CURVE_TO.all).toBe(table[table.length - 1].ml);
    // Before the prediction: the start and the two additions its text names.
    expect(curveUpTo(CURVE_TO.first).map((entry) => entry.ml)).toEqual([0, 1, 2]);
    // After it the flat stretch, and nothing of the jump.
    const flat = curveUpTo(CURVE_TO.flat);
    expect(flat[flat.length - 1].ml).toBe(lastCoarseMl());
    expect(Math.max(...flat.map((entry) => entry.pH))).toBeLessThan(jump.from.pH);
    // The fine steps carry it past the jump.
    const past = curveUpTo(CURVE_TO.jump).map((entry) => entry.ml);
    expect(past).toContain(jump.from.ml);
    expect(past).toContain(jump.to.ml);
    expect(curveUpTo(CURVE_TO.all)).toEqual(table);
  });

  it('fits the chart', () => {
    expect(CHART.maxMl).toBeGreaterThanOrEqual(CURVE_TO.all);
    expect(CHART.maxPH).toBe(14);
    expect(Math.max(...table.map((entry) => entry.pH))).toBeLessThan(CHART.maxPH);
    expect(CHART.xLabel).toBe('mL af NaOH');
    expect(CHART.yLabel).toBe('pH');
  });

  it('stands beside the group’s readings where a value is read off it', () => {
    expect(STRIP.caption).toBe('Úr töflu hópsins');
    expect(STRIPS.jafngildi.map((entry) => entry.ml)).toEqual([20, 20.5, 21, 21.5, 22, 22.5]);
    expect(STRIPS.jafngildi).toContainEqual(jump.from);
    expect(STRIPS.jafngildi).toContainEqual(jump.to);
    // The biggest rise in the rows shown is the jump itself.
    const rises = STRIPS.jafngildi.slice(1).map((entry, i) => entry.pH - STRIPS.jafngildi[i].pH);
    expect(Math.max(...rises)).toBeCloseTo(jump.to.pH - jump.from.pH, 9);
    expect(rises.filter((rise) => rise > 1)).toHaveLength(1);

    expect(STRIPS.pka.map((entry) => entry.ml)).toEqual([9, 10, 11, 12]);
    expect(STRIPS.pka).toContainEqual(half.from);
    expect(STRIPS.pka).toContainEqual(half.to);
    // No reading was taken at the half-way volume, so the value is read between two.
    expect(table.some((entry) => entry.ml === halfMl())).toBe(false);
    expect(half.from.ml).toBeLessThan(halfMl());
    expect(half.to.ml).toBeGreaterThan(halfMl());
    for (const row of [...STRIPS.jafngildi, ...STRIPS.pka]) expect(table).toContainEqual(row);
  });

  it('marks only volumes that are already on the screen', () => {
    expect(MARKS.half).toBe(halfMl());
    expect(MARKS.equivalence).toBe(equivalenceMl());
    expect(MARKS.half).toBeCloseTo(MARKS.equivalence / 2, 1);
  });

  it('is read out with how far it is drawn', () => {
    expect(curveLabel(CURVE_TO.first)).toContain('ná að 2,0 mL, þar sem pH er 3,77');
    expect(curveLabel(CURVE_TO.flat)).toContain('ná að 16,0 mL, þar sem pH er 5,22');
    expect(curveLabel(CURVE_TO.all)).toContain('ná að 26,5 mL');
    expect(curveLabel(0)).toContain('ná að 0,0 mL, þar sem pH er 2,90');
    expect(new Set(Object.values(CURVE_TO).map(curveLabel)).size).toBe(4);
    expect(() => curveLabel(-1)).toThrow();
  });
});

describe('judging a typed number', () => {
  it('marks six sums and two readings', () => {
    expect(KEYS).toEqual(['naoh', 'styrkur', 'notad', 'syra1', 'syra2', 'fravik']);
    expect(READ_KEYS).toEqual(['jafngildi', 'pka']);
    for (const key of KEYS) {
      expect(TARGETS[key].printed.text, key).toBe(
        RECORD.find((line) => line.key === items[AT[key]].line)!.value
      );
    }
  });

  it('takes the value worked without rounding on the way', () => {
    for (const key of KEYS) {
      expect(judgeField(key, typed(TARGETS[key].raw)), key).toEqual(RIGHT);
    }
    // The acid's concentrations worked from the unrounded NaOH concentration.
    const base = READINGS.weighedGrams / 40.0 / (WORKSHEET.flaskMl / 1000);
    expect(judgeField('syra1', typed((base * 21.35) / WORKSHEET.sampleMl))).toEqual(RIGHT);
    expect(judgeField('syra2', typed((base * 21.25) / WORKSHEET.sampleMl))).toEqual(RIGHT);
  });

  it('takes the value as the Mæliblað prints it, and with a figure more or less', () => {
    for (const key of KEYS) {
      expect(judgeField(key, TARGETS[key].printed.text).right, key).toBe(true);
    }
    for (const entry of ['1', '1,0', '1,00', '1.00', '1,000', '0,99']) {
      expect(judgeField('naoh', entry).right, entry).toBe(true);
    }
    for (const entry of ['0,102', '0,1020', '1,02e-1']) {
      expect(judgeField('styrkur', entry).right, entry).toBe(true);
    }
    for (const entry of ['21,35', '21,350', '21.35']) {
      expect(judgeField('notad', entry).right, entry).toBe(true);
    }
    for (const entry of ['0,0871', '0,08711', '0,0872']) {
      expect(judgeField('syra1', entry).right, entry).toBe(true);
    }
    for (const entry of ['0,0867', '0,08670', '0,0868']) {
      expect(judgeField('syra2', entry).right, entry).toBe(true);
    }
  });

  it('marks to the share its tolerance names, and no wider', () => {
    expect(TOLERANCE.grams).toBeLessThanOrEqual(0.02);
    expect(TOLERANCE.baseMolar).toBeLessThanOrEqual(0.005);
    expect(TOLERANCE.percent).toBeLessThanOrEqual(0.05);
    for (const entry of ['0,97', '1,03', '1,1']) {
      expect(judgeField('naoh', entry).right, entry).toBe(false);
    }
    for (const entry of ['0,101', '0,103', '0,100']) {
      expect(judgeField('styrkur', entry).right, entry).toBe(false);
    }
    // A búretta is read to 0,01 mL, so the difference of two readings is exact.
    for (const entry of ['21,34', '21,36', '21,3']) {
      expect(judgeField('notad', entry).right, entry).toBe(false);
    }
    for (const entry of ['0,0869', '0,0873']) {
      expect(judgeField('syra1', entry).right, entry).toBe(false);
    }
    for (const entry of ['0,0865', '0,0869']) {
      expect(judgeField('syra2', entry).right, entry).toBe(false);
    }
  });

  it('tells the two methods apart, to the last figure', () => {
    // They differ by less than half a percent, so the share marked to is under half of that.
    expect(TOLERANCE.acidMolar).toBeLessThan(deviationRaw() / 100 / 2);
    expect(judgeField('syra1', SHOWN.acidByMeter.text).right).toBe(false);
    const second = judgeField('syra2', SHOWN.acidByIndicator.text);
    expect(second.right).toBe(false);
    expect(second.ask).toBeUndefined();
    expect(second.hint).toContain('fyrri títruninni');
    expect(second.hint).not.toMatch(/\d/);
    // With its last figure dropped the two would read the same, so the figure is asked for.
    for (const key of ['syra1', 'syra2'] as const) {
      const verdict = judgeField(key, '0,087');
      expect(verdict, key).toEqual({ right: false, hint: TARGETS[key].coarse, ask: true });
      expect(verdict.hint).toContain('þremur markverðum stöfum');
      // Written to four decimals, the same number is a wrong last figure.
      expect(judgeField(key, '0,0870').right, key).toBe(false);
      expect(judgeField(key, '0,0870').ask, key).toBeUndefined();
      expect(judgeField(key, '0,0870').hint, key).toContain('þriðji markverði stafurinn');
    }
  });

  it('takes the percentage over either method, and as the Mæliblað prints it', () => {
    expect(judgeField('fravik', typed(deviationRaw()))).toEqual(RIGHT);
    expect(judgeField('fravik', typed(deviationOverIndicator()))).toEqual(RIGHT);
    for (const entry of ['0,5', '0,46', '0,47', '0,461', '0,5 %']) {
      expect(judgeField('fravik', entry).right, entry).toBe(true);
    }
    for (const entry of ['0,4', '0,6', '1', '5']) {
      expect(judgeField('fravik', entry).right, entry).toBe(false);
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

  it('names each slip it knows, and counts none of them as right', () => {
    let slips = 0;
    for (const key of KEYS) {
      for (const slip of TARGETS[key].slips) {
        if (isNearMiss(key, slip.value)) continue;
        slips += 1;
        expect(TARGETS[key].accepts(slip.value), `${key} ${slip.value}`).toBe(false);
        expect(judgeField(key, typed(slip.value)), `${key} ${slip.value}`).toEqual({
          right: false,
          hint: slip.text,
        });
      }
    }
    expect(slips).toBe(25);
  });

  it('keeps every slip apart from the others of its field', () => {
    for (const key of KEYS) {
      const { slips } = TARGETS[key];
      slips.forEach((slip, i) => {
        for (const other of slips.slice(i + 1)) {
          if (other.text === slip.text) continue;
          expect(
            Math.abs(slip.value - other.value) / Math.abs(other.value),
            `${key} ${slip.value} ${other.value}`
          ).toBeGreaterThan(0.01);
        }
      });
    }
  });

  it('never prints the answer in a slip’s hint, the general one or the ask for more figures', () => {
    for (const key of KEYS) {
      const { printed, slips, general, coarse } = TARGETS[key];
      for (const text of [...slips.map((slip) => slip.text), general, coarse]) {
        expect(text, key).not.toContain(printed.text);
        expect(text, key).not.toContain(items[AT[key]].answer);
      }
    }
  });

  it('sees the NaOH solution taken as the 0,10 M it was aimed at', () => {
    expect(judgeField('syra1', '0,0854').hint).toContain('Nákvæmur styrkur');
    expect(judgeField('syra2', '0,0850').hint).toContain('Nákvæmur styrkur');
    expect(judgeField('syra1', '0,0854').hint).not.toContain(SHOWN.baseMolar.text);
  });

  it('sees the búretta read as if it began at zero', () => {
    expect(judgeField('notad', SHOWN.end.text).hint).toContain('aflesturinn í lokin');
    expect(judgeField('notad', '22,35').hint).toContain('summa');
    expect(judgeField('syra1', '0,0891').hint).toContain('aflesturinn í lokin');
  });

  it('sees the mól given for grams or for a concentration, and volumes in mixed units', () => {
    expect(judgeField('naoh', '0,025').hint).toContain('mólin');
    expect(judgeField('naoh', '4').hint).toContain('heilum lítra');
    expect(judgeField('naoh', '1000').hint).toContain('í mL');
    expect(judgeField('styrkur', '0,0255').hint).toContain('mólin');
    expect(judgeField('styrkur', '4,08').hint).toContain('grömm í hverjum lítra');
    // The weighed mass has the same digits as the answer, and is named for what it is.
    expect(judgeField('styrkur', SHOWN.weighedGrams.text).hint).toContain('massinn á voginni');
    expect(judgeField('syra1', '0,002178').hint).toContain('mólin');
    expect(judgeField('syra1', '87,1').hint).toContain('í mL og hitt í L');
    expect(judgeField('syra1', '0,119').hint).toContain('rúmmáli NaOH-lausnarinnar');
  });

  it('sees a difference or a ratio given for a percentage', () => {
    expect(judgeField('fravik', '0,0004').hint).toContain('í M');
    expect(judgeField('fravik', '0,0046').hint).toContain('tugabrot');
    expect(judgeField('fravik', '99,5').hint).toContain('hlutfall af hinu');
    expect(judgeField('fravik', '100,5').hint).toContain('hlutfall af hinu');
  });

  it('sees a comma in the wrong place', () => {
    const wrongPlace = { right: false, hint: COMMA };
    expect(judgeField('naoh', '0,1')).toEqual(wrongPlace);
    expect(judgeField('naoh', '10')).toEqual(wrongPlace);
    expect(judgeField('styrkur', '0,0102')).toEqual(wrongPlace);
    expect(judgeField('styrkur', '10,2')).toEqual(wrongPlace);
    expect(judgeField('notad', '2,135')).toEqual(wrongPlace);
    expect(judgeField('notad', '213,5')).toEqual(wrongPlace);
    expect(judgeField('syra1', '0,871')).toEqual(wrongPlace);
    expect(judgeField('syra2', '0,00867')).toEqual(wrongPlace);
    expect(judgeField('fravik', '46')).toEqual(wrongPlace);
  });

  it('gives the general hint when it cannot say what went wrong', () => {
    for (const key of KEYS) {
      const off = TARGETS[key].raw * 1.61;
      expect(judgeField(key, typed(off)), key).toEqual({
        right: false,
        hint: TARGETS[key].general,
      });
    }
  });

  it('asks again, spending no try, for an entry it cannot read', () => {
    for (const key of [...KEYS, ...READ_KEYS]) {
      for (const entry of ['', 'abc', '0,0,19', 'átta']) {
        expect(judgeField(key, entry), `${key} "${entry}"`).toEqual({
          right: false,
          hint: UNREADABLE,
          ask: true,
        });
      }
    }
  });

  it('never marks a right value wrong for being rounded further', () => {
    const asked: string[] = [];
    for (const key of KEYS) {
      const { raw, printed, coarse } = TARGETS[key];
      for (let decimals = 0; decimals < printed.decimals; decimals += 1) {
        const value = rounded(raw, decimals);
        if (value === 0) continue;
        const entry = formatDecimal(value, decimals);
        const verdict = judgeField(key, entry);
        if (verdict.right) continue;
        asked.push(`${key} ${entry}`);
        expect(verdict, `${key} ${entry}`).toEqual({ right: false, hint: coarse, ask: true });
      }
    }
    expect(asked).toEqual([
      'styrkur 0,1',
      'styrkur 0,10',
      'notad 21',
      'notad 21,4',
      'syra1 0,1',
      'syra1 0,09',
      'syra1 0,087',
      'syra2 0,1',
      'syra2 0,09',
      'syra2 0,087',
    ]);
    // A whole gram is the mass itself, so it is right as it stands.
    expect(judgeField('naoh', '1')).toEqual(RIGHT);
  });

  it('judges a typed item by its field, and refuses a choice', () => {
    expect(judge(items[AT.naoh], { naoh: SHOWN.neededGrams.text })).toEqual(RIGHT);
    expect(judge(items[AT.naoh], {}).ask).toBe(true);
    expect(judge(items[AT.styrkur], { styrkur: '4,08' }).right).toBe(false);
    expect(judge(items[AT.jafngildi], { jafngildi: SHOWN.equivalence.text })).toEqual(RIGHT);
    expect(judge(items[AT.pka], { pka: '10,6' }).right).toBe(false);
    expect(() => judge(items[AT.upphaf], {})).toThrow();
    expect(() => judgeField('upphaf', '1')).toThrow();
  });
});

describe('judging a value read off the curve', () => {
  const jump = steepest();
  const half = aroundHalf();

  it('is right anywhere between the two readings that bracket it', () => {
    expect(READS.jafngildi.low).toBe(jump.from.ml);
    expect(READS.jafngildi.high).toBe(jump.to.ml);
    for (const entry of ['21', '21,0', '21,1', '21,25', '21,3', '21,35', '21,5']) {
      expect(judgeRead('jafngildi', entry), entry).toEqual(RIGHT);
    }
    expect(READS.pka.low).toBe(half.from.pH);
    expect(READS.pka.high).toBe(half.to.pH);
    for (const entry of ['4,69', '4,7', '4,72', '4,74', '4,75', '4,77']) {
      expect(judgeRead('pka', entry), entry).toEqual(RIGHT);
    }
  });

  it('records the middle of the stretch, which is itself right', () => {
    expect(SHOWN.equivalence.value).toBe((jump.from.ml + jump.to.ml) / 2);
    expect(judgeRead('jafngildi', SHOWN.equivalence.text)).toEqual(RIGHT);
    expect(SHOWN.pKa.value).toBeGreaterThan(half.from.pH);
    expect(SHOWN.pKa.value).toBeLessThan(half.to.pH);
    expect(judgeRead('pka', SHOWN.pKa.text)).toEqual(RIGHT);
    // The first titration's volume lies in the same stretch: the two methods agree.
    expect(judgeRead('jafngildi', SHOWN.used.text)).toEqual(RIGHT);
  });

  it('is wrong outside them, by the reading next door too', () => {
    for (const entry of ['20,5', '20,9', '21,6', '22', '16', '25']) {
      expect(judgeRead('jafngildi', entry), entry).toEqual({
        right: false,
        hint: READS.jafngildi.general,
      });
    }
    for (const entry of ['4,61', '4,68', '4,78', '4,85', '7']) {
      expect(judgeRead('pka', entry), entry).toEqual({ right: false, hint: READS.pka.general });
    }
  });

  it('rejects zero, double and half', () => {
    for (const key of READ_KEYS) {
      const { raw } = READS[key];
      for (const value of [0, 2 * raw, raw / 2, -raw]) {
        expect(judgeRead(key, typed(value)).right, `${key} ${value}`).toBe(false);
      }
    }
  });

  it('sees a value read off the other axis', () => {
    for (const entry of ['8,6', '7', '6,56', '10,59']) {
      const verdict = judgeRead('jafngildi', entry);
      expect(verdict, entry).toEqual({ right: false, hint: READS.jafngildi.otherAxis.text });
      expect(verdict.hint).toContain('lárétta ásnum');
    }
    for (const entry of ['10,6', '10', '11']) {
      const verdict = judgeRead('pka', entry);
      expect(verdict, entry).toEqual({ right: false, hint: READS.pka.otherAxis.text });
      expect(verdict.hint).toContain('lóðrétta ásnum');
    }
  });

  it('sees a comma in the wrong place', () => {
    const wrongPlace = { right: false, hint: COMMA };
    expect(judgeRead('jafngildi', '2,125')).toEqual(wrongPlace);
    expect(judgeRead('jafngildi', '212,5')).toEqual(wrongPlace);
    expect(judgeRead('pka', '47,4')).toEqual(wrongPlace);
    expect(judgeRead('pka', '0,474')).toEqual(wrongPlace);
  });

  it('never prints the value in a hint', () => {
    for (const key of READ_KEYS) {
      const { general, otherAxis } = READS[key];
      const value = key === 'jafngildi' ? SHOWN.equivalence.text : SHOWN.pKa.text;
      for (const text of [general, otherAxis.text]) {
        expect(text, key).not.toContain(value);
        expect(text, key).not.toMatch(/21,|4,7/);
      }
    }
  });
});
