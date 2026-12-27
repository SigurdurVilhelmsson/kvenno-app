import { describe, expect, it } from 'vitest';

import {
  ATOMS,
  ATOMS_DRAWN,
  BAR,
  BURNING,
  CRUCIBLE_G,
  FORMULA,
  LONG,
  LONGER,
  MIDDLE,
  MOST_HEATINGS,
  OXIDE,
  SHORT,
  STRIP_G,
  atomText,
  burntAfter,
  crucibleFound,
  gainAfter,
  isConstant,
  oxygenFor,
  perGram,
  percentText,
  readingAfter,
  weighings,
} from '../data/deigla';

/**
 * The crucible behind Kanna's first four pages. The masses are invented, so they are held to the
 * chemistry here: what the balance shows is what MgO takes up, and the student's own subtractions
 * give the formula. The numbers a student reads are pinned to values worked out by hand.
 */

const plain = (text: string) => text.replace(/[{}]/g, '');
const labelOf = (options: readonly { id: string; label: string }[], id: string) =>
  options.find((option) => option.id === id)?.label;

describe('the weighings', () => {
  it('rise while magnesium burns and then stand still', () => {
    expect(Array.from({ length: MOST_HEATINGS + 1 }, (_, n) => readingAfter(n))).toEqual([
      31.725, 31.837, 31.875, 31.885, 31.885, 31.885,
    ]);
  });

  it('stand still only once every bit has burnt, so a constant mass means what the page says', () => {
    for (let n = 1; n <= MOST_HEATINGS; n++) {
      expect(isConstant(n), `after ${n}`).toBe(burntAfter(n - 1) === 1);
    }
    expect(isConstant(0)).toBe(false);
    expect(isConstant(MOST_HEATINGS)).toBe(true);
  });

  it('are listed from the empty crucible on, one row more for each heating', () => {
    expect(weighings(2).map(({ label, mass }) => [label, mass])).toEqual([
      ['Tóm deigla með loki', '31,482'],
      ['Með magnesíum', '31,725'],
      ['Eftir 1. hitun', '31,837'],
      ['Eftir 2. hitun', '31,875'],
    ]);
  });

  it('give the masses of both elements by two subtractions', () => {
    expect(crucibleFound(MOST_HEATINGS).slice(1).map(plain)).toEqual([
      'Magnesíum: 31,725 − 31,482 = 0,243 g',
      'Súrefni: 31,885 − 31,725 = 0,160 g',
    ]);
    // The mass printed as oxygen is the mass the strip takes up, not a second number.
    expect(gainAfter(MOST_HEATINGS)).toBe(SHORT.oxygen);
    expect(readingAfter(0) - CRUCIBLE_G).toBeCloseTo(STRIP_G, 9);
  });
});

describe('the strips', () => {
  it('take up oxygen in one ratio, which the numbers on screen show', () => {
    expect([SHORT, MIDDLE, LONG]).toEqual([
      { magnesium: 0.243, oxygen: 0.16 },
      { magnesium: 0.365, oxygen: 0.24 },
      { magnesium: 0.486, oxygen: 0.32 },
    ]);
    expect([SHORT, MIDDLE, LONG].map(perGram)).toEqual(['0,66', '0,66', '0,66']);
  });

  it('ask for the long one, with the same mass and the same difference as the wrong answers', () => {
    expect(LONGER.options.map(({ label }) => label)).toEqual(['0,160 g', '0,320 g', '0,403 g']);
    expect(labelOf(LONGER.options, LONGER.outcome)).toBe('0,320 g');
    // 0,403 g is what a student gets who carries over the difference: 0,243 − 0,160 = 0,083.
    expect(0.486 - 0.403).toBeCloseTo(0.243 - 0.16, 9);
  });
});

describe('the powder', () => {
  it('is MgO by the two masses the student found', () => {
    expect(FORMULA).toBe('MgO');
    expect(OXIDE.map(({ element }) => percentText(element))).toEqual(['60 %', '40 %']);
  });

  it('holds as many atoms of each, though the masses differ', () => {
    expect(ATOMS.explanation.map(plain).slice(1)).toEqual([
      'Magnesíum: 0,243 g / 24,31 g/mól = 0,0100 mól',
      'Súrefni: 0,160 g / 16,00 g/mól = 0,0100 mól',
      'Það er eitt atóm á móti einu: MgO. Formúla sem sýnir hlutfall atómanna með lægstu heilu tölum heitir reynsluformúla.',
    ]);
    expect(labelOf(ATOMS.options, ATOMS.outcome)).toBe('Jafn mörg af báðum');
  });

  it('is drawn with pieces as wide as the atoms are heavy', () => {
    expect(BAR.map(({ atomic }) => atomText(atomic))).toEqual(['24,31 amu', '16,00 amu']);
    // Ten of each make the bar's 60 % and 40 %, so cutting it moves nothing.
    const [mg, o] = BAR.map(({ atomic }) => atomic * ATOMS_DRAWN);
    expect(Math.round((mg / (mg + o)) * 100)).toBe(60);
    expect(oxygenFor(BAR[0].atomic)).toBeCloseTo(BAR[1].atomic, 9);
  });
});

describe('the predictions', () => {
  it('each hold their outcome among three different options, in a different place', () => {
    const places = [BURNING, LONGER, ATOMS].map(({ options, outcome }) => {
      expect(new Set(options.map(({ label }) => label)).size).toBe(3);
      return options.findIndex(({ id }) => id === outcome);
    });
    expect(places).toEqual([2, 1, 1]);
  });

  it('say what the balance showed after the first heating', () => {
    expect(plain(BURNING.explanation[0])).toContain('Massinn hækkaði um 0,112 g.');
    expect(labelOf(BURNING.options, BURNING.outcome)).toBe('Meiri massa en áður');
  });
});
