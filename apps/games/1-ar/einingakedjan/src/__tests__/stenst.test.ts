/**
 * Getur svarið staðist?: each answer held against one worked out by hand, so that the unit, the
 * substance and the size fail where the data says they do and nowhere before.
 */
import { describe, expect, it } from 'vitest';

import { molarMassOf, parseStudentNumber } from '@shared/utils';

import {
  STENST_ITEMS,
  TEACH,
  VERDICTS,
  slipText,
  verdictLabel,
  type Verdict,
} from '../data/stenst';

/** What each question asks for, worked out by hand from the book's atomic masses. */
const TRUE_ANSWERS: Record<string, { value: number; unit: string; substance: string }> = {
  'sameindir-vatns': { value: 1.203e24, unit: 'sameindir', substance: 'H₂O' },
  jarnatom: { value: 1.078e19, unit: 'atóm', substance: 'Fe' },
  'massi-vatns': { value: 250, unit: 'g', substance: 'H₂O' },
  kalk: { value: 4.397, unit: 'g', substance: 'CO₂' },
  surefni: { value: 31.75, unit: 'g', substance: 'O₂' },
  'massi-salts': { value: 29.22, unit: 'g', substance: 'NaCl' },
  'sameindir-co2': { value: 2.737e22, unit: 'sameindir', substance: 'CO₂' },
  saltsyra: { value: 0.9, unit: 'mól', substance: 'HCl' },
};

function parts(answer: string) {
  const [, number, unit, substance] = /^(.+) (\p{L}+) af (\S+)$/u.exec(answer)!;
  const [mantissa, power] = number.split(' × 10');
  const exponent = [...(power ?? '⁰')].map((sign) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(sign) - 1);
  const size = Number(exponent.filter((digit) => digit >= 0).join(''));
  const value = parseStudentNumber(mantissa) * 10 ** (exponent[0] < 0 ? -size : size);
  return { value, unit, substance };
}

/** The first check that fails, in the order the page teaches. */
function judge(id: string, answer: string): Verdict {
  const given = parts(answer);
  const truth = TRUE_ANSWERS[id];
  if (given.unit !== truth.unit) return 'eining';
  if (given.substance !== truth.substance) return 'efni';
  return Math.abs(given.value / truth.value - 1) < 0.03 ? 'stenst' : 'staerd';
}

describe('the eight answers', () => {
  it('fail where the data says, and first there', () => {
    expect(STENST_ITEMS).toHaveLength(Object.keys(TRUE_ANSWERS).length);
    for (const { id, answer, verdict } of STENST_ITEMS) expect(judge(id, answer), id).toBe(verdict);
  });

  it('that are wrong in size are wrong by a thousand or more', () => {
    for (const { id, answer, verdict } of STENST_ITEMS) {
      if (verdict !== 'staerd') continue;
      const ratio = parts(answer).value / TRUE_ANSWERS[id].value;
      expect(Math.abs(Math.log10(ratio)), id).toBeGreaterThanOrEqual(3);
    }
  });

  it('read as they did when they were written', () => {
    expect(STENST_ITEMS.map(({ answer }) => answer)).toEqual([
      '2,00 mól af H₂O',
      '1,1 × 10¹⁹ atóm af Fe',
      '0,250 g af H₂O',
      '5,60 g af CaO',
      '32 g af O₂',
      '29 mól af NaCl',
      '7,5 × 10⁻²⁶ sameindir af CO₂',
      '0,30 mól af AlCl₃',
    ]);
  });

  it('meet each verdict twice, never twice in a row', () => {
    const verdicts = STENST_ITEMS.map(({ verdict }) => verdict);
    for (const { id } of VERDICTS) expect(verdicts.filter((one) => one === id)).toHaveLength(2);
    verdicts.slice(1).forEach((one, place) => expect(one).not.toBe(verdicts[place]));
  });

  it('stand on balanced equations', () => {
    for (const { id, equation } of STENST_ITEMS) {
      if (!equation) continue;
      const [left, right] = equation.split(' → ').map((side) =>
        side.split(' + ').reduce((sum, term) => {
          const [, coefficient, formula] = /^(?:(\d+) )?(\S+)$/.exec(term)!;
          return sum + Number(coefficient ?? 1) * molarMassOf(formula);
        }, 0)
      );
      expect(left, id).toBeCloseTo(right, 6);
    }
  });

  it('print the right number in the reason of every wrong one', () => {
    const printed: Record<string, string> = {
      'sameindir-vatns': '1,20 × 10²⁴',
      'massi-vatns': '250 g',
      kalk: '4,40 g',
      'massi-salts': '29 g',
      'sameindir-co2': '2,7 × 10²²',
      saltsyra: '0,90 mól',
    };
    for (const [id, number] of Object.entries(printed)) {
      expect(STENST_ITEMS.find((item) => item.id === id)!.why, id).toContain(`{${number}}`);
    }
  });
});

describe('a first wrong try', () => {
  it('is told what holds in its own pick, and never the answer', () => {
    for (const item of STENST_ITEMS) {
      for (const { id } of VERDICTS) {
        if (id === item.verdict) continue;
        const text = slipText(item, id);
        expect(text.length, `${item.id} ${id}`).toBeGreaterThan(0);
        expect(text).not.toContain(verdictLabel(item.verdict));
        expect(text).not.toMatch(/\d/);
      }
    }
  });

  it('is never told that something holds which does not', () => {
    for (const item of STENST_ITEMS) {
      const given = parts(item.answer);
      const truth = TRUE_ANSWERS[item.id];
      if (item.verdict !== 'eining') expect(given.unit, item.id).toBe(truth.unit);
      if (item.verdict !== 'efni') expect(given.substance, item.id).toBe(truth.substance);
    }
  });
});

it('teaches the checks in the order of the options, on an answer that fails the last', () => {
  expect(TEACH.checks.map(({ name }) => name)).toEqual(['Einingin:', 'Efnið:', 'Stærðin:']);
  expect(VERDICTS.map(({ id }) => id)).toEqual(['eining', 'efni', 'staerd', 'stenst']);
  // 2,0 g × 58,44 g/mól, where 2,0 / 58,44 = 0,034 mól was asked for.
  expect(TEACH.exampleAnswer).toBe('117 mól af NaCl');
});
