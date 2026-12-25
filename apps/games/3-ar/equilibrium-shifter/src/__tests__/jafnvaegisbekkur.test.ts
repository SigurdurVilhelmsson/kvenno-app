/**
 * Jafnvægistilraunin: the numbers, the five glasses and the judging.
 *
 * The screen is the class lab Tilraun 2 (Jafnvægi í efnahvörfum). Its grams are
 * worked out from the worksheet's quantities and the class's table of atomic
 * masses, never stored, so these tests work each one out a second way. Which
 * way each glass goes is asked of the game's own function for the same system,
 * and a test holds the lab to it, so the lab and Æfingahamur cannot disagree
 * about one flask. The judging follows the rules every lab screen follows: a
 * value worked without rounding on the way is right, and so is the one the
 * Mæliblað prints; a known slip gets a hint that names it; a first verdict
 * never prints the answer; and an entry the screen cannot read is asked again
 * without spending a try.
 */
import { describe, expect, it } from 'vitest';

import { formatDecimal, formulaParts, molarMassOf } from '@shared/utils';
import { rounded } from '@shared/utils/labNumbers';

import { equilibria } from '../data/equilibria';
import {
  AT,
  COMMA,
  FACTS,
  items,
  JAFNVAEGISBEKKUR_TITLE,
  judge,
  judgeField,
  LABS,
  PICTURE,
  PREDICTIONS,
  rackLabel,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  RESULT_REST,
  SHADE_WORD,
  SHOWN,
  STEPS,
  TARGETS,
  TOLERANCE,
  UNREADABLE,
  type FieldKey,
  type ItemId,
} from '../data/jafnvaegisbekkur';
import {
  DECIMALS,
  EQUATION,
  forwardIsExothermic,
  GLASSES,
  ironGrams,
  ironGramsDry,
  ironGramsRaw,
  ironMoles,
  litres,
  molarMass,
  SALT,
  shiftOf,
  silverGrams,
  silverMoles,
  STRESS,
  system,
  thiocyanateGrams,
  thiocyanateGramsRaw,
  thiocyanateMoles,
  WATERS,
  WORKSHEET,
  type Change,
  type Shade,
} from '../engine/jafnvaegisbekkur';
import { calculateShift, isProduct, isReactant } from '../utils/le-chatelier';

const KEYS = Object.keys(TARGETS) as FieldKey[];
/** A number as a student types it, with a comma. */
const typed = (value: number): string => String(value).replace('.', ',');
/** Every sentence the run can show, joined. */
const everyText = (): string =>
  [
    ...items.flatMap((item) => [
      item.prompt,
      item.answer,
      ...(item.options ?? []).flatMap((option) => [option.text, option.look ?? '']),
      ...(item.fields ?? []).map((field) => field.label),
    ]),
    ...Object.values(LABS).flatMap((lab) => [lab.task, ...lab.actions, ...lab.status]),
    ...PREDICTIONS.flatMap((prediction) => [
      prediction.setup,
      prediction.question,
      prediction.seen,
      prediction.explanation,
      ...prediction.options.map((option) => option.label),
    ]),
    ...Object.values(FACTS).flatMap((sheet) => [
      sheet!.caption,
      ...sheet!.rows.flat(),
      sheet!.note,
    ]),
    ...RECORD.flatMap((line) => [line.label, line.value]),
    ...Object.values(PICTURE),
    RESULT_NOTE,
    RESULT_LINE,
    RESULT_REST,
  ]
    .filter((text): text is string => typeof text === 'string')
    .join(' ');

describe('the three solutions, worked out a second way', () => {
  it('takes each molar mass from the class’s table, to two decimals', () => {
    expect(molarMass.thiocyanate()).toBe(97.18);
    expect(molarMass.ironDry()).toBe(241.88);
    expect(molarMass.iron()).toBe(404.02);
    expect(molarMass.silver()).toBe(169.88);
    // The table's two-decimal masses and the shared four-figure ones agree to the cent or so.
    for (const formula of [SALT.thiocyanate, SALT.iron, SALT.ironWeighed, SALT.silver]) {
      expect(Math.abs(molarMassOf(formula) - rounded(molarMassOf(formula), 2))).toBeLessThan(0.01);
    }
    expect(Math.abs(molarMass.iron() - molarMassOf(SALT.ironWeighed))).toBeLessThan(0.05);
    expect(Math.abs(molarMass.thiocyanate() - molarMassOf(SALT.thiocyanate))).toBeLessThan(0.05);
  });

  it('weighs the iron salt as the jar holds it, with its nine waters', () => {
    const [salt, water] = formulaParts(SALT.ironWeighed);
    expect(salt.formula).toBe(SALT.iron);
    expect(water.formula).toBe(SALT.water);
    expect(WATERS).toBe(water.times);
    expect(WATERS).toBe(9);
    // The water is most of the difference between the jar's salt and the worksheet's formula.
    expect(molarMass.iron() - molarMass.ironDry()).toBeCloseTo(WATERS * 18.016, 1);
  });

  it('finds the mól of salt in 100 mL of each solution', () => {
    expect(litres()).toBe(0.1);
    expect(thiocyanateMoles()).toBe(0.0002);
    expect(ironMoles()).toBe(0.02);
    expect(silverMoles()).toBe(0.01);
  });

  it('finds the grams: 0,019 g of KSCN, as the worksheet’s sum comes out', () => {
    expect(thiocyanateGramsRaw()).toBeCloseTo(0.1 * 0.002 * 97.18, 12);
    expect(thiocyanateGrams()).toBe(0.019);
    expect(ironGramsRaw()).toBeCloseTo(0.1 * 0.2 * 404.02, 12);
    expect(ironGrams()).toBe(8.08);
    expect(silverGrams()).toBe(1.7);
    // Without the crystal water the iron salt's sum comes out at 4,84 g: the slip the screen names.
    expect(ironGramsDry()).toBeCloseTo(0.02 * 241.88, 12);
    expect(rounded(ironGramsDry(), 2)).toBe(4.84);
  });

  it('prints every value with the decimals of its line, and a comma', () => {
    expect(SHOWN.thiocyanateMolarMass.text).toBe('97,18');
    expect(SHOWN.ironMolarMass.text).toBe('404,02');
    expect(SHOWN.ironDryMolarMass.text).toBe('241,88');
    expect(SHOWN.silverMolarMass.text).toBe('169,88');
    expect(SHOWN.thiocyanateMoles.text).toBe('0,0002');
    expect(SHOWN.ironMoles.text).toBe('0,02');
    expect(SHOWN.silverMoles.text).toBe('0,01');
    expect(SHOWN.thiocyanateGrams.text).toBe('0,019');
    expect(SHOWN.ironGrams.text).toBe('8,08');
    expect(SHOWN.silverGrams.text).toBe('1,70');
    expect(SHOWN.thiocyanateGrams.text).toBe(
      formatDecimal(thiocyanateGrams(), DECIMALS.thiocyanateGrams)
    );
    for (const shown of Object.values(SHOWN)) expect(shown.text).not.toContain('.');
  });

  it('lets each worked answer be followed from the numbers it prints', () => {
    const kscn = items[AT.kscn].answer;
    for (const part of ['0,100 L', '0,002 M', '0,0002 mól', '97,18 g/mól', '0,019 g']) {
      expect(kscn, part).toContain(part);
    }
    // The ruling's one line: so little cannot be weighed, so a stronger solution is diluted.
    expect(kscn).toContain('þynnir');
    const jarn = items[AT.jarn].answer;
    for (const part of ['0,100 L', '0,2 M', '0,02 mól', '404,02 g/mól', '8,08 g']) {
      expect(jarn, part).toContain(part);
    }
    // The worksheet's third sum is not asked: it stands worked in the second one's answer.
    for (const part of ['0,1 M', SALT.silver, '0,01 mól', '169,88 g/mól', '1,70 g']) {
      expect(jarn, part).toContain(part);
    }
  });
});

describe('the five glasses', () => {
  const ORDER: Shade[] = ['litlaus', 'fol', 'ljos', 'vidmid', 'dokk'];
  const darkness = (shade: Shade) => ORDER.indexOf(shade);

  it('are the game’s own iron and thiocyanate system', () => {
    expect(system().equation).toBe(EQUATION.equilibrium);
    expect(equilibria.filter((entry) => entry.equation === EQUATION.equilibrium)).toHaveLength(1);
    for (const stress of Object.values(STRESS)) {
      if (!stress?.target) continue;
      expect(isReactant(stress.target, system()), stress.target).toBe(true);
      expect(isProduct(stress.target, system()), stress.target).toBe(false);
    }
  });

  it('go the way the game’s own function says, glass by glass', () => {
    expect(GLASSES.map((glass) => glass.number)).toEqual([1, 2, 3, 4, 5]);
    expect(GLASSES).toHaveLength(WORKSHEET.glasses);
    for (const glass of GLASSES) {
      const stress = STRESS[glass.change];
      const expected = stress ? calculateShift(system(), stress).direction : 'none';
      expect(glass.shift, `glas ${glass.number}`).toBe(expected);
      expect(shiftOf(glass.change)).toBe(expected);
    }
    expect(GLASSES.map((glass) => glass.shift)).toEqual(['none', 'right', 'right', 'left', 'left']);
  });

  it('does to each glass what the worksheet does to it', () => {
    const changes: Change[] = ['none', 'more-thiocyanate', 'more-iron', 'silver', 'heat'];
    expect(GLASSES.map((glass) => glass.change)).toEqual(changes);
    // The silver salt takes a reactant out; heating adds or removes nothing.
    expect(STRESS.silver).toEqual({ type: 'remove-reactant', target: 'SCN⁻' });
    expect(STRESS.heat).toEqual({ type: 'increase-temp', target: null });
    expect(STRESS.none).toBeNull();
  });

  it('shows more FeSCN²⁺ as a darker red and less as a paler one', () => {
    const reference = GLASSES[0].after;
    expect(reference).toBe('vidmid');
    for (const glass of GLASSES) {
      if (glass.shift === 'right') {
        expect(darkness(glass.after), `glas ${glass.number}`).toBeGreaterThan(darkness(reference));
      }
      if (glass.shift === 'left') {
        expect(darkness(glass.after), `glas ${glass.number}`).toBeLessThan(darkness(reference));
      }
    }
    // Only the silver salt leaves a solid, and it leaves the palest glass with colour.
    expect(GLASSES.filter((glass) => glass.precipitate).map((glass) => glass.number)).toEqual([4]);
    expect(darkness(GLASSES[3].after)).toBeLessThan(darkness(GLASSES[4].after));
    expect(darkness(GLASSES[3].after)).toBeGreaterThan(darkness('litlaus'));
  });

  it('reads the sign of ΔH off glass 5, and agrees with the game’s own entry', () => {
    expect(forwardIsExothermic()).toBe(true);
    expect(forwardIsExothermic()).toBe(system().thermodynamics.type === 'exothermic');
    expect(system().thermodynamics.deltaH).toBeLessThan(0);
    const vermi = items[AT.vermi].options!;
    expect(vermi.find((option) => option.correct)!.id).toBe('ut');
  });

  it('has a word for every shade, each different', () => {
    const words = ORDER.map((shade) => SHADE_WORD[shade]);
    expect(new Set(words).size).toBe(ORDER.length);
    expect(
      rackLabel(['vidmid', 'dokk', 'dokk', 'fol', 'ljos'], [false, false, false, true, false])
    ).toBe(
      'Fimm tilraunaglös hlið við hlið. Glas 1: rauðgul lausn. Glas 2: dökkrauð lausn. ' +
        'Glas 3: dökkrauð lausn. Glas 4: nær litlaus lausn með hvítu botnfalli. ' +
        'Glas 5: ljósgul lausn.'
    );
  });
});

describe('the run', () => {
  it('is eight items and four predictions', () => {
    expect(JAFNVAEGISBEKKUR_TITLE).toBe('Jafnvægistilraunin');
    expect(items).toHaveLength(8);
    expect(PREDICTIONS).toHaveLength(4);
    expect(STEPS).toBe(12);
    expect(new Set(items.map((item) => item.id)).size).toBe(8);
    expect(items.map((item) => item.id)).toEqual([
      'kscn',
      'jarn',
      'jonir',
      'raud',
      'q',
      'fall',
      'silfur',
      'vermi',
    ]);
  });

  it('writes each line of the Mæliblað once, from an item, an act or a prediction', () => {
    const lines = RECORD.map((line) => line.key);
    expect(new Set(lines).size).toBe(lines.length);
    for (const item of items) if (item.line) expect(lines, item.id).toContain(item.line);
    for (const prediction of PREDICTIONS) expect(lines, prediction.id).toContain(prediction.id);
    expect(lines).toEqual([
      'kscn',
      'jarn',
      'blanda',
      'glas1',
      'glas2',
      'glas3',
      'geymt',
      'glas4',
      'glas5',
    ]);
    // What a glass's line says is how the engine has the glass.
    for (const glass of GLASSES) {
      const line = RECORD.find((each) => each.key === `glas${glass.number}`)!;
      expect(line.value.toLowerCase(), line.key).toContain(SHADE_WORD[glass.after]);
      expect(line.value.includes('botnfall'), line.key).toBe(glass.precipitate);
    }
    expect(RECORD.find((line) => line.key === 'kscn')!.value).toBe(SHOWN.thiocyanateGrams.text);
    expect(RECORD.find((line) => line.key === 'jarn')!.value).toBe(SHOWN.ironGrams.text);
  });

  it('has one right option in each choice, and a way to look again where a second try exists', () => {
    for (const item of items) {
      if (!item.options) {
        expect(item.fields!.length, item.id).toBeGreaterThan(0);
        for (const field of item.fields!) expect(KEYS, item.id).toContain(field.key);
        continue;
      }
      expect(item.fields).toBeUndefined();
      expect(
        item.options.filter((option) => option.correct),
        item.id
      ).toHaveLength(1);
      expect(new Set(item.options.map((option) => option.id)).size).toBe(item.options.length);
      // A question with two options has one try, so nothing is said before the answer.
      if (item.options.length === 2) continue;
      for (const option of item.options.filter((each) => !each.correct)) {
        expect(option.look, `${item.id} ${option.id}`).toBeTruthy();
      }
    }
    expect(items.filter((item) => item.options?.length === 2).map((item) => item.id)).toEqual([
      'vermi',
    ]);
  });

  it('does not keep the right option in one place', () => {
    const places = items
      .filter((item) => item.options)
      .map((item) => item.options!.findIndex((option) => option.correct));
    expect(new Set(places).size).toBeGreaterThan(1);
    expect(places).toEqual([0, 1, 2, 1, 1, 0]);
  });

  it('never says the right option in what a wrong one is told to look at', () => {
    for (const item of items.filter((each) => each.options)) {
      const right = item.options!.find((option) => option.correct)!;
      for (const option of item.options!.filter((each) => !each.correct)) {
        if (!option.look) continue;
        expect(option.look, `${item.id} ${option.id}`).not.toContain(right.text);
        expect(option.look, `${item.id} ${option.id}`).not.toBe(item.answer);
      }
    }
    // The questions on the precipitate and on the colour never name the species asked for.
    for (const option of items[AT.fall].options!) expect(option.look ?? '').not.toContain('AgSCN');
    for (const option of items[AT.raud].options!) expect(option.look ?? '').not.toContain('FeSCN');
    for (const option of items[AT.q].options!) expect(option.look ?? '').not.toContain('Q < K');
  });

  it('does each set of acts once, before the question it leads to', () => {
    const used = items.flatMap((item) => (item.lab ? [item.lab] : []));
    expect(used).toEqual(['lausn', 'blanda', 'geymt']);
    expect(Object.keys(LABS)).toEqual(used);
    for (const lab of Object.values(LABS)) {
      expect(lab.actions.length).toBeGreaterThan(0);
      expect(lab.status).toHaveLength(lab.actions.length + 1);
      expect(lab.status[0]).toBeNull();
      for (const line of lab.status.slice(1)) expect(line).toBeTruthy();
    }
    // The worksheet's quantities are on the buttons.
    expect(LABS.blanda.actions[0]).toContain(`${WORKSHEET.ironDrops} dropum`);
    expect(LABS.geymt.actions[0]).toContain(`${WORKSHEET.silverDrops} dropum`);
    expect(LABS.lausn.actions[0]).toContain(`${WORKSHEET.volumeMl} mL`);
  });

  it('asks about each of glasses 2 to 5 before it is seen', () => {
    expect(PREDICTIONS.map((prediction) => prediction.id)).toEqual([
      'glas2',
      'glas3',
      'glas4',
      'glas5',
    ]);
    expect(PREDICTIONS.map((prediction) => prediction.before)).toEqual([
      AT.q,
      AT.q,
      AT.silfur,
      AT.vermi,
    ]);
    for (const prediction of PREDICTIONS) {
      const glass = GLASSES[Number(prediction.id.replace('glas', '')) - 1];
      expect(prediction.options.map((option) => option.id)).toContain(prediction.outcome);
      expect(prediction.outcome, prediction.id).toBe(
        glass.shift === 'right' ? 'dekkri' : 'ljosari'
      );
      expect(prediction.seen, prediction.id).toContain(SHADE_WORD[glass.after]);
      expect(prediction.seen.includes('botnfall'), prediction.id).toBe(glass.precipitate);
      // The setup and the question say what is done, never what is then seen.
      for (const text of [prediction.setup, prediction.question]) {
        expect(text, prediction.id).not.toMatch(/dökkn|dofn|dökkrauð|ljósgul|nær litlaus/);
      }
    }
    // The glass kept aside gets its silver salt before glass 4 does, so the precipitate is known.
    expect(AT.fall).toBeLessThan(PREDICTIONS[2].before);
  });

  it('says nothing of a glass before its prediction', () => {
    const before = (index: number) =>
      [
        ...items
          .slice(0, index)
          .flatMap((item) => [
            item.prompt,
            item.answer,
            ...(item.options ?? []).flatMap((option) => [option.text, option.look ?? '']),
            ...(item.lab ? [LABS[item.lab].task, ...LABS[item.lab].status] : []),
          ]),
        items[index].lab ? LABS[items[index].lab!].task : '',
      ].join(' ');
    PREDICTIONS.forEach((prediction, at) => {
      const earlier = [
        before(prediction.before),
        ...PREDICTIONS.slice(0, at).flatMap((each) => [each.seen, each.explanation]),
      ].join(' ');
      expect(earlier, prediction.id).not.toContain(`glasi ${prediction.id.replace('glas', '')}`);
    });
    // Nothing before glass 4 says that the red fades, and nothing before glass 5 speaks of heat.
    const toGlass4 = [before(AT.silfur), PREDICTIONS[0].explanation, PREDICTIONS[1].explanation];
    expect(toGlass4.join(' ')).not.toMatch(/dofn/);
    expect([before(AT.vermi)].join(' ')).not.toMatch(/hit(n|u)|vatnsbað/);
  });

  it('names each worksheet word once beside the governed one', () => {
    const text = everyText();
    expect(text.match(/kristallavatn/g)).toHaveLength(1);
    expect(text.match(/breyting á jafnvægisstöðu/g)).toHaveLength(1);
    expect(text).toContain('kristalvatni');
    expect(text).toContain('hliðrun jafnvægis');
    // A student reads `tilraun`, and the school's word for a salt that hardly dissolves.
    expect(text).not.toMatch(/bekk(ur|inn|num|jar)/i);
    expect(text).toContain('torleyst');
    expect(text).toContain('auðleyst');
  });

  it('gives a sheet of facts where a sum or the quotient is asked', () => {
    expect(Object.keys(FACTS)).toEqual(['kscn', 'jarn', 'q']);
    for (const sheet of Object.values(FACTS)) {
      expect(sheet!.rows.length).toBeGreaterThan(0);
      for (const [label, value] of sheet!.rows) {
        expect(label).toBeTruthy();
        expect(value).toBeTruthy();
      }
    }
    expect(FACTS.kscn!.rows.flat().join(' ')).toContain(`${SHOWN.thiocyanateMolarMass.text} g/mól`);
    expect(FACTS.jarn!.rows.flat().join(' ')).toContain(`${SHOWN.ironMolarMass.text} g/mól`);
    expect(FACTS.jarn!.rows.flat().join(' ')).toContain(SALT.ironWeighed);
    expect(FACTS.q!.rows.flat().join(' ')).toContain(EQUATION.quotient);
    for (const label of Object.values(PICTURE)) expect(label.length).toBeGreaterThan(10);
  });

  it('prints no answer beside the question that asks for it', () => {
    const beside = (id: ItemId) =>
      [items[AT[id]].prompt, ...(FACTS[id]?.rows.flat() ?? []), FACTS[id]?.note ?? ''].join(' ');
    expect(beside('kscn')).not.toContain(SHOWN.thiocyanateGrams.text);
    expect(beside('kscn')).not.toContain(SHOWN.thiocyanateMoles.text);
    expect(beside('jarn')).not.toContain(SHOWN.ironGrams.text);
    expect(beside('jarn')).not.toContain(`${SHOWN.ironMoles.text} mól`);
    // The dry salt's molar mass would invite the slip, so it is not on the sheet.
    expect(beside('jarn')).not.toContain(SHOWN.ironDryMolarMass.text);
    expect(beside('q')).not.toMatch(/Q [<>] K/);
    // The first sum's worked answer leaves the second one's number unsaid.
    expect(items[AT.kscn].answer).not.toContain(SHOWN.ironGrams.text);
  });

  it('writes every number with a comma, and mól as the unit', () => {
    const text = everyText();
    expect(text).not.toMatch(/\d\.\d/);
    expect(text).not.toMatch(/\bmol\b/);
    expect(text).not.toMatch(/H₃O⁺/);
  });

  it('closes on what the glasses showed and where the reasoning goes next', () => {
    expect(RESULT_NOTE).toContain('teljast ekki með');
    expect(RESULT_LINE).toContain('til hægri');
    expect(RESULT_LINE).toContain('til vinstri');
    expect(RESULT_REST).toContain('Æfingaham');
  });
});

describe('judging a typed number', () => {
  /** Each field worked from the shared four-figure atomic masses, nothing rounded on the way. */
  function unrounded(): Record<FieldKey, number> {
    const L = WORKSHEET.volumeMl / 1000;
    return {
      kscn: WORKSHEET.thiocyanateMolar * L * molarMassOf(SALT.thiocyanate),
      jarn: WORKSHEET.ironMolar * L * molarMassOf(SALT.ironWeighed),
    };
  }

  it('asks for the two sums the worksheet opens on', () => {
    expect(KEYS).toEqual(['kscn', 'jarn']);
    expect(items[AT.kscn].fields!.map((field) => field.key)).toEqual(['kscn']);
    expect(items[AT.jarn].fields!.map((field) => field.key)).toEqual(['jarn']);
    for (const item of [items[AT.kscn], items[AT.jarn]]) {
      for (const field of item.fields!) expect(field.unit).toBe('g');
    }
  });

  it('takes the value worked without rounding on the way', () => {
    const values = unrounded();
    for (const key of KEYS) {
      expect(judgeField(key, typed(values[key])), key).toEqual({ right: true, hint: '' });
      expect(judgeField(key, typed(TARGETS[key].raw)), key).toEqual({ right: true, hint: '' });
    }
  });

  it('takes the value as the Mæliblað prints it, and with a figure more', () => {
    for (const key of KEYS) {
      expect(judgeField(key, TARGETS[key].printed.text).right, key).toBe(true);
    }
    expect(judgeField('kscn', '0,019').right).toBe(true);
    expect(judgeField('kscn', '0,0194').right).toBe(true);
    expect(judgeField('kscn', '0,01944').right).toBe(true);
    expect(judgeField('kscn', '1,9e-2').right).toBe(true);
    expect(judgeField('jarn', '8,08').right).toBe(true);
    expect(judgeField('jarn', '8,080').right).toBe(true);
    expect(judgeField('jarn', '8,1').right).toBe(true);
    expect(judgeField('jarn', '8.08').right).toBe(true);
  });

  it('marks to the share its tolerance names, and no wider', () => {
    expect(TOLERANCE.grams).toBeLessThanOrEqual(0.02);
    expect(judgeField('kscn', '0,018').right).toBe(false);
    expect(judgeField('kscn', '0,020').right).toBe(false);
    expect(judgeField('kscn', '0,0199').right).toBe(false);
    expect(judgeField('jarn', '7,9').right).toBe(false);
    expect(judgeField('jarn', '8,3').right).toBe(false);
    expect(judgeField('jarn', '8,25').right).toBe(false);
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
    expect(slips).toBe(9);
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

  it('never prints the answer in a slip’s hint, the general one or the ask for more figures', () => {
    for (const key of KEYS) {
      const { printed, slips, general, coarse } = TARGETS[key];
      for (const text of [...slips.map((slip) => slip.text), general, coarse]) {
        expect(text, key).not.toContain(printed.text);
        expect(text, key).not.toMatch(/\d,\d/);
      }
    }
  });

  it('sees the crystal water left out of the iron salt’s molar mass', () => {
    const verdict = judgeField('jarn', '4,84');
    expect(verdict.right).toBe(false);
    expect(verdict.ask).toBeUndefined();
    expect(verdict.hint).toContain('án kristalvatnsins');
    expect(verdict.hint).toContain(SALT.ironWeighed);
    expect(verdict.hint).not.toContain(SHOWN.ironMolarMass.text);
  });

  it('sees the volume used in mL, the mól given for grams, and a whole litre', () => {
    expect(judgeField('kscn', '19,4').hint).toContain('í mL');
    expect(judgeField('jarn', '8080').hint).toContain('í mL');
    expect(judgeField('kscn', '0,0002').hint).toContain('mólin');
    expect(judgeField('jarn', '0,02').hint).toContain('mólin');
    expect(judgeField('kscn', '0,194').hint).toContain('heilum lítra');
    expect(judgeField('jarn', '80,8').hint).toContain('heilum lítra');
  });

  it('sees a comma in the wrong place', () => {
    expect(judgeField('kscn', '0,00194')).toEqual({ right: false, hint: COMMA });
    expect(judgeField('kscn', '1,944')).toEqual({ right: false, hint: COMMA });
    expect(judgeField('jarn', '0,808')).toEqual({ right: false, hint: COMMA });
    expect(judgeField('jarn', '808')).toEqual({ right: false, hint: COMMA });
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
    // One figure of 0,019 g says too little to mark: 0,02 is three percent off.
    expect(asked).toBe(1);
    expect(judgeField('kscn', '0,02')).toEqual({
      right: false,
      hint: TARGETS.kscn.coarse,
      ask: true,
    });
    // A whole 8 g is one percent from 8,08 g, inside the share the screen marks to.
    expect(judgeField('jarn', '8').right).toBe(true);
  });

  it('judges a typed item by its field, and refuses a choice', () => {
    expect(judge(items[AT.kscn], { kscn: SHOWN.thiocyanateGrams.text })).toEqual({
      right: true,
      hint: '',
    });
    expect(judge(items[AT.kscn], {}).ask).toBe(true);
    expect(judge(items[AT.jarn], { jarn: '4,84' }).right).toBe(false);
    expect(() => judge(items[AT.jonir], {})).toThrow();
  });
});
