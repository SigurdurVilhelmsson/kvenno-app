/**
 * Every worked line follows from the numbers printed in it.
 *
 * A student goes over a worked line with a calculator. Until 2026-12-26 the freezing point of
 * a nitrobenzene solution read `5,67 °C − 15 °C = −9,31 °C`, and the five stages of heating
 * steam added up to 1126,8 kJ under a sum of 1130. So each line's left side is worked out
 * again here from the text alone, and must round to what the line prints.
 */
import { describe, expect, it } from 'vitest';

import {
  printedAnswer as fasarAnswer,
  givenFor as fasarGiven,
  working as fasarWorking,
} from '../components/FasarScreen';
import { givenFor, printedAnswer, working } from '../components/LausnirScreen';
import { FASAR_ITEMS } from '../data/fasar';
import { LAUSNIR_ITEMS } from '../data/lausnir';
import { SOLVENTS } from '../engine/lausnir';

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const plain = (power: string) =>
  [...power].map((c) => (c === '⁻' ? '-' : SUPERSCRIPTS.indexOf(c))).join('');

/** Longest first, so that `mól` does not eat the start of `mól/L`. */
const UNITS =
  / ?(?:L·atm\/\(mól·K\)|J\/\(mól·K\)|J\/\(g·°C\)|kJ\/mól|g\/mól|mól\/L|°C\/m|K⁻¹|torr|atm|kJ|mól|kg|°C|K|g|m)(?![\p{L}\p{N}])/gu;

/** The numbers and signs of an expression: `135 g × 2,09 J/(g·°C)` is `135 * 2.09`. */
function tokens(text: string): string[] {
  return (
    text
      .replace(UNITS, '')
      .replace(/ × 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, power: string) => `e${plain(power)}`)
      .replaceAll(',', '.')
      .replaceAll('−', '-')
      .match(/\d+(?:\.\d+)?(?:e-?\d+)?|ln|[-+×/()]/g) ?? []
  );
}

/** Works an expression out: sums of products, with brackets, a leading minus and ln. */
function workOut(text: string): number {
  const left = tokens(text);
  const factor = (): number => {
    const token = left.shift();
    if (token === '-') return -factor();
    if (token === 'ln') return Math.log(factor());
    if (token === '(') {
      const inner = sum();
      expect(left.shift(), text).toBe(')');
      return inner;
    }
    const value = Number(token);
    expect(Number.isFinite(value), `${token} in ${text}`).toBe(true);
    return value;
  };
  const product = (): number => {
    let value = factor();
    while (left[0] === '×' || left[0] === '/') {
      value = left.shift() === '×' ? value * factor() : value / factor();
    }
    return value;
  };
  const sum = (): number => {
    let value = product();
    while (left[0] === '+' || left[0] === '-') {
      value = left.shift() === '+' ? value + product() : value - product();
    }
    return value;
  };
  const value = sum();
  expect(left, text).toEqual([]);
  return value;
}

/** Half of the last figure printed: `4,408 × 10⁻⁴` is good to 0,0005 × 10⁻⁴. */
function halfLastFigure(printed: string): number {
  const [digits, power] = tokens(printed)
    .filter((t) => t !== '-')[0]
    .split('e');
  return 0.5 * 10 ** (Number(power ?? 0) - (digits.split('.')[1] ?? '').length) * (1 + 1e-9);
}

interface Sum {
  line: string;
  expression: string;
  result: string;
}

/** The calculations in a worked answer: what stands on each side of the last `=`. A formula
 *  in symbols (`P₂/P₁`) is not one. */
const sums = (lines: string[]): Sum[] =>
  lines
    .flatMap((line) => line.replace(/^.*: /, '').split(' og '))
    .filter((line) => / = .*\d/.test(line))
    .map((line) => {
      const [result, expression] = line.split(' = ').reverse();
      return { line, expression, result: result.replace(/\. .*$/, '') };
    })
    .filter(({ expression, result }) => !/[₀-₉]/.test(expression + result));

const off = ({ expression, result }: Sum): boolean => {
  const inKilojoules = /(?<!k)J\/\(/.test(expression) && result.includes('kJ') ? 1000 : 1;
  return Math.abs(workOut(expression) / inKilojoules - workOut(result)) > halfLastFigure(result);
};

const ANSWERS = [
  ...FASAR_ITEMS.flatMap((item) =>
    item.kind === 'val'
      ? []
      : [{ id: item.id, lines: fasarWorking(item), answer: fasarAnswer(item) }]
  ),
  ...LAUSNIR_ITEMS.flatMap((item) =>
    item.kind === 'val' ? [] : [{ id: item.id, lines: working(item), answer: printedAnswer(item) }]
  ),
];

describe('worked lines follow from the numbers they print', () => {
  it('works out what a line says', () => {
    expect(workOut('135 g × 2,09 J/(g·°C) × 15 °C')).toBeCloseTo(4232.25);
    expect(workOut('4,00 / (4,00 + 1,00)')).toBeCloseTo(0.8);
    expect(workOut('ln(53,3/5,95)')).toBeCloseTo(2.1925, 3);
    const wrong = sums(['Frostmark: 5,67 °C − 15 °C = −9,31 °C.'])[0];
    expect(off(wrong)).toBe(true);
  });

  it.each(ANSWERS)('$id', ({ lines }) => {
    const found = sums(lines);
    expect(found.length).toBeGreaterThan(0);
    expect(found.filter(off).map(({ line }) => line)).toEqual([]);
  });

  it.each(ANSWERS)('$id ends on the answer printed above it', ({ lines, answer }) => {
    expect(lines[lines.length - 1]).toContain(answer);
  });
});

describe('what a typed question needs is given with it', () => {
  it.each(LAUSNIR_ITEMS.filter((item) => item.kind !== 'val'))('$id', (item) => {
    const given = givenFor(item)!;
    if (item.kind === 'sudumark' || item.kind === 'frostmark') {
      const solvent = SOLVENTS[item.solvent];
      const pair =
        item.kind === 'sudumark' ? [solvent.boils, solvent.Kb] : [solvent.freezes, solvent.Kf];
      for (const value of pair) expect(given).toContain(`${value}`.replace('.', ','));
    }
    // A constant with its symbol, or the molar masses by the substances' names.
    expect(given).toMatch(item.kind === 'raoult' ? /^Mólmassi: .* \d+,\d+ g\/mól og / : / = \d/);
  });

  it('gives every calculated phase question its constants', () => {
    for (const item of FASAR_ITEMS) {
      if (item.kind !== 'val') expect(fasarGiven(item), item.id).toMatch(/\d/);
    }
  });
});
