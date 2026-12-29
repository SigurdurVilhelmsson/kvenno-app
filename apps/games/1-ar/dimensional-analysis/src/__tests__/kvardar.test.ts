/** Tveir kvarðar's numbers: each prediction's outcome and the page's one constant sum follow. */
import { describe, expect, it } from 'vitest';

import {
  CM_PER_TOMMA,
  ENOUGH,
  FIRST_PREDICTION,
  GLASS_ML,
  KVARDAR_CARD,
  LATER_PREDICTIONS,
  ML_PER_DL,
  RULER_PAGE,
  STRIPS,
  STRIP_ASKED,
  SUMS,
  WARM,
  cmOf,
  holds,
  kelvin,
  rulerLine,
  sumText,
  type StripId,
} from '../data/kvardar';

const PREDICTIONS = [FIRST_PREDICTION, ...LATER_PREDICTIONS];
const ALL = STRIPS.map(({ id }) => id);

/** Every set of `size` strips. */
const sets = (size: number, from: StripId[] = ALL): StripId[][] =>
  size === 0
    ? [[]]
    : from.flatMap((id, i) => sets(size - 1, from.slice(i + 1)).map((rest) => [id, ...rest]));

describe('the ruler page', () => {
  it('holds one sum constant and only one, whichever three strips are measured', () => {
    for (const three of sets(ENOUGH)) {
      expect(SUMS.filter(({ id }) => holds(id, three)).map(({ id }) => id)).toEqual(['hlutfall']);
    }
  });

  it('prints the constant as the book gives it, for every strip', () => {
    expect(CM_PER_TOMMA).toBe(2.54);
    for (const strip of STRIPS) expect(sumText('hlutfall', strip)).toBe('2,54');
  });

  it('has strips of different lengths that the ruler is long enough for', () => {
    expect(new Set(STRIPS.map(({ tommur }) => tommur)).size).toBe(STRIPS.length);
    for (const strip of STRIPS) expect(cmOf(strip)).toBeLessThanOrEqual(26);
  });

  it('asks for more strips first, then for a sum, and then says whether the sum held', () => {
    expect(rulerLine(['A'], 'hlutfall')).toBe('Mældu tvo borða í viðbót.');
    expect(rulerLine(['A', 'B'], null)).toBe('Mældu einn borða í viðbót.');
    expect(rulerLine(['A', 'B', 'C'], null)).toBe('Prófaðu nú reikniaðgerð á tölunum.');
    expect(rulerLine(['A', 'B', 'C'], 'mismunur')).toBe('Ekki sama talan fyrir alla borðana.');
    expect(rulerLine(['A', 'B', 'C'], 'hlutfall')).toBe('Sama talan fyrir alla borðana.');
  });

  it('gives the factor away nowhere before it is found', () => {
    const before = [KVARDAR_CARD, RULER_PAGE.heading, RULER_PAGE.body, FIRST_PREDICTION.setup];
    for (const text of before) expect(text).not.toMatch(/2,54|hlutfall|deil/i);
  });
});

describe('the predictions', () => {
  it('each have the option that happens, once', () => {
    for (const { options, outcome } of PREDICTIONS) {
      expect(options.filter(({ id }) => id === outcome)).toHaveLength(1);
      expect(new Set(options.map(({ label }) => label)).size).toBe(options.length);
    }
  });

  it('do not have the answer in one place', () => {
    const places = PREDICTIONS.map(({ options, outcome }) =>
      options.findIndex(({ id }) => id === outcome)
    );
    expect(new Set(places).size).toBe(PREDICTIONS.length);
  });

  it('agree with the numbers they are about', () => {
    expect(GLASS_ML / ML_PER_DL).toBeLessThan(GLASS_ML);
    expect(FIRST_PREDICTION.outcome).toBe('minni');
    expect(cmOf(STRIP_ASKED) / CM_PER_TOMMA).toBeCloseTo(STRIP_ASKED.tommur, 10);
    const [cool, warm] = WARM;
    const right = LATER_PREDICTIONS[1];
    expect(right.options.find(({ id }) => id === right.outcome)!.label).toBe(
      `{${Math.round(kelvin(warm))} K}`
    );
    // What a factor would have given stands among the wrong ones.
    expect(right.options.map(({ label }) => label)).toContain(
      `{${Math.round(kelvin(cool)) * (warm / cool)} K}`
    );
  });

  it('end a sentence and keep every brace in pairs', () => {
    for (const { setup, question, explanation } of PREDICTIONS) {
      for (const text of [setup, ...explanation]) expect(text).toMatch(/\.$/);
      expect(question).toMatch(/\?$/);
      const all = [setup, question, ...explanation].join(' ');
      expect(all.split('{').length).toBe(all.split('}').length);
    }
  });
});
