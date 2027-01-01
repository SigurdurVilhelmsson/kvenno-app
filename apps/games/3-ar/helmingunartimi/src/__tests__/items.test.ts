import { describe, expect, it } from 'vitest';

import { numbersRight, type NumberItem, type PracticeItem } from '@shared/components';
import { DECAYS } from '@shared/data/nuclides';
import { after, isStable } from '@shared/engine/nuclei';
import { checkItems } from '@shared/testing/items';

import { BERG_ITEMS } from '../data/berg';
import { HEILIR_ITEMS, SQUARES } from '../data/heilir';
import { KOLEFNI_ITEMS } from '../data/kolefni';
import { STUDULL_ITEMS } from '../data/reiknad';
import { SKAMMTUR_ITEMS } from '../data/skammtur';
import { VIRKNI_ITEMS } from '../data/virkni';
import {
  ageOfRock,
  decayConstant,
  halfLifeFrom,
  halfLifeOf,
  ISOTOPES,
  pass,
  shareLeft,
  tHalf,
  timeTo,
  type IsotopeId,
} from '../engine/sundrun';

const ALL: readonly PracticeItem[] = [
  ...HEILIR_ITEMS,
  ...STUDULL_ITEMS,
  ...VIRKNI_ITEMS,
  ...KOLEFNI_ITEMS,
  ...BERG_ITEMS,
  ...SKAMMTUR_ITEMS,
];
const item = (id: string) => ALL.find((i) => i.id === id)!;
const number = (id: string) => item(id) as NumberItem;
const key = (id: string) => number(id).fields[0].answer;

checkItems(ALL);

describe('the engine', () => {
  it('goes from the half-life to the constant and back, and from time to share and back', () => {
    for (const id of Object.keys(ISOTOPES) as IsotopeId[]) {
      const half = tHalf(id);
      expect(halfLifeOf(decayConstant(half)), id).toBeCloseTo(half, 6);
      for (const share of [0.9, 0.5, 0.1]) {
        const time = timeTo(share, half);
        expect(shareLeft(time, half), id).toBeCloseTo(share, 10);
        // The equation the student is taught.
        expect(Math.log(share), id).toBeCloseTo(-decayConstant(half) * time, 10);
        expect(halfLifeFrom(share, time) / half, id).toBeCloseTo(1, 10);
      }
    }
  });

  it('dates a rock by what is left and what has formed', () => {
    expect(ageOfRock(1, 0, 4)).toBeCloseTo(0, 10);
    expect(ageOfRock(1, 1, 4)).toBeCloseTo(4, 10);
    expect(ageOfRock(1, 3, 4)).toBeCloseTo(8, 10);
  });

  it('lets no nucleus decay twice, and remembers when it went', () => {
    const first = pass([null, null, null], 1, 0.5, () => 0.4);
    expect(first).toEqual([1, 1, 1]);
    expect(pass([1, null], 2, 0.5, () => 0.4)).toEqual([1, 2]);
    expect(pass([1, null], 2, 0.5, () => 0.6)).toEqual([1, null]);
  });
});

describe('the isotopes in the game', () => {
  it('decay, as the table of nuclides has it', () => {
    for (const id of Object.keys(ISOTOPES)) expect(isStable(id.replace('m', '')), id).toBe(false);
    // Co-60 becomes a nickel that stays in the glass.
    expect(DECAYS['Co-60']).toBe('beta');
    expect(isStable(after('Co-60', 'beta'))).toBe(true);
    expect(DECAYS['C-14']).toBe('beta');
  });
});

/** A worked answer from the numbers in its own question, without the engine. */
describe('the keys', () => {
  const near = (id: string, value: number, digits = 2) =>
    expect(key(id), id).toBeCloseTo(value, digits);

  it('are what the numbers in the questions give', () => {
    near('jod', 3);
    near('fluor', (4 * 110) / 60);
    near('natrium', 15);
    near('tvoglos', 4);
    near('k-sr', 0.693 / 29, 4);
    near('t-pb', 0.6931 / 0.0654);
    near('eftir-na', 25 * Math.exp((-0.693147 * 20) / 15), 3);
    near('kobalt', 100 * Math.exp((-0.693147 * 8) / 5.27), 3);
    near('timi-jod', (-Math.log(0.05) * 8.04) / 0.693147, 3);
    near('t-bi', (0.693147 * 90) / Math.log(640 / 228), 3);
    near('bq', 75);
    near('teknetin', 800 * Math.exp((-0.693147 * 9) / 6), 2);
    near('bakgrunnur', 190);
    expect(key('atom') / 6.4e7).toBeCloseTo(1, 1);
    near('bein', 17190);
    expect(Math.abs(key('vidarkol') - 1123)).toBeLessThan(1);
    expect(Math.abs(key('lin') - 2378)).toBeLessThan(1);
    near('hluti-eftir', 29.8, 1);
    near('upphaf', 75);
    near('molaldur', 2.433, 3);
    near('massaldur', 1.578, 3);
    near('thorium', 14.87, 2);
  });

  it('halve the squares of the first page', () => {
    expect(SQUARES.map(({ left }) => left)).toEqual([64, 32, 16, 8]);
  });
});

describe('a typed answer', () => {
  it('is told which slip gives it', () => {
    const told: [string, number, string][] = [
      ['jod', 12, 'deilt með fjölda'],
      ['jod', 45, 'sem hefur sundrast'],
      ['fluor', 440, 'í mínútum'],
      ['fluor', 29.3, 'margfaldað með 16'],
      ['natrium', 5.63, 'deilt með 8'],
      ['graf', 28.5, 'fjórðungur'],
      ['graf', 40, 'mun minna en helmingurinn'],
      ['tvoglos', 0.25, 'á hinn veginn'],
      ['tvoglos', 2, 'hlutfall helmingunartímanna'],
      ['k-sr', 0.0345, 'í teljaranum'],
      ['k-sr', 20.1, 'margfaldað með helmingunartímanum'],
      ['t-pb', 15.3, '1 deilt með k'],
      ['eftir-na', 15.1, 'sem hefur sundrast'],
      ['eftir-na', 8.33, 'jafnmikið sundrist'],
      ['eftir-na', 0.397, 'hlutfallið sem er eftir'],
      ['kobalt', 65.1, 'sem hefur sundrast'],
      ['timi-jod', 0.595, '5 % hafa sundrast'],
      ['timi-jod', 15.1, 'náttúrlegi logrinn'],
      ['timi-jod', 24.1, '0,693'],
      ['timi-jod', -34.7, 'neikvæður'],
      ['t-bi', 69.9, 'jafnmikið sundrist'],
      ['t-bi', -60.4, 'neikvæður'],
      ['bq', 270000, 'margfaldað með 60'],
      ['teknetin', 200, 'jafnmikið'],
      ['bakgrunnur', 170, 'frá umhverfinu'],
      ['bakgrunnur', 150, 'frá sýninu einu'],
      ['atom', 2.31e11, 'á klukkustund'],
      ['atom', 9.26e7, '1/t½'],
      ['bein', 45840, 'margfaldað með 8'],
      ['vidarkol', 17060, '12,7 %'],
      ['vidarkol', 1455, 'jafnmikið sundrist'],
      ['lin', -2378, 'neikvæður'],
      ['lin', 2865, 'jafnmikið sundrist'],
      ['hluti-eftir', 70.2, 'sem hefur sundrast'],
      ['hluti-eftir', 12.7, 'jafnmikið sundrist'],
      ['upphaf', 33.3, 'deilt með úraninu'],
      ['upphaf', 25, 'hlutinn sem hefur sundrast'],
      ['molaldur', 5.03, 'hlutfall blýs og úrans'],
      ['molaldur', 7.46, 'hlutinn sem hefur sundrast'],
      ['massaldur', 1.387, 'massarnir lagðir saman'],
      ['massaldur', 9.2, 'hlutfall blýs og úrans'],
      ['thorium', 12.9, 'færri en 100'],
      ['thorium', 87.1, 'er eftir af þóríuminu'],
    ];
    for (const [id, typed, words] of told) {
      expect(number(id).slip([typed]), `${id}: ${typed}`).toContain(words);
    }
  });

  it('is right after ordinary rounding on the way', () => {
    const rounded: [string, number][] = [
      ['fluor', 7.3],
      ['k-sr', 0.024],
      ['graf', 14],
      ['graf', 15],
      ['t-pb', 10.6],
      ['eftir-na', 9.9],
      ['kobalt', 35],
      ['timi-jod', 34.8],
      ['timi-jod', 35],
      ['t-bi', 60.4],
      ['teknetin', 283],
      ['atom', 6.4e7],
      ['bein', 17200],
      ['vidarkol', 1120],
      ['lin', 2380],
      ['hluti-eftir', 30],
      ['molaldur', 2.4],
      ['massaldur', 1.58],
      ['thorium', 15],
    ];
    for (const [id, typed] of rounded) {
      expect(numbersRight(number(id), [typed]), `${id}: ${typed}`).toBe(true);
    }
  });
});
