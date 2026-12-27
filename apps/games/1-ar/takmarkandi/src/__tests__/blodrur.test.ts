/**
 * The numbers of Þrjár blöðrur, checked against sums done by hand, and the two claims its pages
 * rest on: the count of molecules does not tell what runs out, and neither do the grams.
 */
import { describe, expect, it } from 'vitest';

import { molarMassOf } from '@shared/utils';

import {
  ACID_CHOICES,
  ENOUGH,
  FLASKS,
  FLASK_C,
  FLASK_PAGE,
  FLASK_PREDICTION,
  GRAMS_LEFT,
  GRAM_PREDICTION,
  MOLECULE_PREDICTION,
  MOST_RUNS,
  PREDICTIONS,
  RUN_CHOICES,
  STRIP_CHOICES,
  TABLE_PAGE,
  TABLE_START,
  WATER,
  WATER_START,
  balloonMl,
  flaskLine,
  gramsText,
  isC,
  larger,
  leftText,
  signed,
  stripsText,
  tableAfter,
  tableLine,
  waterEnd,
  waterMade,
} from '../data/blodrur';

const settings = STRIP_CHOICES.flatMap((strips) =>
  ACID_CHOICES.map((acidMl) => ({ strips, acidMl }))
);

describe('the flasks', () => {
  it('fills the balloons by whichever runs out: 240 mL of gas for each strip used', () => {
    // 0,010 mol · 0,08206 · 293,15 K = 0,2406 L, and 50 mL · 1,2 M = 0,060 mol for 3 strips.
    expect(FLASKS.map(balloonMl)).toEqual([240, 720, 720]);
    expect(FLASKS.map(leftText)).toEqual(['sýra', '1 bútur', '3 bútar']);
  });

  it('gives every setting the balloon worked out by hand', () => {
    const byHand: Record<string, [number, string]> = {
      '2/50': [480, 'sýra'],
      '2/100': [480, 'sýra'],
      '2/150': [480, 'sýra'],
      '4/50': [720, '1 bútur'],
      '4/100': [960, 'sýra'],
      '4/150': [960, 'sýra'],
      '6/50': [720, '3 bútar'],
      '6/100': [1440, 'ekkert'],
      '6/150': [1440, 'sýra'],
      '8/50': [720, '5 bútar'],
      '8/100': [1440, '2 bútar'],
      '8/150': [1920, 'sýra'],
    };
    expect(settings).toHaveLength(12);
    for (const flask of settings) {
      const [ml, left] = byHand[`${flask.strips}/${flask.acidMl}`];
      expect([balloonMl(flask), leftText(flask)], JSON.stringify(flask)).toEqual([ml, left]);
    }
  });

  it('starts the student on C, where only more acid makes a larger balloon', () => {
    expect(settings.filter(isC)).toHaveLength(1);
    for (const strips of STRIP_CHOICES) {
      expect(larger({ strips, acidMl: FLASK_C.acidMl }), `${strips} strips`).toBe(false);
    }
    const winners = settings.filter(larger);
    expect(winners.length).toBeGreaterThan(0);
    expect(winners.every(({ acidMl }) => acidMl > FLASK_C.acidMl)).toBe(true);
  });

  it('compares the balloons in the line below, and never names the setting to change', () => {
    expect(flaskLine(FLASK_C, 0, false)).toBe('Flöskurnar eru eins.');
    expect(flaskLine({ strips: 8, acidMl: 50 }, 1, false)).toBe('Þín blaðra er jafnstór og í C.');
    expect(flaskLine({ strips: 2, acidMl: 50 }, 2, false)).toBe('Þín blaðra er minni en í C.');
    expect(flaskLine({ strips: 6, acidMl: 100 }, 1, true)).toBe(
      'Þín blaðra er stærri en í C. Prófaðu fleiri stillingar.'
    );
    expect(flaskLine({ strips: 6, acidMl: 100 }, ENOUGH, true)).toBe(
      'Þín blaðra er stærri en í C.'
    );
    for (const flask of settings) {
      expect(flaskLine(flask, 1, larger(flask))).not.toMatch(/sýr|magnesíum|bút/);
    }
  });

  it('writes one strip and many', () => {
    expect([1, 2, 5].map(stripsText)).toEqual(['1 bútur', '2 bútar', '5 bútar']);
  });
});

describe('the table', () => {
  it('works N₂ + 3 H₂ → 2 NH₃ from 2 N₂ and 9 H₂', () => {
    const rows = (runs: number) =>
      tableAfter(runs).map(({ formula, before, change, after }) => [
        formula,
        before,
        change,
        after,
      ]);
    expect(rows(2)).toEqual([
      ['N₂', 2, -2, 0],
      ['H₂', 9, -6, 3],
      ['NH₃', 0, 4, 4],
    ]);
    expect(rows(3)).toEqual([
      ['N₂', 2, -3, -1],
      ['H₂', 9, -9, 0],
      ['NH₃', 0, 6, 6],
    ]);
    expect(MOST_RUNS).toBe(2);
  });

  it('says what is short, what is gone and what is left, for every number offered', () => {
    expect(RUN_CHOICES.map(tableLine)).toEqual([
      'Hvarfið er ekki byrjað.',
      'Bæði hvarfefnin eru enn til.',
      'N₂ er búið.',
      'Ekki hægt: það þarf {3 sameindir} af N₂ en aðeins 2 eru til, svo eina vantar.',
    ]);
    expect(TABLE_PAGE.found[0]).toContain('N₂ er takmarkandi hvarfefni og {3 sameindir} af H₂');
  });

  it('writes a change with its sign, a true minus and a bare zero', () => {
    expect([-6, 0, 4].map(signed)).toEqual(['−6', '0', '+4']);
  });
});

describe('the predictions', () => {
  it('let neither count rule stand: once the many run out, once the few', () => {
    expect(waterEnd.limitingReactant).toBe('H₂');
    expect(WATER_START.r1).toBeGreaterThan(WATER_START.r2);
    expect(tableAfter(MOST_RUNS)[0]).toMatchObject({ formula: 'N₂', after: 0 });
    expect(TABLE_START.r1).toBeLessThan(TABLE_START.r2);
    // 6 H₂ last three times and 4 O₂ four, so 3 O₂ are used and 6 H₂O made.
    expect([waterEnd.timesFromR1, waterEnd.timesFromR2, waterEnd.r2Used, waterMade]).toEqual([
      3, 4, 3, 6,
    ]);
  });

  it('weigh out what is left of 10 g of each, and lose no mass', () => {
    // 10 g O₂ is 0,3125 mol and takes 0,625 mol H₂, 1,26 g; 0,625 mol H₂O is 11,26 g.
    expect(gramsText(GRAMS_LEFT.vetni)).toBe('8,7 g');
    expect(gramsText(GRAMS_LEFT.vatn)).toBe('11,3 g');
    expect(GRAMS_LEFT.vetni + GRAMS_LEFT.surefni + GRAMS_LEFT.vatn).toBeCloseTo(20, 2);
    expect(molarMassOf('O₂') / molarMassOf('H₂')).toBeGreaterThan(2);
  });

  it('take their answer from the sum, and every wrong option is a reading of its own', () => {
    expect(PREDICTIONS.map(({ outcome }) => outcome)).toEqual(['bc', 'H₂', 'O₂']);
    for (const { options, outcome } of PREDICTIONS) {
      expect(new Set(options.map(({ id }) => id)).size).toBe(3);
      expect(options.map(({ id }) => id)).toContain(outcome);
    }
    // Never the same place in the list three times.
    const places = PREDICTIONS.map(({ options, outcome }) =>
      options.findIndex(({ id }) => id === outcome)
    );
    expect(new Set(places).size).toBeGreaterThan(1);
  });

  it('ask before they tell: no setup or question holds what the reveal says', () => {
    expect(FLASK_PREDICTION.setup).toContain('{50 mL} í hverri flösku');
    expect(MOLECULE_PREDICTION.setup).toContain('{6 sameindir} af H₂ og 4 af O₂');
    expect(MOLECULE_PREDICTION.explanation[0]).toContain('H₂ dugar því í 3 skipti en O₂ í 4.');
    expect(GRAM_PREDICTION.explanation[0]).toContain('{5,0 mól}');
    expect(GRAM_PREDICTION.explanation[0]).toContain('{0,31 mól}');
    for (const { setup, question } of PREDICTIONS) {
      expect(`${setup} ${question}`).not.toMatch(/takmarkandi|umframmagn|mól\b/);
    }
    expect(FLASK_PAGE.body).not.toMatch(/meiri|minna|meira/);
    expect(WATER.reactant1.coeff).toBe(2);
  });
});
