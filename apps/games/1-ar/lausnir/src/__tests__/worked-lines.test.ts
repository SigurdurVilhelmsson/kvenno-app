/**
 * Every worked line follows from the numbers printed in it, and from the line before.
 *
 * A student goes over a worked line with a calculator. Part 3 once read `M = 0,014 mól ÷ 0,053 L`
 * and then `0,255 M`, where 0,014 ÷ 0,053 is 0,264, which grades wrong. So the left side of each
 * line is worked out again here from the text alone and must round to what the line prints
 * (clarity review, 2026-12-26).
 */
import { describe, expect, it } from 'vitest';

import { parseStudentNumber } from '@shared/utils';

import type { Difficulty, Problem } from '../types';
import { generateUnitProblem, type UnitProblemType } from '../utils/concentration-units';
import { generateProblem } from '../utils/problem-generator';
import { formatCarried } from '../utils/validation';

const UNITS = / ?(g\/mól|mól|mL|mg|µg|g|L|M|%|ppm|ppb)(?=$|[\s)])/g;

/** What a sum printed as `6 g ÷ 58,44 g/mól` or `(2 × 50 + 1 × 30) ÷ (50 + 30)` comes to. */
function workedOut(text: string): number {
  const sum = text
    .replace('× 100 %', '× 100')
    .replace(/ × 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, power: string) => {
      const exponent = [...power].map((c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c));
      const digits = exponent.map((d) => (d === 0 ? '-' : String(d - 1))).join('');
      return ` × ${(10 ** Number(digits)).toFixed(12)}`;
    })
    .replace(UNITS, '')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/×/g, '*')
    .replace(/÷/g, '/');
  if (!/^[\d\s.()+*/]+$/.test(sum)) throw new Error(`cannot read "${text}" as a sum: "${sum}"`);
  return new Function(`return ${sum}`)() as number;
}

/** Half of the last figure printed: `0,255` is good to 0,0005. */
function halfLastFigure(printed: string): number {
  const decimals = printed.includes(',') ? printed.split(',')[1].length : 0;
  return 0.5 * 10 ** -decimals * (1 + 1e-9);
}

/** `[left, printed]` for each sum and the number it is said to come to, in one line of text. */
function sums(line: string): [string, string][] {
  const parts = line.split(/, og |, svo |\. (?=[A-ZÁÐÉÍÓÚÝÞÆÖ])/);
  return parts.flatMap((part): [string, string][] => {
    const sides = part.replace(/^[^=]*: /, '').split(' = ');
    const printed = sides[sides.length - 1].match(/^\d+(?:,\d+)?/)?.[0];
    const left = sides[sides.length - 2];
    return printed && left && /[×÷+]/.test(left) && /\d/.test(left) ? [[left, printed]] : [];
  });
}

/** The lines whose own numbers do not give the result they print. */
function linesOff(lines: string[]): string[] {
  return lines.filter((line) =>
    sums(line).some(
      ([left, printed]) =>
        Math.abs(workedOut(left) - parseStudentNumber(printed)) > halfLastFigure(printed)
    )
  );
}

const worked = (p: Problem) => [...p.steps.flatMap((s) => s.lines), ...p.hints];

describe('worked lines follow from the numbers they print', () => {
  it('reads the sums of a line', () => {
    expect(sums('mól = 6 g ÷ 58,44 g/mól = 0,103 mól, og 250 mL = 0,25 L')).toEqual([
      ['6 g ÷ 58,44 g/mól', '0,103'],
    ]);
    expect(linesOff(['M = 0,014 mól ÷ 0,053 L = 0,255 M'])).toHaveLength(1);
  });

  it.each(['easy', 'medium', 'hard'] as Difficulty[])('in the %s molarity problems', (level) => {
    const problems = Array.from({ length: 4000 }, () => generateProblem(level));
    for (const p of problems) expect(p.steps.flatMap((s) => s.lines).flatMap(sums)).not.toEqual([]);
    const off = problems.flatMap((p) => linesOff(worked(p)));
    expect(off.slice(0, 5), `${off.length} lines`).toEqual([]);
  });

  it.each(['massPercent', 'ppm', 'moleFraction'] as UnitProblemType[])('in %s', (type) => {
    const off = Array.from({ length: 2000 }, () => generateUnitProblem(type)).flatMap((p) =>
      linesOff(worked(p))
    );
    expect(off.slice(0, 5), `${off.length} lines`).toEqual([]);
  });
});

describe('an amount carried to the next line', () => {
  it('has as many figures as it takes for that line to give the answer printed', () => {
    // 1,5 g of CaCl₂ (111 g/mol) in 53 mL.
    const moles = 1.5 / 111;
    expect(formatCarried(moles, moles / 0.053, (printed) => printed / 0.053)).toBe('0,0135');
    // 0,103 ÷ 0,25 is 0,412, and the exact answer rounds to 0,411.
    expect(formatCarried(0.1027, 0.4108, (printed) => printed / 0.25)).toBe('0,1027');
  });
});
