import { describe, expect, it } from 'vitest';

import {
  GRAPH_SAID,
  GROUP_14_MASSES,
  HYDRIDES,
  HYDROGEN_BOND_SHARE,
  ISOMERS,
  KANNA_STEPS,
  KANNA_SUMMARY,
  PAIR_CAPTIONS,
  TREND,
  aboveTrend,
  boils,
  celsius,
  group,
  hydride,
  setupText,
  tens,
} from '../data/hydrides';

/**
 * Kanna's boiling points are the book's (ch10/m68761 and the three modules that state NH₃, HF
 * and water as numbers). The texts are built from the constants, so a number on screen cannot
 * disagree with the graph beside it, and only a value the book states as a number is printed:
 * the rest are readings off its graphs and are drawn, not quoted.
 */
describe('the hydrides', () => {
  it('are four to a group, one in each of periods 2 to 5', () => {
    expect(HYDRIDES).toHaveLength(16);
    for (const g of [14, 15, 16, 17] as const)
      expect(group(g).map((h) => h.period)).toEqual([2, 3, 4, 5]);
    expect(new Set(HYDRIDES.map((h) => h.formula)).size).toBe(16);
  });

  it('carry the three boiling points the book states as numbers', () => {
    expect(
      Object.fromEntries(
        HYDRIDES.filter((h) => h.stated !== undefined).map((h) => [h.formula, h.stated])
      )
    ).toEqual({ 'NH₃': -33, 'H₂O': 100, HF: 19.5 });
  });

  it('rise down group 14, where only London-kraftar act', () => {
    const points = group(14).map(boils);
    expect([...points].sort((a, b) => a - b)).toEqual(points);
  });

  it('rise from period 3 to 5 in groups 15 to 17, with the lightest above the one below it', () => {
    for (const g of [15, 16, 17] as const) {
      const [lightest, ...heavier] = group(g).map(boils);
      expect(
        [...heavier].sort((a, b) => a - b),
        `group ${g}`
      ).toEqual(heavier);
      // Not above all three: SbH₃ boils at a higher temperature than NH₃.
      expect(lightest, `group ${g}`).toBeGreaterThan(heavier[0]);
      expect(lightest, `group ${g}`).toBeGreaterThan(TREND[g]);
    }
  });

  it('put each trend below its group’s period-3 hydride, as a line drawn back would', () => {
    for (const g of [15, 16, 17] as const) expect(TREND[g]).toBeLessThan(boils(group(g)[1]));
    expect(TREND).toEqual({ 15: -120, 16: -80, 17: -110 });
  });

  it('measure how far each lightest hydride stands above its trend', () => {
    expect(aboveTrend(15)).toBe(87);
    expect(aboveTrend(16)).toBe(180);
    expect(aboveTrend(17)).toBe(129.5);
    expect([15, 16, 17].map((g) => tens(aboveTrend(g as 15 | 16 | 17)))).toEqual([90, 180, 130]);
  });

  it('throw for a hydride that is not in the table', () => {
    expect(() => hydride('H₂Po')).toThrow();
  });
});

describe('a temperature on screen', () => {
  it('has a true minus sign and a decimal comma', () => {
    expect(celsius(-33)).toBe('−33');
    expect(celsius(19.5)).toBe('19,5');
    expect(celsius(-24.8)).toBe('−24,8');
    expect(celsius(100)).toBe('100');
    expect(celsius(0)).toBe('0');
  });
});

describe('Kanna’s five predictions', () => {
  const said = (text: string) => text.match(/−?\d+(?:,\d+)?/g) ?? [];

  it('each has its outcome among its options, and no option twice', () => {
    expect(KANNA_STEPS.map((s) => s.id)).toEqual([
      'flokkur-14',
      'vatn',
      'ammoniak-og-hf',
      'eter',
      'styrkur',
    ]);
    for (const step of KANNA_STEPS) {
      const ids = step.options.map((o) => o.id);
      expect(ids, step.id).toContain(step.outcome);
      expect(new Set(ids).size, step.id).toBe(ids.length);
      expect(new Set(step.options.map((o) => o.label)).size, step.id).toBe(ids.length);
      expect(ids.length, step.id).toBeGreaterThanOrEqual(3);
    }
  });

  it('never tell the answer before it is asked', () => {
    const by = Object.fromEntries(KANNA_STEPS.map((s) => [s.id, s]));
    // Water's own boiling point is in the answer, not the set-up or the question.
    expect(setupText(by.vatn) + by.vatn.question).not.toMatch(/\b100\b/);
    expect(setupText(by['ammoniak-og-hf']) + by['ammoniak-og-hf'].question).not.toMatch(/−33|19,5/);
    expect(setupText(by.eter) + by.eter.question).not.toMatch(/78,4|−24,8/);
    expect(setupText(by.styrkur) + by.styrkur.question).not.toMatch(/%/);
    // The force is named by the third answer and not before.
    for (const id of ['flokkur-14', 'vatn'] as const)
      expect(setupText(by[id]) + by[id].question + by[id].explanation, id).not.toMatch(
        /vetnisteng/i
      );
    expect(setupText(by['ammoniak-og-hf']) + by['ammoniak-og-hf'].question).not.toMatch(
      /vetnisteng/i
    );
    expect(by['ammoniak-og-hf'].explanation).toMatch(/Sá kraftur heitir vetnistengi\./);
  });

  it('print only numbers the constants hold', () => {
    const by = Object.fromEntries(KANNA_STEPS.map((s) => [s.id, s]));
    expect(said(by['flokkur-14'].explanation)).toEqual([
      String(GROUP_14_MASSES['CH₄']),
      String(GROUP_14_MASSES['SnH₄']),
    ]);
    expect(said(setupText(by.vatn))).toEqual(['16', celsius(TREND[16])]);
    expect(said(by.vatn.explanation)).toEqual(['100', '180']);
    expect(said(setupText(by['ammoniak-og-hf']))).toEqual([
      '15',
      '17',
      celsius(TREND[15]),
      celsius(TREND[17]),
    ]);
    expect(said(by['ammoniak-og-hf'].explanation)).toEqual(['−33', '19,5', '90', '130']);
    expect(said(setupText(by.eter))).toEqual([String(ISOMERS.molarMass)]);
    expect(said(by.eter.explanation)).toEqual(['78,4', '−24,8']);
    expect(said(by.styrkur.explanation)).toEqual([
      String(HYDROGEN_BOND_SHARE.from),
      String(HYDROGEN_BOND_SHARE.to),
    ]);
  });

  it('print no reading taken off a graph', () => {
    const stated = new Set(HYDRIDES.map((h) => h.stated).filter((v) => v !== undefined));
    const readings = HYDRIDES.filter((h) => h.stated === undefined).map((h) => celsius(h.drawn));
    const text = [
      ...KANNA_STEPS.flatMap((s) => [
        s.setup,
        s.question,
        s.explanation,
        ...s.options.map((o) => o.label),
      ]),
      KANNA_SUMMARY,
      ...Object.values(GRAPH_SAID),
      ...Object.values(PAIR_CAPTIONS),
    ].join(' ');
    // A reading and a trend can be the same number (−80, −120): a trend is the book's text.
    const trends = new Set(Object.values(TREND).map(celsius));
    for (const reading of readings) {
      if (trends.has(reading)) continue;
      expect(text, reading).not.toMatch(new RegExp(`(?<![\\d,])${reading}(?![\\d,])\\s*°C`));
    }
    expect(stated.size).toBe(3);
  });

  it('use the decimal comma throughout', () => {
    const text = JSON.stringify([KANNA_STEPS, KANNA_SUMMARY, GRAPH_SAID, PAIR_CAPTIONS]);
    expect(text).not.toMatch(/\d\.\d/);
  });
});
