import { describe, expect, it } from 'vitest';

import {
  BENCH_ITEMS,
  CONVERSIONS,
  ERROR_SAMPLE,
  PREDICT_ZERO_BEFORE,
  READING_LEVEL,
  SAMPLES,
  TOOLS,
  answerText,
  apparentLevel,
  densityOf,
  errorOf,
  gradeWritten,
  judgeConversion,
  judgeError,
  judgeReading,
  judgeSample,
  judgeTool,
  massOf,
  scaleLines,
  toolById,
  uncertaintyOf,
  volumeOf,
  written,
  type Sample,
  type SampleEntry,
} from '../data/maelibekkur';

/**
 * Mælitilraunin's data: the class lab Tilraun 1 — Eðlismassi. Every answer is
 * derived from the measurements, so these tests pin what the derivation gives
 * and hold the graders to the rule Sýrufastinn set for every graded problem:
 * each must reject 0, double, half and a non-number.
 */

const comma = (value: number) => String(value).replace('.', ',');
const num = (text: string) => Number(text.replace(',', '.'));

const rightEntry = (sample: Sample): SampleEntry => ({
  mass: massOf(sample),
  volume: volumeOf(sample),
  density: densityOf(sample),
});

describe('the four substances, derived from the measurements', () => {
  it('gives the mass, the volume and the density to the figures the measurements carry', () => {
    expect(SAMPLES.map((s) => [s.id, massOf(s), volumeOf(s), densityOf(s)])).toEqual([
      ['vatn', '49,75', '50,0', '0,995'],
      ['al', '26,80', '10,0', '2,68'],
      // The rise of the water is 5,0 mL, two figures, so the density has two.
      ['kopar', '44,31', '5,0', '8,9'],
      ['bly', '56,90', '5,0', '11'],
    ]);
  });

  it("is the worksheet's four substances with its listed values, in its order", () => {
    expect(SAMPLES.map((s) => [s.name, s.listed])).toEqual([
      ['Vatn', '1,00'],
      ['Ál', '2,70'],
      ['Kopar', '8,92'],
      ['Blý', '11,3'],
    ]);
  });

  it('lands near the listed value, as a careful measurement does, and never on it exactly', () => {
    for (const sample of SAMPLES) {
      const error = Math.abs(errorOf(sample));
      expect(error, sample.id).toBeGreaterThan(0);
      expect(error, sample.id).toBeLessThan(5);
    }
  });

  it('writes every reading as its tool shows it', () => {
    for (const sample of SAMPLES) {
      for (const mass of [sample.container, sample.total]) expect(mass).toMatch(/^\d+,\d{2}$/);
      const readings =
        sample.volume.kind === 'direct'
          ? [sample.volume.reading]
          : [sample.volume.before, sample.volume.after];
      for (const reading of readings) {
        expect(reading).toMatch(/^\d+,\d$/);
        // Inside the part of the scale that is drawn.
        const { from, to } = toolById('staerra').window;
        expect(num(reading)).toBeGreaterThan(from);
        expect(num(reading)).toBeLessThan(to);
      }
    }
  });

  it("works out the error with the worksheet's formula", () => {
    // (2,68 − 2,70) / 2,70 × 100 %
    expect(ERROR_SAMPLE.id).toBe('al');
    expect(errorOf(ERROR_SAMPLE)).toBeCloseTo(-0.7407, 3);
    expect(answerText({ type: 'error', id: 'skekkja', sample: ERROR_SAMPLE })).toContain(
      '(2,68 − 2,70) / 2,70 × 100 % = −0,7 %'
    );
  });
});

describe('the tools', () => {
  it("are the worksheet's four, in its order, with half the smallest division as uncertainty", () => {
    expect(
      TOOLS.map((tool) => [
        tool.name,
        tool.quantity,
        `${written(tool.division, tool.division)} ${tool.unit}`,
        `${written(uncertaintyOf(tool), uncertaintyOf(tool))} ${tool.unit}`,
      ])
    ).toEqual([
      ['Reglustika', 'Lengd', '0,1 cm', '0,05 cm'],
      ['Mæliglas lítið', 'Rúmmál', '0,2 mL', '0,1 mL'],
      ['Mæliglas stærra', 'Rúmmál', '1 mL', '0,5 mL'],
      ['Vog', 'Massi', '0,01 g', '0,005 g'],
    ]);
  });

  it('draws a scale whose lines are the smallest division apart', () => {
    for (const tool of TOOLS.filter((t) => t.id !== 'vog')) {
      const lines = scaleLines(tool);
      const { from, to, labelEvery } = tool.window;
      expect(lines[0].value).toBe(from);
      expect(lines[lines.length - 1].value).toBeCloseTo(to, 9);
      expect(lines[1].value - lines[0].value).toBeCloseTo(tool.division, 9);
      // The student finds the division by counting between two numbered lines.
      const numbered = lines.filter((line) => line.numbered);
      expect(numbered.length).toBeGreaterThanOrEqual(2);
      expect(numbered[1].value - numbered[0].value).toBeCloseTo(labelEvery, 9);
      expect(tool.shown).toBeGreaterThan(from);
      expect(tool.shown).toBeLessThan(to);
    }
  });

  it('reads too high from above and too low from below', () => {
    const { division } = toolById('staerra');
    expect(apparentLevel(READING_LEVEL, 'sama', division)).toBe(READING_LEVEL);
    expect(apparentLevel(READING_LEVEL, 'ofan', division)).toBeGreaterThan(READING_LEVEL);
    expect(apparentLevel(READING_LEVEL, 'nedan', division)).toBeLessThan(READING_LEVEL);
  });
});

describe('the run', () => {
  it('follows the worksheet: read, estimate, measure, then its two questions of arithmetic', () => {
    expect(BENCH_ITEMS.map((item) => item.type)).toEqual([
      'reading',
      'tool',
      'tool',
      'tool',
      'tool',
      'sample',
      'sample',
      'sample',
      'sample',
      'error',
      'convert',
      'convert',
    ]);
    expect(new Set(BENCH_ITEMS.map((item) => item.id)).size).toBe(BENCH_ITEMS.length);
    expect(BENCH_ITEMS[PREDICT_ZERO_BEFORE].type).toBe('sample');
  });

  it('prints every answer with a decimal comma', () => {
    for (const item of BENCH_ITEMS) expect(answerText(item), item.id).not.toMatch(/\d\.\d/);
  });
});

describe('grading a written number', () => {
  it('tells a wrong value from a right value written to the wrong precision', () => {
    expect(gradeWritten('8,9', 8.862, { figures: 2 })).toBe('right');
    expect(gradeWritten('8,86', 8.862, { figures: 2 })).toBe('figures');
    expect(gradeWritten('8,862', 8.862, { figures: 2 })).toBe('figures');
    expect(gradeWritten('9', 8.862, { figures: 2 })).toBe('figures');
    expect(gradeWritten('8,8', 8.862, { figures: 2 })).toBe('value');
    expect(gradeWritten('26,80', 26.8, { decimals: 2 })).toBe('right');
    expect(gradeWritten('26,8', 26.8, { decimals: 2 })).toBe('figures');
    expect(gradeWritten('27', 26.8, { decimals: 2 })).toBe('figures');
    expect(gradeWritten('26,90', 26.8, { decimals: 2 })).toBe('value');
  });

  it('reads a unit typed after the number, and refuses what is not a number', () => {
    expect(gradeWritten('8,9 g/cm³', 8.862, { figures: 2 })).toBe('right');
    expect(gradeWritten('26.80', 26.8, { decimals: 2 })).toBe('right');
    expect(gradeWritten('', 26.8, { decimals: 2 })).toBe('unreadable');
    expect(gradeWritten('abc', 26.8, { decimals: 2 })).toBe('unreadable');
  });
});

describe('every graded item rejects 0, double, half and a non-number', () => {
  const wrongOf = (right: string) => {
    const value = num(right);
    return ['0', comma(value * 2), comma(value / 2), 'abc', ''];
  };

  it('the reading, which also needs the eye level with the surface', () => {
    const right = comma(READING_LEVEL);
    expect(judgeReading('sama', right).right).toBe(true);
    // Anything within the tool's uncertainty is a fair reading.
    expect(judgeReading('sama', '62').right).toBe(true);
    expect(judgeReading('sama', '63,0').right).toBe(true);
    expect(judgeReading('sama', '63,1').right).toBe(false);
    for (const typed of wrongOf(right))
      expect(judgeReading('sama', typed).right, typed).toBe(false);
    // The right number from the wrong height, and the number seen from there.
    expect(judgeReading('ofan', right).right).toBe(false);
    expect(judgeReading('ofan', '64,5').right).toBe(false);
    expect(judgeReading('nedan', '60,5').right).toBe(false);
    expect(judgeReading('ofan', right).hint).toMatch(/sömu hæð/);
  });

  it('each tool, in both fields', () => {
    for (const tool of TOOLS) {
      const division = comma(tool.division);
      const half = comma(uncertaintyOf(tool));
      expect(judgeTool(tool, division, half).right, tool.id).toBe(true);
      for (const typed of wrongOf(division)) {
        expect(judgeTool(tool, typed, half).right, `${tool.id} bil ${typed}`).toBe(false);
      }
      for (const typed of wrongOf(half)) {
        expect(judgeTool(tool, division, typed).right, `${tool.id} óvissa ${typed}`).toBe(false);
      }
      // The commonest slip: the division itself given as the uncertainty.
      expect(judgeTool(tool, division, division).hint).toMatch(/helmingur/);
    }
  });

  it('each substance, in all three fields', () => {
    for (const sample of SAMPLES) {
      const right = rightEntry(sample);
      expect(judgeSample(sample, right).right, sample.id).toBe(true);
      for (const key of ['mass', 'volume', 'density'] as const) {
        for (const typed of wrongOf(right[key])) {
          expect(
            judgeSample(sample, { ...right, [key]: typed }).right,
            `${sample.id} ${key} ${typed}`
          ).toBe(false);
        }
      }
    }
  });

  it('the error, either sign', () => {
    expect(judgeError(ERROR_SAMPLE, '-0,74').right).toBe(true);
    expect(judgeError(ERROR_SAMPLE, '−0,74').right).toBe(true);
    expect(judgeError(ERROR_SAMPLE, '0,7').right).toBe(true);
    for (const typed of ['0', '1,48', '0,37', '74', 'abc', '']) {
      expect(judgeError(ERROR_SAMPLE, typed).right, typed).toBe(false);
    }
  });

  it('both conversions', () => {
    for (const conversion of CONVERSIONS) {
      const right = String(conversion.answer);
      expect(judgeConversion(conversion, right).right, conversion.id).toBe(true);
      for (const typed of wrongOf(right)) {
        expect(judgeConversion(conversion, typed).right, `${conversion.id} ${typed}`).toBe(false);
      }
    }
  });
});

// Siggi, 2026-12-23: every bench asks again for an entry it cannot read.
describe('an entry that is not a number is asked for again, with no try used', () => {
  const NOT_NUMBERS = ['abc', ''];

  it('the reading, before the eye is judged', () => {
    for (const typed of NOT_NUMBERS) {
      expect(judgeReading('sama', typed).ask, typed).toBe(true);
      expect(judgeReading('ofan', typed).ask, typed).toBe(true);
    }
    // A number is marked, right or wrong, and so is the eye.
    expect(judgeReading('sama', '70').ask ?? false).toBe(false);
    expect(judgeReading('ofan', '62,5').ask ?? false).toBe(false);
  });

  it('both fields of every tool', () => {
    for (const tool of TOOLS) {
      const division = String(tool.division).replace('.', ',');
      const uncertainty = String(uncertaintyOf(tool)).replace('.', ',');
      for (const typed of NOT_NUMBERS) {
        expect(judgeTool(tool, typed, uncertainty).ask, `${tool.id} bil "${typed}"`).toBe(true);
        expect(judgeTool(tool, division, typed).ask, `${tool.id} óvissa "${typed}"`).toBe(true);
      }
      expect(judgeTool(tool, division, division).ask ?? false, tool.id).toBe(false);
    }
  });

  it('any of the three fields of a sample, whatever the others hold', () => {
    for (const sample of SAMPLES) {
      const right = rightEntry(sample);
      for (const key of ['mass', 'volume', 'density'] as const) {
        for (const typed of NOT_NUMBERS) {
          // Asked for again even beside a field that is wrong.
          const entry = { ...right, mass: '1', [key]: typed };
          expect(judgeSample(sample, entry).ask, `${sample.id} ${key} "${typed}"`).toBe(true);
        }
      }
      expect(judgeSample(sample, { ...right, density: '99' }).ask ?? false).toBe(false);
    }
  });

  it('the error and both conversions', () => {
    for (const typed of NOT_NUMBERS) {
      expect(judgeError(ERROR_SAMPLE, typed).ask, typed).toBe(true);
      for (const conversion of CONVERSIONS) {
        expect(judgeConversion(conversion, typed).ask, `${conversion.id} "${typed}"`).toBe(true);
      }
    }
    expect(judgeError(ERROR_SAMPLE, '50').ask ?? false).toBe(false);
    expect(judgeConversion(CONVERSIONS[0], '5').ask ?? false).toBe(false);
  });
});

describe('what a wrong try is told', () => {
  it('names the precision when the value is right and the figures are not', () => {
    const al = SAMPLES[1];
    const kopar = SAMPLES[2];
    expect(judgeSample(al, { ...rightEntry(al), mass: '26,8' }).hint).toMatch(/tveimur aukastöfum/);
    expect(judgeSample(al, { ...rightEntry(al), volume: '10' }).hint).toMatch(/einum aukastaf/);
    expect(judgeSample(kopar, { ...rightEntry(kopar), density: '8,862' }).hint).toMatch(
      /markverðra stafa/
    );
  });

  it('never gives the answer', () => {
    for (const sample of SAMPLES) {
      const right = rightEntry(sample);
      for (const key of ['mass', 'volume', 'density'] as const) {
        const { hint } = judgeSample(sample, { ...right, [key]: '0' });
        // The hint may confirm the fields before the wrong one; it never prints
        // the wrong field's value.
        expect(hint, `${sample.id} ${key}`).not.toContain(right[key]);
      }
    }
    for (const tool of TOOLS) {
      const division = comma(tool.division);
      const half = comma(uncertaintyOf(tool));
      expect(judgeTool(tool, '0', half).hint).not.toMatch(/\d/);
      expect(judgeTool(tool, division, '0').hint).not.toMatch(/\d/);
    }
    expect(judgeReading('sama', '0').hint).not.toMatch(/\d/);
    expect(judgeError(ERROR_SAMPLE, '0').hint).not.toMatch(/0,7/);
    for (const conversion of CONVERSIONS) {
      expect(judgeConversion(conversion, '0').hint).not.toMatch(/\d/);
    }
  });

  it('says a full stop was read as a comma, and only where one was typed', () => {
    const [water, al] = CONVERSIONS;
    expect(judgeConversion(water, '1.000').hint).toMatch(/punktur lesinn sem komma/);
    expect(judgeConversion(al, '2.700').hint).toMatch(/punktur lesinn sem komma/);
    // The number the question started from is not that slip.
    expect(judgeConversion(water, '1,0').hint).not.toMatch(/punktur/);
    expect(judgeConversion(al, '2,7').hint).not.toMatch(/punktur/);
  });

  it('prints a chain whose arithmetic holds', () => {
    const [water, al] = CONVERSIONS;
    expect(1.0 * 1000).toBe(water.answer);
    expect((2.7 / 1000) * 1e6).toBeCloseTo(al.answer, 6);
    expect(water.chain).toContain(`= ${water.answer} ${water.toUnit}`);
    expect(al.chain).toContain(`= ${al.answer} ${al.toUnit}`);
  });
});
