/**
 * Every worked line follows from the numbers printed in it.
 *
 * A student goes over a worked line with a calculator. Part 3 printed
 * `2,499 mól × (6,022 × 10²³ sameindir / 1 mól) = 1,51 × 10²⁴ sameindir`, and the numbers in
 * front of the equals sign give 1,50 (clarity review, 2026-12-26). So each line's left side is
 * worked out again here from the text alone and must round to what the line prints.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { generateAllProblems } from '../components/Level2';
import { DESCRIPTORS, buildProblem } from '../components/Level3';
import { parseScientificAnswer } from '../utils/parseAnswer';
import { seedRandom } from './play';

const NUMBER = /\d[\d,]*(?: × 10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?/g;
const read = (text: string): number => parseScientificAnswer(text)!;

/** What the left side of a worked line comes to: a number times factors `(a / b)`. */
function workedOut(left: string): number {
  const [start, ...factors] = left.split(' × (');
  let value = read(start.match(NUMBER)![0]);
  for (const factor of factors) {
    const [over, under] = factor.split(' / ').map((part) => read(part.match(NUMBER)![0]));
    value *= over / under;
  }
  return value;
}

/** Half of the last figure printed: `1,51 × 10²⁴` is good to 0,005 × 10²⁴. */
function halfLastFigure(printed: string): number {
  const [digits, power] = printed.split(' × ');
  const decimals = digits.includes(',') ? digits.split(',')[1].length : 0;
  return 0.5 * 10 ** -decimals * (power ? read(`1 × ${power}`) : 1) * (1 + 1e-9);
}

/** The lines of one worked answer whose own numbers do not give the result they print. */
function linesOff(worked: string): string[] {
  const lines = worked.split('\n').filter((line) => line.includes(' = ') && line.includes(' × ('));
  expect(lines.length, worked).toBeGreaterThan(0);
  return lines.filter((line) => {
    const [left, right] = line.split(' = ');
    const printed = right.match(NUMBER)![0];
    return Math.abs(workedOut(left) - read(printed)) > halfLastFigure(printed);
  });
}

afterEach(() => vi.restoreAllMocks());

describe('worked lines follow from the numbers they print', () => {
  it('in every problem of part 3', () => {
    expect(DESCRIPTORS.flatMap((d) => linesOff(buildProblem(d).steps.join('\n')))).toEqual([]);
  });

  it('in two hundred rounds of part 2', () => {
    seedRandom()();
    const rounds = Array.from({ length: 200 }, generateAllProblems).flat();
    expect(rounds.flatMap((problem) => linesOff(problem.solutionSteps))).toEqual([]);
  });
});
