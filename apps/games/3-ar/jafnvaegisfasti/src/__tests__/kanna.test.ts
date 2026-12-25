import { describe, expect, it } from 'vitest';

import { reactionQuotient } from '@shared/engine/equilibrium';

import { LAST_WORDS, molar, OPENING_WORDS, SEARCH_WORDS, twoFigures } from '../data/kanna';
import {
  COMBINATIONS,
  FLASKS,
  IODIDE,
  IODIDE_COMBINATIONS,
  IODIDE_FLASKS,
  isConstant,
  K_IODIDE,
  K_NITROGEN,
  NITROGEN,
  OPENING,
  spreadOf,
  valuesOf,
} from '../engine/kanna';

/**
 * Kanna's flasks. The search only teaches if one offered combination holds in every flask and
 * the others plainly do not, and if a student who works a number out from what is printed gets
 * the number the screen shows.
 */

/** A printed number read back: `0,0162` as 0.0162. */
const read = (text: string) => Number(text.replace(',', '.'));

describe('the two flasks of the first prediction', () => {
  it('hold the same atoms and end alike', () => {
    const [a, b] = OPENING;
    const nitrogen = (held: Record<string, number>) => held['NO₂'] + 2 * held['N₂O₄'];
    expect(nitrogen(a.start)).toBeCloseTo(nitrogen(b.start), 12);
    expect(a.start['N₂O₄']).toBe(0);
    expect(b.start['NO₂']).toBe(0);
    for (const species of ['NO₂', 'N₂O₄']) expect(a.end[species]).toBeCloseTo(b.end[species], 9);
    expect(OPENING_WORDS.outcome).toBe('jafnt');
  });
});

describe('the five flasks of the search', () => {
  it('all sit at equilibrium, and no two end alike', () => {
    for (const flask of FLASKS) {
      expect(reactionQuotient(NITROGEN, flask.end) / K_NITROGEN).toBeCloseTo(1, 6);
    }
    const ends = FLASKS.map((flask) => `${molar(flask.end['NO₂'])} ${molar(flask.end['N₂O₄'])}`);
    expect(new Set(ends).size).toBe(FLASKS.length);
  });

  it('give one number for one combination alone, and it is K', () => {
    const constant = COMBINATIONS.filter(({ id }) => isConstant(valuesOf(id)));
    expect(constant.map(({ id }) => id)).toEqual(['veldi']);
    expect(valuesOf('veldi')[0]).toBeCloseTo(K_NITROGEN, 4);
  });

  it('miss by enough to see for every other combination', () => {
    // Bars that differ by a few per cent would look alike.
    for (const { id } of COMBINATIONS.filter((combination) => combination.id !== 'veldi')) {
      expect(spreadOf(valuesOf(id)), id).toBeGreaterThan(2);
    }
  });

  it('do not offer the fraction upside down, which is constant too', () => {
    // Every power of a constant is constant, so this holds the list to one right find.
    const [first, second] = FLASKS;
    for (const { id, of } of COMBINATIONS) {
      if (id === 'veldi') continue;
      expect(of(first.end) / of(second.end), id).not.toBeCloseTo(1, 2);
    }
  });

  it('give K back from the four decimals on screen', () => {
    for (const flask of FLASKS) {
      const no2 = read(molar(flask.end['NO₂']));
      const n2o4 = read(molar(flask.end['N₂O₄']));
      expect(twoFigures(n2o4 / no2 ** 2), `flask ${flask.id}`).toBe(twoFigures(K_NITROGEN));
    }
  });
});

describe('the three flasks of the last prediction', () => {
  it('give one number for one fraction alone, and it is K', () => {
    const constant = IODIDE_COMBINATIONS.filter(({ of }) =>
      isConstant(IODIDE_FLASKS.map((flask) => of(flask.end)))
    );
    expect(constant.map(({ id }) => id)).toEqual([LAST_WORDS.outcome]);
    expect(constant[0].of(IODIDE_FLASKS[0].end)).toBeCloseTo(K_IODIDE, 4);
  });

  it('show it in the table: every other row has three numbers that differ', () => {
    for (const { id, of } of IODIDE_COMBINATIONS) {
      const printed = new Set(IODIDE_FLASKS.map((flask) => twoFigures(of(flask.end))));
      expect(printed.size, id).toBe(id === LAST_WORDS.outcome ? 1 : 3);
    }
  });

  it('give K back from the four decimals on screen', () => {
    for (const { end } of IODIDE_FLASKS) {
      const [h2, i2, hi] = ['H₂', 'I₂', 'HI'].map((species) => read(molar(end[species])));
      expect(twoFigures(hi ** 2 / (h2 * i2))).toBe(twoFigures(K_IODIDE));
    }
    expect(IODIDE.constant?.temperatureC).toBe(400);
  });
});

describe('the words', () => {
  it('say what the engine computes', () => {
    expect(OPENING_WORDS.explanation).toContain('{0,0162 M} af NO₂ og {0,0419 M} af N₂O₄');
    expect(SEARCH_WORDS.found).toContain('{160}');
    expect(LAST_WORDS.explanation).toContain('{50}');
  });
});
