/**
 * Playing on a phone: which keyboard an answer field opens, whether the answer
 * can be typed on it, and whether the formula headline fits.
 *
 * Stig 2 used to open a decimal keypad for every question. Two of its seven
 * conversion types (moles to molecules, moles to atoms of one element) have
 * Avogadro-scale answers, and a decimal keypad has no `e`, `×` or `^` — the
 * only route to a correct answer on a phone was typing all 24 digits. They then
 * got the full keyboard and an example, `2,5e20`, in a notation no student has
 * met; since 2026-12-26 a count is two fields, the digits and a power of ten,
 * and both can be written on the keypad.
 */

import { describe, it, expect } from 'vitest';

import { formulaSizeClass } from '../components/Level1';
import { generateAllProblems, generateProblem, isCount, type ConvType } from '../components/Level2';
import { COMPOUNDS } from '../data/compounds';
import { parseCount, parseScientificAnswer } from '../utils/parseAnswer';

const ALL_TYPES: ConvType[] = [
  'mass_to_moles',
  'moles_to_mass',
  'moles_to_particles',
  'particles_to_moles',
  'moles_to_element_atoms',
  'moles_to_gas_volume',
  'gas_volume_to_moles',
];

/** Characters a phone's decimal keypad offers (digits and both separators). */
const DECIMAL_KEYPAD = /^[0-9.,-]*$/;

/** A count as its two fields hold it: `1,204` and `24`. */
function asTwoFields(value: number): [string, string] {
  const [digits, exponent] = value.toExponential(3).split('e');
  return [digits.replace('.', ','), String(Number(exponent))];
}

describe('Stig 2 answer fields', () => {
  it('gives every count of particles two fields, and every other answer one', () => {
    for (const compound of COMPOUNDS) {
      for (const type of ALL_TYPES) {
        const problem = generateProblem(compound, type);
        // `moles_to_element_atoms` of a formula with no subscript is asked as molecules.
        const counts = type === 'moles_to_particles' || type === 'moles_to_element_atoms';
        expect(isCount(problem.correctAnswer), `${type} on ${compound.formula}`).toBe(counts);
      }
    }
  });

  it('can grade a correct answer typed on a keypad', () => {
    for (let run = 0; run < 20; run++) {
      for (const problem of generateAllProblems()) {
        const answer = problem.correctAnswer;
        // Four significant figures with a decimal comma: keypad characters only.
        const typed = isCount(answer)
          ? asTwoFields(answer)
          : [String(Number(answer.toPrecision(4))).replace('.', ',')];
        for (const part of typed) expect(part, problem.questionText).toMatch(DECIMAL_KEYPAD);
        const read = isCount(answer)
          ? parseCount(typed[0], typed[1])
          : parseScientificAnswer(typed[0]);
        expect(read, typed.join(' ')).not.toBeNull();
        expect(Math.abs((read as number) - answer) / answer).toBeLessThanOrEqual(0.05);
      }
    }
  });
});

describe('a count written in two fields', () => {
  it('is read with its power, with the minus sign of either keyboard', () => {
    expect(parseCount('2,5', '20')).toBeCloseTo(2.5e20, -15);
    expect(parseCount('2,5', '-3')).toBeCloseTo(0.0025, 9);
    expect(parseCount('2,5', '\u22123')).toBeCloseTo(0.0025, 9);
    expect(parseCount('1200', '')).toBe(1200);
  });

  it('is read when it is written whole in the first field', () => {
    expect(parseCount('3,5 × 10²³', '')).toBeCloseTo(3.5e23, -18);
    expect(parseCount('3,5e23', '')).toBeCloseTo(3.5e23, -18);
  });

  it('is asked for again when it is written twice, or half', () => {
    expect(parseCount('3,5 × 10²³', '23')).toBeNull();
    expect(parseCount('3,5 × 10', '')).toBeNull();
    expect(parseCount('', '23')).toBeNull();
    expect(parseCount('3,5', 'x')).toBeNull();
  });
});

describe('Stig 1 formula headline', () => {
  it('starts every hydrate at the smallest size, since text-5xl splits it mid-formula', () => {
    const hydrates = COMPOUNDS.filter((c) => c.formula.includes('·'));
    expect(hydrates.length).toBeGreaterThan(0);
    for (const c of hydrates) {
      expect(formulaSizeClass(c.formula).split(' ')[0], c.formula).toBe('text-3xl');
    }
  });

  it('keeps text-5xl from sm up for every formula, so the desktop layout is unchanged', () => {
    for (const c of COMPOUNDS) {
      // Classes run from the narrowest screen up, and every breakpoint in them
      // is at or below sm, so the last one is what sm and wider render.
      const classes = formulaSizeClass(c.formula).split(' ');
      expect(classes.at(-1)?.split(':').at(-1), c.formula).toBe('text-5xl');
      for (const cls of classes.slice(0, -1)) {
        expect(cls, c.formula).toMatch(/^(text-[34]xl|min-\[360px\]:text-[45]xl)$/);
      }
    }
  });

  it('leaves short formulas at text-5xl on every screen', () => {
    for (const formula of ['H₂O', 'CO₂', 'NaCl', 'CaCO₃', 'NaHCO₃']) {
      expect(formulaSizeClass(formula)).toBe('text-5xl');
    }
  });
});
