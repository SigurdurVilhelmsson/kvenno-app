import { describe, expect, it } from 'vitest';

import { formatScientific } from '@shared/utils';

import { AVOGADRO, COMPOUNDS } from '../data/compounds';
import { getElementBySymbol } from '../data/elements';
import {
  EQUAL_COUNT,
  EQUAL_MASS,
  KANNA_PREDICTIONS,
  KANNA_SUMMARY,
  MOLES_TO_WEIGH,
  ONE_MOLE,
  SCALE_MAX_G,
  SCALE_SUBSTANCES,
  SHOP,
  TRIES_BEFORE_NUDGE,
  countRow,
  molesIn,
  molesOf,
  moreAtoms,
  particleLine,
  readsOneMole,
  scaleMoles,
  shownCount,
  shownMoles,
  statusFor,
  weighed,
  type ScaleSubstance,
} from '../data/kanna';

/**
 * Kanna's numbers. Every right answer is worked out by the data file from the
 * shop's two weighings and the game's own table of elements; these tests work
 * each one out a second way and hold the wording to it, so a step cannot print
 * an answer its own picture contradicts.
 */

const step = (id: string) => KANNA_PREDICTIONS.find((p) => p.id === id)!;
const label = (id: string, option: string) => step(id).options.find((o) => o.id === option)!.label;

describe('the four predictions', () => {
  it('each name an outcome that is one of their options, and no two options read alike', () => {
    expect(KANNA_PREDICTIONS.map((p) => p.id)).toEqual([
      'skrufur',
      'raer',
      'jafn-morg',
      'jafn-thungt',
    ]);
    for (const prediction of KANNA_PREDICTIONS) {
      const ids = prediction.options.map((o) => o.id);
      expect(ids, prediction.id).toContain(prediction.outcome);
      expect(new Set(ids).size, prediction.id).toBe(ids.length);
      expect(new Set(prediction.options.map((o) => o.label)).size, prediction.id).toBe(ids.length);
      expect(prediction.options.length, prediction.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('weigh the order of screws from the sample of ten', () => {
    const oneScrew = SHOP.screwSampleG / SHOP.sample;
    expect(step('skrufur').outcome).toBe('pontun');
    expect(label('skrufur', 'pontun')).toBe(`${SHOP.order * oneScrew} g`);
    expect(label('skrufur', 'pontun')).toBe('1250 g');
    // The two wrong options are the two slips the question is there to catch.
    expect(label('skrufur', 'tifalt')).toBe('250 g');
    expect(label('skrufur', 'syni-sem-ein')).toBe('12500 g');
    expect(step('skrufur').explanation).toContain('500 × 2,50 g = 1250 g');
  });

  it('count more nuts than screws in the same mass, because a nut is lighter', () => {
    const oneScrew = SHOP.screwSampleG / SHOP.sample;
    const oneNut = SHOP.nutSampleG / SHOP.sample;
    expect(oneNut).toBeLessThan(oneScrew);
    const nuts = (SHOP.order * oneScrew) / oneNut;
    expect(nuts).toBeGreaterThan(SHOP.order);
    expect(step('raer').outcome).toBe('fleiri');
    expect(step('raer').explanation).toContain(`${nuts} rær`);
    expect(step('raer').explanation).toContain(`${SHOP.order} rær vega ${SHOP.order * oneNut} g`);
    // The heaps stand as one screw stands to one nut.
    expect(step('raer').explanation).toContain('hlutfallið á milli massanna er 2,5');
    expect(oneScrew / oneNut).toBe(2.5);
  });

  it('put a mole of carbon beside a mole of magnesium', () => {
    // The textbook's own pair of one-mole samples: 12,0 g of carbon, 24,3 g of magnesium.
    const [carbon, magnesium] = EQUAL_COUNT;
    expect(carbon.grams).toBe(12.0);
    expect(magnesium.grams).toBe(24.3);
    for (const sample of EQUAL_COUNT) {
      const element = getElementBySymbol(sample.symbol)!;
      expect(sample.atomMass).toBe(element.atomicMass);
      // What is on the balance is the atom's mass in grams, to the balance's 0,1 g.
      expect(Math.abs(sample.grams - element.atomicMass)).toBeLessThanOrEqual(0.05);
      expect(shownMoles(molesIn(sample))).toBe('1,00');
      expect(shownCount(molesIn(sample))).toBe('6,02 × 10²³');
    }
    expect(moreAtoms(carbon, magnesium)).toBe('jafnt');
    expect(step('jafn-morg').outcome).toBe('jafnt');
    expect(step('jafn-morg').question).toContain('12,0 g af kolefni og 24,3 g af magnesíum');
    expect(step('jafn-morg').setup).toContain('12,011 amu');
    expect(step('jafn-morg').setup).toContain('24,305 amu');
    expect(countRow(carbon)).toEqual({
      sample: '12,0 g af kolefni',
      moles: '1,00 mól',
      atoms: '6,02 × 10²³',
    });
  });

  it('find more atoms in ten grams of aluminium than in ten grams of copper', () => {
    const [copper, aluminium] = EQUAL_MASS;
    expect(copper.grams).toBe(aluminium.grams);
    const cu = copper.grams / getElementBySymbol('Cu')!.atomicMass;
    const al = aluminium.grams / getElementBySymbol('Al')!.atomicMass;
    expect(al).toBeGreaterThan(cu);
    expect(moreAtoms(copper, aluminium)).toBe('b');
    expect(step('jafn-thungt').outcome).toBe('b');
    expect(label('jafn-thungt', 'b')).toBe('Í álinu');
    expect(step('jafn-thungt').explanation).toContain(`${shownMoles(al)} mól af atómum`);
    expect(step('jafn-thungt').explanation).toContain(`${shownMoles(cu)} mól`);
    expect(shownMoles(al)).toBe('0,371');
    expect(shownMoles(cu)).toBe('0,157');
  });

  it('tell two samples apart only when the screen can', () => {
    const [carbon] = EQUAL_COUNT;
    expect(moreAtoms(carbon, { ...carbon, grams: carbon.grams * 2 })).toBe('b');
    expect(moreAtoms({ ...carbon, grams: carbon.grams * 2 }, carbon)).toBe('a');
    expect(moreAtoms(carbon, carbon)).toBe('jafnt');
  });
});

describe('Mólvogin', () => {
  it('weighs the substances at the molar masses part 1 asks for', () => {
    expect(SCALE_SUBSTANCES.map((s) => s.formula)).toEqual(['C', 'H₂O', 'NaCl', 'C₁₂H₂₂O₁₁']);
    for (const substance of SCALE_SUBSTANCES.slice(1)) {
      const compound = COMPOUNDS.find((c) => c.formula === substance.formula)!;
      expect(substance.molarMass, substance.id).toBe(compound.molarMass);
    }
    expect(SCALE_SUBSTANCES[0].molarMass).toBe(getElementBySymbol('C')!.atomicMass);
  });

  it('calls each compound what the levels call it, so one substance has one name', () => {
    for (const substance of SCALE_SUBSTANCES.slice(1)) {
      const compound = COMPOUNDS.find((c) => c.formula === substance.formula)!;
      expect(substance.name, substance.id).toBe(compound.name);
      expect(substance.nameDative, substance.id).toBe(compound.nameDative);
    }
    expect(SCALE_SUBSTANCES.map((s) => s.name)).toEqual([
      'Kolefni',
      'Vatn',
      'Matarsalt',
      'Súkrósi',
    ]);
  });

  /**
   * Every mass the balance can show (it reads to 0,01 g) that it calls 1,000 mól,
   * worked out apart from the game: carbon has one, sucrose thirty-four.
   */
  const WINDOW: Record<ScaleSubstance['id'], [number, number]> = {
    kolefni: [12.01, 12.01],
    vatn: [18.01, 18.02],
    bordsalt: [58.42, 58.46],
    sukrosi: [342.13, 342.46],
  };

  it('reads a mole at the molar mass in grams, and not a hundredth of a gram beside it', () => {
    expect(ONE_MOLE).toBe('1,000');
    for (const substance of SCALE_SUBSTANCES) {
      const [low, high] = WINDOW[substance.id];
      const mole = weighed(substance.molarMass);
      expect(mole, substance.id).toBeGreaterThanOrEqual(low);
      expect(mole, substance.id).toBeLessThanOrEqual(high);
      expect(mole, substance.id).toBeLessThanOrEqual(SCALE_MAX_G);
      for (const grams of [low, mole, high]) {
        expect(readsOneMole(substance, grams), `${substance.id} ${grams}`).toBe(true);
        // Whatever reads 1,000 mól counts 6,02 × 10²³, so the two displays never disagree.
        expect(shownCount(molesOf(substance, grams)), `${substance.id} ${grams}`).toBe(
          '6,02 × 10²³'
        );
      }
      for (const grams of [weighed(low - 0.01), weighed(high + 0.01)]) {
        expect(readsOneMole(substance, grams), `${substance.id} ${grams}`).toBe(false);
      }
      for (const factor of [0, 0.5, 2]) {
        expect(readsOneMole(substance, weighed(mole * factor)), `${substance.id} × ${factor}`).toBe(
          false
        );
      }
      expect(readsOneMole(substance, Number.NaN), substance.id).toBe(false);
    }
  });

  it('shows what a first try reads', () => {
    const [carbon, water, salt, sugar] = SCALE_SUBSTANCES;
    expect(scaleMoles(molesOf(carbon, 10))).toBe('0,833');
    expect(scaleMoles(molesOf(carbon, 12))).toBe('0,999');
    expect(scaleMoles(molesOf(water, 18))).toBe('0,999');
    expect(scaleMoles(molesOf(salt, 10))).toBe('0,171');
    expect(scaleMoles(molesOf(sugar, 10))).toBe('0,029');
    expect(shownCount(molesOf(carbon, 10))).toBe('5,01 × 10²³');
  });

  it('names the particle of each substance as chemistry counts it', () => {
    expect(SCALE_SUBSTANCES.map(particleLine)).toEqual([
      'Eitt atóm af kolefni vegur 12,011 amu.',
      'Ein sameind af vatni vegur 18,015 amu.',
      'Ein formúlueining af matarsalti (eitt Na⁺ og eitt Cl⁻) vegur 58,440 amu.',
      'Ein sameind af súkrósa vegur 342,297 amu.',
    ]);
  });

  it('says what the balance shows without calling a weighing right or wrong', () => {
    const [carbon, water] = SCALE_SUBSTANCES;
    const on = (substance: ScaleSubstance, grams: number, recorded = 0, misses = 1) =>
      statusFor({ kind: 'weighed', substance, grams, recorded, misses });

    expect(statusFor({ kind: 'none' })).toContain('Vigta');
    expect(statusFor({ kind: 'refused' })).toContain(`${SCALE_MAX_G} g`);

    const little = on(carbon, 10);
    expect(little).toBe('10,00 g af kolefni eru 0,833 mól. Það vantar upp á 1,000 mól.');
    const much = on(carbon, 20);
    expect(much).toBe('20,00 g af kolefni eru 1,665 mól. Það er meira en 1,000 mól.');

    const first = on(carbon, 12.01, 1, 0);
    expect(first).toContain(
      '1,000 mól af kolefni vegur 12,01 g og eitt atóm af kolefni vegur 12,011 amu.'
    );
    expect(first).toContain('Vigtaðu nú 1,000 mól af öðru efni.');
    expect(first).not.toContain('jafn mörg grömm');

    const second = on(water, 18.02, MOLES_TO_WEIGH, 0);
    expect(second).toContain(
      '1,000 mól af vatni vegur 18,02 g og ein sameind af vatni vegur 18,015 amu.'
    );
    expect(second).toContain('eitt mól vegur jafn mörg grömm og ein eind vegur í amu');

    for (const text of [little, much, first, second]) expect(text).not.toMatch(/Rangt|Rétt/);
  });

  it('points at the particle only after several tries have missed', () => {
    const [carbon] = SCALE_SUBSTANCES;
    const after = (misses: number) =>
      statusFor({ kind: 'weighed', substance: carbon, grams: 10, recorded: 0, misses });
    expect(after(TRIES_BEFORE_NUDGE - 1)).not.toContain('amu');
    expect(after(TRIES_BEFORE_NUDGE)).toContain('Skoðaðu hvað eitt atóm vegur í amu.');
  });
});

describe('what Kanna prints', () => {
  const printed = [
    ...KANNA_PREDICTIONS.flatMap((p) => [
      p.setup,
      p.question,
      p.explanation,
      ...p.options.map((o) => o.label),
    ]),
    ...SCALE_SUBSTANCES.map(particleLine),
    ...[...EQUAL_COUNT, ...EQUAL_MASS].flatMap((s) => Object.values(countRow(s))),
    KANNA_SUMMARY,
  ];

  it('uses the decimal comma throughout', () => {
    for (const text of printed) expect(text, text).not.toMatch(/\d\.\d/);
  });

  it("ends on Avogadro's number as the game holds it", () => {
    expect(KANNA_SUMMARY).toContain(formatScientific(AVOGADRO, 4));
    expect(KANNA_SUMMARY).toContain('6,022 × 10²³');
  });
});
