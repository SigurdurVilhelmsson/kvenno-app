import { describe, expect, it } from 'vitest';

import { judgeTarget } from '@shared/utils/labRun';

import { JONIR_ITEMS, SALTS, dissolving } from '../data/jonir';

/** Jónir í lausn: the counts are the formula's own, and each slip is named without the answer. */
it('reads each salt as its formula does', () => {
  // The number after an ion in the formula, or after its bracket; one where nothing is written.
  const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
  for (const { formula, cation, anion } of Object.values(SALTS)) {
    const bare = (ion: string) => ion.replace(/[⁰¹²³⁴-⁹]*[⁺⁻]$/, '');
    const part = (ion: string, count: number) => {
      const name = bare(ion);
      const digits = count === 1 ? '' : SUBSCRIPTS[count];
      return count > 1 && /[A-Z].*([A-Z]|[₂-₉])/.test(name) ? `(${name})${digits}` : name + digits;
    };
    expect(part(cation.formula, cation.count) + part(anion.formula, anion.count)).toBe(formula);
  }
  expect(dissolving(SALTS.Al2SO43)).toBe('Al₂(SO₄)₃ → 2Al³⁺ + 3SO₄²⁻');
});

const numbers = JONIR_ITEMS.flatMap((one) => (one.kind === 'number' ? [one.item] : []));
const blanks = JONIR_ITEMS.flatMap((one) => (one.kind === 'blanks' ? [one.item] : []));

describe.each(numbers)('$id', ({ target, why }) => {
  const typed = (value: number) => judgeTarget(target, String(value).replace('.', ','));

  it('takes the printed answer and no zero, double or half', () => {
    expect(judgeTarget(target, target.printed.text).right).toBe(true);
    for (const factor of [0, 0.5, 2]) expect(typed(target.raw * factor).right).toBe(false);
  });

  it('names each slip and never the answer', () => {
    expect(target.slips.length).toBeGreaterThan(1);
    for (const { value, text } of target.slips) {
      expect(typed(Number(value.toPrecision(6))).right).toBe(false);
      expect(text).not.toContain(target.printed.text);
    }
    expect(why).toContain(target.printed.text);
  });
});

it('works the numbers out from the salt', () => {
  expect(numbers.map(({ target }) => target.printed.text)).toEqual([
    '0,240',
    '0,170',
    '0,132',
    '0,180',
    '0,260',
  ]);
});

it('tells ions that do not balance from a doubled formula unit', () => {
  const [iron, , drop] = blanks;
  expect(iron.slip([1, 1])).toContain('+2');
  expect(iron.slip([2, 6])).toContain('fleiri en einni formúlueiningu');
  expect(drop.slip([24])).toContain('ekki jafn margar');
  expect(drop.slip([16])).toContain('öfugt');
  expect(drop.answer).toBe('36 SO₄²⁻');
});
