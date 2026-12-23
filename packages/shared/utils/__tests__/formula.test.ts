import { describe, expect, it } from 'vitest';

import { ATOMIC_MASSES } from '../../data/elements';
import { formulaParts, molarMassOf, normaliseSubscripts, parseFormula } from '../formula';

/**
 * Reading a formula a student can read.
 *
 * The parser's job is to accept the Unicode-subscript formulas the games put
 * on screen and to **refuse** everything else. A parser that skips what it
 * cannot read turns `Cu(NO₃)₂` into copper and weighs it accordingly — a
 * silently wrong molar mass, which is the `molmassi` B4 defect in a new
 * costume.
 */

describe('parsing', () => {
  it('reads Unicode subscripts, which is how formulas are written here', () => {
    expect(normaliseSubscripts('Fe₂O₃')).toBe('Fe2O3');
    expect(parseFormula('Fe₂O₃')).toEqual([
      { symbol: 'Fe', count: 2 },
      { symbol: 'O', count: 3 },
    ]);
  });

  it('reads an ASCII formula the same way', () => {
    expect(parseFormula('Fe2O3')).toEqual(parseFormula('Fe₂O₃'));
  });

  it('treats a missing subscript as one', () => {
    expect(parseFormula('NaCl')).toEqual([
      { symbol: 'Na', count: 1 },
      { symbol: 'Cl', count: 1 },
    ]);
  });

  it('distinguishes a two-letter symbol from two one-letter symbols', () => {
    // The whole reason the token regex prefers a lowercase continuation: `Co`
    // is cobalt, `CO` is carbon monoxide, and they weigh 56 g/mol apart.
    expect(parseFormula('Co')).toEqual([{ symbol: 'Co', count: 1 }]);
    expect(parseFormula('CO')).toEqual([
      { symbol: 'C', count: 1 },
      { symbol: 'O', count: 1 },
    ]);
    expect(molarMassOf('Co')).not.toBeCloseTo(molarMassOf('CO'), 1);
  });

  it('adds up an element that appears twice', () => {
    expect(parseFormula('HOOH')).toEqual([
      { symbol: 'H', count: 2 },
      { symbol: 'O', count: 2 },
    ]);
  });

  it('refuses rather than guesses', () => {
    expect(() => parseFormula('')).toThrow(/Empty/);
    expect(() => parseFormula('Xx')).toThrow(/no atomic mass/);
    expect(() => parseFormula('fe2o3')).toThrow(); // must start with a capital
    expect(() => parseFormula('H₀')).toThrow(/subscript of zero/);
    expect(() => parseFormula('Fe₂O₃!')).toThrow(/cannot read/);
  });

  it('multiplies what stands in brackets by the number after them', () => {
    // Refused until 2026-12-23, when a bench first weighed out Fe(NO₃)₃. A
    // parser that skipped the brackets would weigh Ca(OH)₂ as CaOH₂.
    expect(parseFormula('Ca(OH)₂')).toEqual([
      { symbol: 'Ca', count: 1 },
      { symbol: 'O', count: 2 },
      { symbol: 'H', count: 2 },
    ]);
    expect(parseFormula('Fe(NO₃)₃')).toEqual([
      { symbol: 'Fe', count: 1 },
      { symbol: 'N', count: 3 },
      { symbol: 'O', count: 9 },
    ]);
    expect(parseFormula('Al₂(SO₄)₃')).toEqual([
      { symbol: 'Al', count: 2 },
      { symbol: 'S', count: 3 },
      { symbol: 'O', count: 12 },
    ]);
  });

  it('adds an element inside the brackets to the same element outside them', () => {
    expect(parseFormula('NH₄(NO₃)')).toEqual([
      { symbol: 'N', count: 2 },
      { symbol: 'H', count: 4 },
      { symbol: 'O', count: 3 },
    ]);
  });

  it('reads brackets inside brackets', () => {
    expect(parseFormula('Ca((OH)₂)₃')).toEqual([
      { symbol: 'Ca', count: 1 },
      { symbol: 'O', count: 6 },
      { symbol: 'H', count: 6 },
    ]);
  });

  it('refuses brackets that do not pair, hold nothing or are counted zero times', () => {
    expect(() => parseFormula('Ca(OH₂')).toThrow(/never closed/);
    expect(() => parseFormula('CaOH)₂')).toThrow(/never opened/);
    expect(() => parseFormula('Ca()₂')).toThrow(/nothing stands in the brackets/);
    expect(() => parseFormula('Ca(OH)₀')).toThrow(/subscript of zero/);
    expect(() => parseFormula('Ca(oh)₂')).toThrow(/cannot read/);
  });

  it('counts the water of a hydrate in, as often as the number after the dot says', () => {
    // Refused until 2026-12-23, when the school's jars turned out to hold the
    // hydrates. A parser that stopped at the dot would weigh the dry salt.
    expect(parseFormula('CuCl₂·2H₂O')).toEqual([
      { symbol: 'Cu', count: 1 },
      { symbol: 'Cl', count: 2 },
      { symbol: 'H', count: 4 },
      { symbol: 'O', count: 2 },
    ]);
    expect(parseFormula('Fe(NO₃)₃·9H₂O')).toEqual([
      { symbol: 'Fe', count: 1 },
      { symbol: 'N', count: 3 },
      { symbol: 'O', count: 18 },
      { symbol: 'H', count: 18 },
    ]);
    // No number after the dot is one water.
    expect(parseFormula('Na₂CO₃·H₂O')).toEqual(parseFormula('Na₂CO₃H₂O'));
  });

  it('keeps the parts of a hydrate apart for a bench that prints them', () => {
    expect(formulaParts('BaCl₂·2H₂O')).toEqual([
      {
        formula: 'BaCl₂',
        times: 1,
        atoms: [
          { symbol: 'Ba', count: 1 },
          { symbol: 'Cl', count: 2 },
        ],
      },
      {
        formula: 'H₂O',
        times: 2,
        atoms: [
          { symbol: 'H', count: 2 },
          { symbol: 'O', count: 1 },
        ],
      },
    ]);
    expect(formulaParts('AlCl₃')).toHaveLength(1);
  });

  it('refuses a dot with nothing beside it, a part counted zero times and a number in front', () => {
    expect(() => parseFormula('CuCl₂·')).toThrow(/one side of the dot/);
    expect(() => parseFormula('·2H₂O')).toThrow(/one side of the dot/);
    expect(() => parseFormula('CuCl₂·2')).toThrow(/one side of the dot/);
    expect(() => parseFormula('CuCl₂·0H₂O')).toThrow(/counted zero times/);
    expect(() => parseFormula('2H₂O')).toThrow(/cannot read/);
    // The number after the dot stands on the line: a subscript there is no count.
    expect(() => parseFormula('CuCl₂·₂H₂O')).toThrow(/cannot read/);
    expect(() => parseFormula('(CuCl₂·2H₂O)')).toThrow(/never closed/);
  });
});

describe('weighing', () => {
  it('weighs a single atom as its own atomic mass', () => {
    expect(molarMassOf('Fe')).toBe(ATOMIC_MASSES.Fe);
  });

  it('weighs the book’s copper sulfate example', () => {
    // ch04/m68714 prints 159,62 g/mol for CuSO₄. This table gives 159,60 —
    // the same quantity to five figures, differing only in how the atomic
    // masses themselves were rounded. Asserted at the precision that is
    // actually shared, so a future table change that moves a real digit
    // fails while this rounding difference does not.
    expect(molarMassOf('CuSO₄')).toBeCloseTo(159.6, 1);
  });

  it('weighs a formula with brackets as the sum of all its atoms', () => {
    expect(molarMassOf('Fe(NO₃)₃')).toBeCloseTo(
      ATOMIC_MASSES.Fe + 3 * ATOMIC_MASSES.N + 9 * ATOMIC_MASSES.O,
      9
    );
    expect(molarMassOf('Ca(OH)₂')).toBeCloseTo(molarMassOf('CaO₂H₂'), 9);
  });

  it('weighs a hydrate with its water', () => {
    const water = 2 * ATOMIC_MASSES.H + ATOMIC_MASSES.O;
    expect(molarMassOf('CuCl₂·2H₂O')).toBeCloseTo(molarMassOf('CuCl₂') + 2 * water, 9);
    expect(molarMassOf('BaCl₂·2H₂O')).toBeCloseTo(molarMassOf('BaCl₂') + 2 * water, 9);
    expect(molarMassOf('Fe(NO₃)₃·9H₂O')).toBeCloseTo(molarMassOf('Fe(NO₃)₃') + 9 * water, 9);
  });

  it('scales with the subscript', () => {
    expect(molarMassOf('O₂')).toBeCloseTo(2 * ATOMIC_MASSES.O, 9);
    expect(molarMassOf('S₈')).toBeCloseTo(8 * ATOMIC_MASSES.S, 9);
  });
});
