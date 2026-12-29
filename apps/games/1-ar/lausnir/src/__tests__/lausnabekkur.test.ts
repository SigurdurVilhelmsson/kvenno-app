/**
 * Lausnatilraunin: the numbers and the judging.
 *
 * The worksheet gives two formulas, two volumes and two molarities per group.
 * Everything else the bench prints or accepts is worked out from them, and
 * these tests hold that: the answers follow from the worksheet's figures, a
 * printed sum adds up to the total beside it, a wrong number is never marked
 * right, and a first wrong verdict never prints the answer.
 */
import { describe, expect, it } from 'vitest';

import { molarMassOf, parseStudentNumber } from '@shared/utils';

import {
  anionShown,
  atomicMassRows,
  atomicMassShown,
  choiceReason,
  dilutedMText,
  EVEN_TOLERANCE,
  GRAM_TOLERANCE,
  gramsShown,
  itemsFor,
  judge,
  LABS,
  molarMassShown,
  MOLAR_TOLERANCE,
  molarSum,
  molesShown,
  PREDICTION,
  resultLine,
  SALTS,
  saltById,
  STEPS,
  stockMText,
  UNREADABLE,
  volumeShown,
  type BenchItem,
  type ItemId,
  type Printed,
} from '../data/lausnabekkur';
import {
  anionMolarity,
  anionsPerUnit,
  atomsOf,
  dilutedMoles,
  dryGrams,
  dryMolarMass,
  gramsNeeded,
  misreadings,
  molarMass,
  partsOf,
  SHEET_IDS,
  SHEETS,
  stockMoles,
  volumeTaken,
  waterMass,
  waterOnce,
  type SheetId,
} from '../utils/lausnabekkur';

const item = (id: SheetId, which: ItemId): BenchItem =>
  itemsFor(id).find((entry) => entry.id === which)!;
const TYPED: ItemId[] = ['molmassi', 'massi', 'rummal', 'jonir'];
const KEY: Record<string, string> = { molmassi: 'M', massi: 'm', rummal: 'V1', jonir: 'c' };

/** The right answer of a typed item, as the bench prints it. */
function printed(id: SheetId, which: ItemId): Printed {
  if (which === 'molmassi') return molarMassShown(id);
  if (which === 'massi') return gramsShown(id);
  if (which === 'rummal') return volumeShown(id);
  return anionShown(id);
}
const verdictOn = (id: SheetId, which: ItemId, entry: string) =>
  judge(id, item(id, which), { [KEY[which]]: entry });
const comma = (value: number) => String(value).replace('.', ',');

/** Works out a printed sum: terms joined by " + ", factors by " × ", brackets first. */
function worked(sum: string): number {
  const flat = sum.replace(/\(([^()]*)\)/g, (_, inner: string) => String(worked(inner)));
  return flat
    .split(' + ')
    .map((term) => term.split(' × ').map(parseStudentNumber))
    .reduce((total, factors) => total + factors.reduce((product, n) => product * n, 1), 0);
}

/** A number standing alone in a sentence, not as part of a longer one. */
const mentions = (text: string, number: string) =>
  new RegExp(`(?<![\\d,])${number.replace(',', '[,.]')}(?![\\d,])`).test(text);

describe('the worksheets', () => {
  it('are the two the class is handed: CuCl₂ to 0,01 M and Fe(NO₃)₃ to 0,008 M', () => {
    expect(SHEET_IDS).toEqual(['a', 'b']);
    expect(SALTS.map((salt) => [salt.letter, salt.formula, salt.name])).toEqual([
      ['A', 'CuCl₂', 'kopar(II)klóríð'],
      ['B', 'Fe(NO₃)₃', 'járn(III)nítrat'],
    ]);
    for (const id of SHEET_IDS) {
      expect(SHEETS[id].stockMl).toBe(100);
      expect(stockMText(id)).toBe('0,1');
      expect(SHEETS[id].dilutedMl).toBe(250);
    }
    expect(dilutedMText('a')).toBe('0,01');
    expect(dilutedMText('b')).toBe('0,008');
  });

  it('weighs the salts as the jars hold them, with their crystal water (Siggi, 2026-12-23)', () => {
    expect(SALTS.map((salt) => salt.weighed)).toEqual(['CuCl₂·2H₂O', 'Fe(NO₃)₃·9H₂O']);
    for (const id of SHEET_IDS) {
      const [salt, water] = partsOf(id);
      // The worksheet's formula, once, and then the water.
      expect(partsOf(id)).toHaveLength(2);
      expect([salt.formula, salt.times]).toEqual([SHEETS[id].formula, 1]);
      expect(water.formula).toBe('H₂O');
      expect(molarMass(id)).toBeCloseTo(dryMolarMass(id) + waterMass(id), 2);
      expect(waterMass(id)).toBeCloseTo(water.times * waterOnce(id), 9);
    }
    expect(partsOf('a')[1].times).toBe(2);
    expect(partsOf('b')[1].times).toBe(9);
    expect(waterOnce('a')).toBeCloseTo(18.016, 9);
  });

  it('names each salt’s anion in the forms the sentences need', () => {
    expect(saltById('a').ion).toEqual({
      symbol: 'Cl⁻',
      one: 'klóríðjón',
      many: 'klóríðjónir',
      manyGenitive: 'klóríðjóna',
    });
    expect(saltById('b').ion).toEqual({
      symbol: 'NO₃⁻',
      one: 'nítratjón',
      many: 'nítratjónir',
      manyGenitive: 'nítratjóna',
    });
  });
});

describe('the numbers follow from the worksheet', () => {
  it('sums a molar mass from the atomic masses as the class’s table prints them', () => {
    // An element is listed once, though oxygen is in the nitrate and in the water.
    expect(atomicMassRows('a')).toEqual([
      { symbol: 'Cu', text: '63,55' },
      { symbol: 'Cl', text: '35,45' },
      { symbol: 'H', text: '1,008' },
      { symbol: 'O', text: '16,00' },
    ]);
    expect(atomicMassRows('b')).toEqual([
      { symbol: 'Fe', text: '55,85' },
      { symbol: 'N', text: '14,01' },
      { symbol: 'O', text: '16,00' },
      { symbol: 'H', text: '1,008' },
    ]);
    expect(molarSum('a')).toBe('63,55 + 2 × 35,45 + 2 × (2 × 1,008 + 16,00)');
    expect(molarSum('b')).toBe('55,85 + 3 × 14,01 + 9 × 16,00 + 9 × (2 × 1,008 + 16,00)');
    expect(molarMassShown('a').text).toBe('170,48');
    expect(molarMassShown('b').text).toBe('404,02');
    // Without the water: the masses a group gets from the worksheet's formula alone.
    expect(dryMolarMass('a')).toBeCloseTo(134.45, 9);
    expect(dryMolarMass('b')).toBeCloseTo(241.88, 9);
  });

  it.each(SHEET_IDS)('prints a sum that adds up to the total beside it (%s)', (id) => {
    // To the two decimals the total is printed with: hydrogen's mass has three.
    expect(worked(molarSum(id))).toBeCloseTo(molarMassShown(id).value, 2);
    expect(Math.abs(worked(molarSum(id)) - molarMass(id))).toBeLessThan(0.005);
    // Every atom of the salt has a term, the water has one, and each atomic mass is in the sum.
    const outside = molarSum(id).replace(/\([^()]*\)/g, 'vatn');
    expect(outside.split(' + ')).toHaveLength(atomsOf(id).length + 1);
    for (const part of partsOf(id)) {
      for (const atom of part.atoms) expect(molarSum(id)).toContain(atomicMassShown(atom.mass));
    }
  });

  it.each(SHEET_IDS)('stays within 0,02 %% of the mass the shared table gives (%s)', (id) => {
    const shared = molarMassOf(SHEETS[id].weighed);
    expect(Math.abs(molarMass(id) - shared) / shared).toBeLessThan(0.0002);
    const dry = molarMassOf(SHEETS[id].formula);
    expect(Math.abs(dryMolarMass(id) - dry) / dry).toBeLessThan(0.0002);
  });

  it('weighs out 0,010 mól of the salt for lausn 1', () => {
    for (const id of SHEET_IDS) {
      expect(stockMoles(id)).toBeCloseTo(0.01, 12);
      expect(molesShown(id).text).toBe('0,010');
      expect(gramsNeeded(id)).toBeCloseTo(stockMoles(id) * molarMass(id), 12);
      expect(dryGrams(id)).toBeCloseTo(stockMoles(id) * dryMolarMass(id), 12);
    }
    expect(gramsShown('a').text).toBe('1,70');
    expect(gramsShown('b').text).toBe('4,04');
  });

  it('takes the volume of lausn 1 that carries all the salt of lausn 2', () => {
    expect(volumeShown('a').text).toBe('25');
    expect(volumeShown('b').text).toBe('20');
    for (const id of SHEET_IDS) {
      const { stockM, dilutedM, dilutedMl, stockMl } = SHEETS[id];
      // M₁ × V₁ = M₂ × V₂, and no more is taken than lausn 1 holds.
      expect(stockM * volumeTaken(id)).toBeCloseTo(dilutedM * dilutedMl, 12);
      expect(dilutedMoles(id)).toBeCloseTo((dilutedM * dilutedMl) / 1000, 12);
      expect(volumeTaken(id)).toBeLessThan(stockMl);
    }
  });

  it('counts the anions of a formula unit from the formula', () => {
    expect(anionsPerUnit('a')).toBe(2);
    expect(anionsPerUnit('b')).toBe(3);
    expect(anionMolarity('a')).toBeCloseTo(0.02, 12);
    expect(anionMolarity('b')).toBeCloseTo(0.024, 12);
    expect(anionShown('a').text).toBe('0,02');
    expect(anionShown('b').text).toBe('0,024');
  });

  it('weighs each misreading of a formula by the same sum, and none comes out right', () => {
    expect(misreadings('a')).toEqual({ once: 99, brackets: [] });
    const b = misreadings('b');
    expect(b.once).toBe(85.86);
    // The bracket's number ignored, given to the last element inside, to the first.
    expect(b.brackets).toEqual([117.86, 213.86, 145.88]);
    for (const id of SHEET_IDS) {
      const { once, brackets } = misreadings(id);
      // Each is a slip in the salt's own part: with all the water added it is still far off.
      for (const misread of [once, ...brackets]) {
        const whole = misread + waterMass(id);
        expect(Math.abs(whole - molarMass(id)) / molarMass(id)).toBeGreaterThan(0.05);
      }
    }
  });
});

describe('the run', () => {
  it.each(SHEET_IDS)('is eight items and one prediction, in the lab’s order (%s)', (id) => {
    expect(itemsFor(id).map((entry) => entry.id)).toEqual([
      'molmassi',
      'massi',
      'strikid',
      'vatnid',
      'rummal',
      'taeki',
      'jonir',
      'yfir',
    ]);
    expect(STEPS).toBe(9);
    expect(itemsFor(id)[PREDICTION.before].id).toBe('rummal');
    expect(itemsFor(id).map((entry) => entry.part)).toEqual([1, 1, 1, 1, 2, 2, 2, 2]);
  });

  it.each(SHEET_IDS)('is typed or chosen, never both, with one right option (%s)', (id) => {
    for (const entry of itemsFor(id)) {
      expect(Boolean(entry.fields) !== Boolean(entry.options)).toBe(true);
      if (entry.options) {
        expect(entry.options.filter((option) => option.correct)).toHaveLength(1);
        expect(new Set(entry.options.map((option) => option.id)).size).toBe(entry.options.length);
      }
    }
    expect(TYPED).toEqual(
      itemsFor(id)
        .filter((entry) => entry.fields)
        .map((entry) => entry.id)
    );
  });

  it('does the lab’s acts before the two questions that ask what the hands did', () => {
    expect(item('a', 'strikid').lab).toBe('lausn1');
    expect(item('a', 'jonir').lab).toBe('lausn2');
    for (const id of SHEET_IDS) {
      for (const lab of Object.values(LABS)) {
        // A line before any act, and one after each.
        expect(lab.status(id)).toHaveLength(lab.actions.length + 1);
      }
      expect(LABS.lausn1.status(id)[1]).toContain(`${gramsShown(id).text} g`);
      expect(LABS.lausn2.status(id)[1]).toContain(`${volumeShown(id).text} mL`);
    }
  });

  it.each(SHEET_IDS)('asks nothing that an earlier line has already answered (%s)', (id) => {
    const taken = volumeShown(id).text;
    // The prediction comes before the volume is worked out, and names none.
    const said = [
      PREDICTION.setup(id),
      PREDICTION.question,
      PREDICTION.explanation,
      ...PREDICTION.options.map((option) => option.label),
    ].join(' ');
    expect(mentions(said, taken)).toBe(false);
    // Up to the item that asks for it, no prompt gives the mass, and none the molar mass.
    const prompts = itemsFor(id).map((entry) => entry.prompt);
    expect(prompts.slice(0, 2).some((text) => mentions(text, gramsShown(id).text))).toBe(false);
    expect(prompts.some((text) => mentions(text, molarMassShown(id).text))).toBe(false);
    expect(prompts.slice(0, 5).some((text) => mentions(text, taken))).toBe(false);
    expect(prompts.some((text) => mentions(text, anionShown(id).text))).toBe(false);
    // The first lab's task is said before its answers are in, and gives neither.
    expect(mentions(LABS.lausn1.task(id), gramsShown(id).text)).toBe(false);
  });

  it('says on the result what the group made', () => {
    expect(resultLine('a')).toBe(
      'Hópurinn bjó til 100 mL af 0,1 M CuCl₂(aq) úr 1,70 g af CuCl₂·2H₂O og þynnti 25 mL af lausninni upp í 250 mL, svo úr varð 0,01 M lausn.'
    );
    expect(resultLine('b')).toContain('úr 4,04 g af Fe(NO₃)₃·9H₂O og þynnti 20 mL');
  });

  it('says that the jar holds the hydrate, and that a mól of it gives a mól of the salt', () => {
    expect(item('a', 'molmassi').prompt).toBe(
      'Lausn 1 á að vera 100 mL af 0,1 M CuCl₂(aq). Saltið í krukkunni er með kristalvatni: CuCl₂·2H₂O. Hver er mólmassi þess?'
    );
    expect(item('a', 'molmassi').answer).toBe(
      'M(CuCl₂·2H₂O) = 63,55 + 2 × 35,45 + 2 × (2 × 1,008 + 16,00) = 170,48 g/mól. Kristalvatnið er vigtað með saltinu og telst því með.'
    );
    expect(item('b', 'massi').prompt).toBe(
      'Hvað þarf að vigta mörg grömm af Fe(NO₃)₃·9H₂O í 100 mL flöskuna?'
    );
    expect(item('b', 'massi').answer).toBe(
      'n = 0,1 mól/L × 0,100 L = 0,010 mól og m = 0,010 mól × 404,02 g/mól = 4,04 g. Í hverju móli af Fe(NO₃)₃·9H₂O er eitt mól af Fe(NO₃)₃, svo lausnin verður 0,1 M Fe(NO₃)₃(aq).'
    );
    for (const id of SHEET_IDS) {
      const { weighed } = saltById(id);
      expect(item(id, 'molmassi').fields![0].label).toBe(`Mólmassi ${weighed}`);
      expect(item(id, 'massi').fields![0].label).toBe(`Massi ${weighed}`);
      expect(LABS.lausn1.status(id)[1]).toBe(`Vogin sýnir ${gramsShown(id).text} g af ${weighed}.`);
      // The solution is still the worksheet's: the water of the crystals joins the solvent.
      expect(LABS.lausn1.task(id)).not.toContain('H₂O');
      for (const later of itemsFor(id).slice(2)) expect(later.prompt).not.toContain('·');
    }
  });
});

describe('a typed answer', () => {
  const cases = SHEET_IDS.flatMap((id) => TYPED.map((which) => [id, which] as const));

  it.each(cases)('is right as the bench prints it (%s, %s)', (id, which) => {
    expect(verdictOn(id, which, printed(id, which).text)).toEqual({ right: true, hint: '' });
    // A full stop for the comma is read as well.
    expect(verdictOn(id, which, printed(id, which).text.replace(',', '.')).right).toBe(true);
  });

  it.each(cases)('is never right at zero, double or half (%s, %s)', (id, which) => {
    const { value } = printed(id, which);
    for (const wrong of [0, value * 2, value / 2, -value, value * 10, value / 10]) {
      const verdict = verdictOn(id, which, comma(Number(wrong.toPrecision(8))));
      expect(verdict.right).toBe(false);
      expect(verdict.hint).not.toBe('');
    }
  });

  it.each(cases)('is asked for again when it is no number (%s, %s)', (id, which) => {
    for (const entry of ['', '   ', 'abc', 'tuttugu', '1,2,3']) {
      expect(verdictOn(id, which, entry)).toEqual({ right: false, hint: UNREADABLE, ask: true });
    }
  });

  it.each(cases)('gets a hint that does not print the answer (%s, %s)', (id, which) => {
    const { value, text } = printed(id, which);
    const tries = [0, value * 2, value / 2, value * 10, value / 10, value / 100, value / 1000];
    const others = [molarMass(id), SHEETS[id].stockM, SHEETS[id].dilutedM, SHEETS[id].dilutedMl];
    for (const wrong of [...tries, ...others]) {
      const verdict = verdictOn(id, which, comma(Number(wrong.toPrecision(8))));
      if (verdict.right) continue;
      expect(mentions(verdict.hint, text)).toBe(false);
    }
  });

  it('takes a molar mass summed from masses to three decimals or to one', () => {
    // Fe 55,845 + 3 × 14,007 + 9 × 15,999 + 9 × 18,015, and 55,8 + 3 × 14,0 + 9 × 16,0 + 9 × 18,0.
    expect(verdictOn('b', 'molmassi', '403,992').right).toBe(true);
    expect(verdictOn('b', 'molmassi', '403,99').right).toBe(true);
    expect(verdictOn('b', 'molmassi', '403,8').right).toBe(true);
    // The value a bottle's label gives, and the whole number: 0,005 % off.
    expect(verdictOn('b', 'molmassi', '404,00').right).toBe(true);
    expect(verdictOn('b', 'molmassi', '404').right).toBe(true);
    // Cu 63,546 + 2 × 35,45 + 2 × 18,015, and 63,5 + 2 × 35,5 + 2 × 18,0.
    expect(verdictOn('a', 'molmassi', '170,476').right).toBe(true);
    expect(verdictOn('a', 'molmassi', '170,5').right).toBe(true);
    expect(MOLAR_TOLERANCE).toBeLessThan(0.005);
  });

  it('names a formula read wrong, by what was left out', () => {
    // CuCl₂ with the small number left out, and with it given to the copper: 99,00 and 162,55,
    // each with the two waters (36,032) added.
    expect(verdictOn('a', 'molmassi', '135,03').hint).toBe(
      'Litla talan á eftir Cl í CuCl₂·2H₂O segir hve mörg Cl-atómin eru. Teldu atómmassa Cl jafn oft.'
    );
    expect(verdictOn('a', 'molmassi', '198,58').hint).toBe(
      'Litla talan á eftir Cl í CuCl₂·2H₂O á við frumefnið sem stendur næst á undan henni, Cl.'
    );
    // Fe(NO₃)₃ with the bracket not multiplied through, three ways (117,86, 213,86 and 145,88),
    // each with the nine waters (162,144) added.
    for (const misread of ['280,00', '376,00', '308,02']) {
      expect(verdictOn('b', 'molmassi', misread).hint).toBe(
        'Talan utan við svigann í Fe(NO₃)₃·9H₂O margfaldar allt sem stendur innan hans. Hve mörg atóm af hverju frumefni eru þá í sviganum?'
      );
    }
    // Every small number left out: 85,86 with the water.
    expect(verdictOn('b', 'molmassi', '248,00').hint).toContain(
      'Litlu tölurnar í Fe(NO₃)₃·9H₂O segja hve mörg atóm eru af hverju frumefni'
    );
    // Anything else gets the method.
    expect(verdictOn('b', 'molmassi', '300').hint).toBe(
      'Mólmassi Fe(NO₃)₃·9H₂O er summa atómmassa allra atómanna í formúlunni. Teldu hvert atóm jafn oft og formúlan segir.'
    );
  });

  it('names the crystal water where it was left out or counted once', () => {
    // The worksheet's formula alone, to two decimals, to one and as a whole number.
    for (const dry of ['134,45', '134,5', '134', '135']) {
      expect(verdictOn('a', 'molmassi', dry)).toEqual({
        right: false,
        hint: 'Þetta er mólmassi CuCl₂ án kristalvatnsins. Saltið er vigtað sem CuCl₂·2H₂O, svo vatnssameindirnar teljast með.',
      });
    }
    for (const dry of ['241,88', '241,86', '241,9', '242']) {
      expect(verdictOn('b', 'molmassi', dry).hint).toBe(
        'Þetta er mólmassi Fe(NO₃)₃ án kristalvatnsins. Saltið er vigtað sem Fe(NO₃)₃·9H₂O, svo vatnssameindirnar teljast með.'
      );
    }
    // One water where the formula says two, or nine: 134,45 + 18,016 and 241,88 + 18,016.
    expect(verdictOn('a', 'molmassi', '152,47').hint).toBe(
      'Talan 2 framan við H₂O segir að vatnssameindirnar séu 2. Teldu mólmassa vatns jafn oft.'
    );
    expect(verdictOn('b', 'molmassi', '259,90').hint).toBe(
      'Talan 9 framan við H₂O segir að vatnssameindirnar séu 9. Teldu mólmassa vatns jafn oft.'
    );
    // The mass weighed for the dry salt would make the solution too weak: it is named as well.
    expect(verdictOn('a', 'massi', '1,34').hint).toBe(
      'Þetta er massi CuCl₂ án kristalvatnsins. Saltið er vigtað sem CuCl₂·2H₂O: notaðu mólmassa þess af mæliblaðinu.'
    );
    expect(verdictOn('b', 'massi', '2,42').hint).toBe(
      'Þetta er massi Fe(NO₃)₃ án kristalvatnsins. Saltið er vigtað sem Fe(NO₃)₃·9H₂O: notaðu mólmassa þess af mæliblaðinu.'
    );
    // No hint gives the number it asks for.
    for (const id of SHEET_IDS) {
      for (const entry of [comma(dryMolarMass(id)), comma(dryMolarMass(id) + waterOnce(id))]) {
        const { hint } = verdictOn(id, 'molmassi', entry);
        expect(mentions(hint, molarMassShown(id).text)).toBe(false);
        expect(hint).not.toMatch(/18[,.]0/);
      }
      expect(mentions(verdictOn(id, 'massi', comma(dryGrams(id))).hint, gramsShown(id).text)).toBe(
        false
      );
    }
  });

  it('asks again for a molar mass rounded too far to mark', () => {
    // 170 rounds from 170,48 and is 0,28 % off: neither right nor a wrong method.
    expect(verdictOn('a', 'molmassi', '170')).toMatchObject({ right: false, ask: true });
    expect(verdictOn('a', 'molmassi', '170').hint).toContain('tveimur aukastöfum');
    // 171 does not round from it.
    expect(verdictOn('a', 'molmassi', '171').ask).toBeUndefined();
    expect(verdictOn('a', 'molmassi', '171').right).toBe(false);
  });

  it('takes a mass worked from a rounded molar mass, and asks again for one rounded too far', () => {
    // 0,010 mól × 170,5 g/mól and × 404 g/mól, and 1,7 is 1,70.
    expect(verdictOn('a', 'massi', '1,705').right).toBe(true);
    expect(verdictOn('a', 'massi', '1,71').right).toBe(true);
    expect(verdictOn('a', 'massi', '1,7').right).toBe(true);
    expect(verdictOn('b', 'massi', '4,040').right).toBe(true);
    expect(verdictOn('a', 'massi', '2')).toMatchObject({ right: false, ask: true });
    expect(verdictOn('b', 'massi', '4,0')).toMatchObject({ right: false, ask: true });
    expect(verdictOn('b', 'massi', '4')).toMatchObject({ right: false, ask: true });
    expect(verdictOn('a', 'massi', '1,8').ask).toBeUndefined();
    expect(verdictOn('b', 'massi', '4,1').ask).toBeUndefined();
    expect(GRAM_TOLERANCE).toBeLessThanOrEqual(0.005);
  });

  it('names the mass of a whole mól and a comma out of place', () => {
    for (const id of SHEET_IDS) {
      expect(verdictOn(id, 'massi', molarMassShown(id).text).hint).toContain(
        'Þetta er massi eins móls'
      );
      expect(verdictOn(id, 'massi', comma(molarMassShown(id).value / 10)).hint).toContain(
        'Mundu að 100 mL eru 0,100 L'
      );
      expect(verdictOn(id, 'massi', '7').hint).toContain('n = M × V');
    }
  });

  it('names each wrong way to the volume', () => {
    // Litres for mL; the two molarities the wrong way round; lausn 1's volume for V₂.
    expect(verdictOn('a', 'rummal', '0,025').hint).toContain('Þetta er rúmmálið í lítrum');
    expect(verdictOn('b', 'rummal', '0,02').hint).toContain('Þetta er rúmmálið í lítrum');
    expect(verdictOn('a', 'rummal', '2500').hint).toContain('Þetta er meira en öll lausn 2');
    expect(verdictOn('b', 'rummal', '3125').hint).toContain('Þetta er meira en öll lausn 2');
    expect(verdictOn('a', 'rummal', '10').hint).toContain('V₂ er rúmmál lausnarinnar');
    expect(verdictOn('b', 'rummal', '8').hint).toContain('V₂ er rúmmál lausnarinnar');
    expect(verdictOn('a', 'rummal', '2,5').hint).toContain('komman er ekki á réttum stað');
    expect(verdictOn('b', 'rummal', '30').hint).toContain('M₁ × V₁ = M₂ × V₂');
    expect(EVEN_TOLERANCE).toBeLessThanOrEqual(0.005);
  });

  it('names each wrong way to the ion’s molarity', () => {
    // The salt's own molarity; divided where it should be multiplied; lausn 1's values.
    expect(verdictOn('a', 'jonir', '0,01').hint).toContain('Hve margar klóríðjónir gefur');
    expect(verdictOn('b', 'jonir', '0,008').hint).toContain('Hve margar nítratjónir gefur');
    expect(verdictOn('a', 'jonir', '0,005').hint).toContain('fleiri en eina klóríðjón');
    expect(verdictOn('b', 'jonir', '0,00267').hint).toContain('fleiri en eina nítratjón');
    expect(verdictOn('a', 'jonir', '0,2').hint).toContain('Þetta á við lausn 1');
    expect(verdictOn('b', 'jonir', '0,3').hint).toContain('Þetta á við lausn 1');
    expect(verdictOn('b', 'jonir', '0,1').hint).toContain('Þetta á við lausn 1');
    expect(verdictOn('b', 'jonir', '0,24').hint).toContain('komman er ekki á réttum stað');
    expect(verdictOn('b', 'jonir', '0,05').hint).toContain('Finndu fyrst mólstyrk saltsins');
    // 0,02 rounds from 0,024: asked for again with three decimals, and no try is used.
    expect(verdictOn('b', 'jonir', '0,02')).toMatchObject({ right: false, ask: true });
    expect(verdictOn('b', 'jonir', '0,02').hint).toContain('þremur aukastöfum');
  });
});

describe('a choice', () => {
  it.each(SHEET_IDS)('gets something to look at first, and the answer only then (%s)', (id) => {
    for (const entry of itemsFor(id).filter((candidate) => candidate.options)) {
      const right = entry.options!.find((option) => option.correct)!;
      expect(choiceReason(entry, right.id, false)).toBe(entry.answer);
      for (const option of entry.options!.filter((candidate) => !candidate.correct)) {
        const look = choiceReason(entry, option.id, false);
        expect(look).not.toBe('');
        expect(look).not.toBe(entry.answer);
        // What to look at is not the right option said again.
        expect(look).not.toContain(right.text);
        expect(choiceReason(entry, option.id, true)).toBe(entry.answer);
      }
    }
  });

  it('draws the three places of the surface, in the order below, at and above the mark', () => {
    expect(item('a', 'strikid').options!.map((option) => option.surface)).toEqual([
      'undir',
      'a',
      'yfir',
    ]);
    expect(item('a', 'strikid').options!.find((option) => option.correct)!.surface).toBe('a');
  });

  it('offers as tools only what the worksheet lists', () => {
    expect(item('b', 'taeki').options!.map((option) => option.text)).toEqual([
      'Bikarglas',
      'Dropateljari',
      'Pípetta með belg',
      '100 mL mæliflaska',
    ]);
  });
});
