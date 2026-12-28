import { describe, expect, it } from 'vitest';

import { reactionEnthalpy } from '@shared/data/thermo';

import { ETHENE_FROM_FORMATION, TENGJAORKA_PROBLEMS } from '../data/tengjaorka';
import { VARMAMAELINGAR_PROBLEMS } from '../data/varmamaelingar';
import {
  BOND_ENERGY,
  SPECIFIC_HEAT,
  bondEnthalpy,
  finalTemperature,
  within,
} from '../engine/varmi';

const ALL = [...VARMAMAELINGAR_PROBLEMS, ...TENGJAORKA_PROBLEMS];
const byId = (id: string) => ALL.find((p) => p.id === id)!;

describe('Varmamælingar and Tengjaorka: the book’s numbers', () => {
  it('carries the book’s specific heats and bond energies', () => {
    // ch05/m68724 and ch07/m68741.
    expect(SPECIFIC_HEAT).toMatchObject({ vatn: 4.184, al: 0.897, jarn: 0.449, kopar: 0.385 });
    expect(BOND_ENERGY).toMatchObject({
      'H–H': 436,
      'C–H': 415,
      'O–H': 464,
      'H–Cl': 432,
      'Cl–Cl': 243,
      'C=C': 611,
      'C≡O': 1080,
    });
  });

  it('reproduces every answer the book prints, to the 1 % the screen grades to', () => {
    const book: Record<string, number> = {
      ponnu: 50.7, // 5,07 × 10⁴ J
      'othekktur-malmur': 0.451,
      steypustyrktarjarn: 248,
      koparstykki: 38.7,
      hlutleysing: -2.9,
      kcl: 1.33,
      glukosi: -48.8,
      metanol: -107,
      etanol: -35,
      // The exercises after the chapter. It prints the first three; the fourth, which has no
      // printed answer, is 611 + 436 − 345 − 2 × 415.
      hbr: -114,
      'metan-jod': 30,
      'etylen-bruni': -1055,
      etan: -128,
    };
    for (const p of ALL) expect(within(p.answer, book[p.id]), p.id).toBe(true);
    expect(Object.keys(book).sort()).toEqual(ALL.map((p) => p.id).sort());
  });

  it('agrees with the formation enthalpy of HCl, as the teaching page says', () => {
    // 2 × −92,307 = −184,6 kJ from appendix G, against −185 from bond energies.
    const estimate = bondEnthalpy(
      [
        ['H–H', 1],
        ['Cl–Cl', 1],
      ],
      [['H–Cl', 2]]
    );
    expect(estimate).toBe(-185);
    const hcl = [{ formula: 'HCl', phase: 'g' as const, coefficient: 2 }];
    expect(reactionEnthalpy([], hcl)).toBeCloseTo(-184.6, 1);
  });

  it('poses no reaction the teaching page has worked out', () => {
    expect(ALL.some((p) => p.setting.includes('HCl(g)'))).toBe(false);
  });

  it('says how far the estimate is from the formation enthalpies where it is far', () => {
    expect(Math.round(ETHENE_FROM_FORMATION)).toBe(-1323);
    const steps = byId('etylen-bruni').steps;
    expect(steps[steps.length - 1]).toContain('−1323 kJ');
  });

  it('has one reaction that takes up heat, printed with its plus sign', () => {
    const taken = TENGJAORKA_PROBLEMS.filter((p) => p.answer > 0);
    expect(taken.map((p) => p.answerText)).toEqual(['+30']);
  });

  it('prints a real minus sign, not a hyphen', () => {
    for (const p of ALL) expect([p.answerText, ...p.steps].join(' '), p.id).not.toMatch(/-\d/);
  });

  it('balances the heat in the two-body problems', () => {
    const tf = finalTemperature([
      { massG: 248, c: SPECIFIC_HEAT.kopar, t: 314 },
      { massG: 390, c: SPECIFIC_HEAT.vatn, t: 22.6 },
    ]);
    expect(
      248 * SPECIFIC_HEAT.kopar * (tf - 314) + 390 * SPECIFIC_HEAT.vatn * (tf - 22.6)
    ).toBeCloseTo(0, 6);
  });

  it('sums bonds broken minus bonds formed', () => {
    expect(bondEnthalpy([['H–H', 1]], [])).toBe(436);
    expect(bondEnthalpy([], [['H–H', 1]])).toBe(-436);
  });

  it('rejects 0, double, half, NaN and every slip on every problem', () => {
    for (const p of ALL) {
      for (const wrong of [0, 2 * p.answer, p.answer / 2, NaN])
        expect(within(wrong, p.answer), `${p.id}: ${wrong}`).toBe(false);
      for (const s of p.slips) expect(within(s.value, p.answer), `${p.id}: ${s.text}`).toBe(false);
    }
  });

  it('prints every number with a decimal comma', () => {
    for (const p of ALL) {
      const text = [p.setting, ...p.given, p.question, p.answerText, ...p.steps].join(' ');
      expect(text, p.id).not.toMatch(/\d\.\d/);
    }
  });
});
