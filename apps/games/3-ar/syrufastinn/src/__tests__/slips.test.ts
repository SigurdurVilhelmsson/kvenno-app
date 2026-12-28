import { describe, expect, it } from 'vitest';

import { formatScientific } from '@shared/utils';

import { APPLY_PROBLEMS, PRACTICE_PROBLEMS, gradeApply } from '../data/problems';
import { PH_TOLERANCE, isAbsolutelyClose, isRelativelyClose } from '../engine/grade';
import { solveWeakAcid } from '../engine/ka';
import {
  PH_METHOD,
  PH_SLIP_TEXT,
  X_METHOD,
  X_SLIP_TEXT,
  matchSlip,
  phSlip,
  xSlip,
} from '../engine/slips';

/**
 * What a first wrong verdict says.
 *
 * It may not give the answer (`docs/game-ux-standard.md`), so it names the
 * mistake where the number typed is the number a known mistake gives, and the
 * method otherwise. These tests hold three things for every problem the game
 * poses: a slip is read only off the number that slip gives, every such number
 * is one the game grades wrong, and no sentence a first verdict can show prints
 * the answer.
 */

const sup = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** Every number a text prints, `1,8 × 10⁻⁵` and `2,87` alike, as numbers. */
function numbersIn(text: string): number[] {
  return [...text.matchAll(/(\d+(?:,\d+)?)(?: × 10(⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+))?/gu)].map((m) => {
    const power = m[2]
      ? Number([...m[2]].map((c) => (c === '⁻' ? '-' : String(sup.indexOf(c)))).join(''))
      : 0;
    return Number(m[1].replace(',', '.')) * 10 ** power;
  });
}

describe('Part 2: a wrong x', () => {
  const cases = PRACTICE_PROBLEMS.map((p) => ({
    p,
    x: solveWeakAcid(p.acid.ka, p.concentration).hApprox,
  }));

  it('reads the forgotten root, C itself and a wrong power of ten off the number', () => {
    for (const { p, x } of cases) {
      const read = (value: number) => xSlip(value, p.acid.ka, p.concentration, x);
      expect(read(p.acid.ka * p.concentration), p.id).toBe('rotin');
      expect(read(p.concentration), p.id).toBe('styrkurinn');
      expect(read(x * 10), p.id).toBe('veldisvisir');
      expect(read(x / 100), p.id).toBe('veldisvisir');
      // The sign of the exponent turned: 1,3e3 for 1,3e-3.
      expect(read(x * 10 ** (-2 * Math.floor(Math.log10(x)))), p.id).toBe('veldisvisir');
    }
  });

  it('accuses nobody whose number is only rounded or simply off', () => {
    for (const { p, x } of cases) {
      const read = (value: number) => xSlip(value, p.acid.ka, p.concentration, x);
      for (const value of [x * 3, x * 0.7, x * 1.2, 99, 0, -x, Number.NaN]) {
        expect(read(value), `${p.id}: ${value}`).toBeNull();
      }
    }
  });

  it('names only numbers that are graded wrong', () => {
    for (const { p, x } of cases) {
      for (const value of [p.acid.ka * p.concentration, p.concentration, x * 10, x / 100]) {
        expect(isRelativelyClose(value, x, 0.02), `${p.id}: ${value}`).toBe(false);
      }
    }
  });

  it('prints no x in what a first verdict says', () => {
    const texts = [X_METHOD, ...Object.values(X_SLIP_TEXT)];
    for (const { p, x } of cases) {
      for (const text of texts) {
        expect(text, p.id).not.toContain(formatScientific(x, 3));
        for (const n of numbersIn(text)) {
          expect(isRelativelyClose(n, x, 0.02), `${p.id}: ${n} in "${text}"`).toBe(false);
        }
      }
    }
  });
});

describe('Part 2: a wrong pH', () => {
  const cases = PRACTICE_PROBLEMS.map((p) => ({
    p,
    h: solveWeakAcid(p.acid.ka, p.concentration).hApprox,
  }));

  it('reads the forgotten minus, [H⁺] itself and the natural logarithm off the number', () => {
    for (const { p, h } of cases) {
      expect(phSlip(-p.answer, h), p.id).toBe('minus');
      expect(phSlip(h, h), p.id).toBe('styrkur');
      expect(phSlip(-Math.log(h), h), p.id).toBe('ln');
    }
  });

  it('gives a positive wrong pH the method, since the number does not say which mistake', () => {
    for (const { p, h } of cases) {
      for (const value of [14 - p.answer, p.answer + 1, p.answer / 2, 99, Number.NaN]) {
        expect(phSlip(value, h), `${p.id}: ${value}`).toBeNull();
      }
    }
  });

  it('names only numbers that are graded wrong', () => {
    for (const { p, h } of cases) {
      for (const value of [-p.answer, h, -Math.log(h)]) {
        expect(isAbsolutelyClose(value, p.answer, PH_TOLERANCE), `${p.id}: ${value}`).toBe(false);
      }
    }
  });

  it('prints no pH in what a first verdict says', () => {
    const texts = [PH_METHOD, ...Object.values(PH_SLIP_TEXT)];
    for (const { p } of cases) {
      for (const text of texts) {
        for (const n of numbersIn(text)) {
          expect(isAbsolutelyClose(n, p.answer, PH_TOLERANCE), `${p.id}: ${n}`).toBe(false);
        }
      }
    }
  });
});

describe('Part 3: the mistakes each problem names', () => {
  it('names at least one on every problem', () => {
    for (const p of APPLY_PROBLEMS) expect(p.slips.length, p.id).toBeGreaterThan(0);
  });

  it('names only numbers that are graded wrong', () => {
    for (const p of APPLY_PROBLEMS) {
      for (const slip of p.slips) {
        expect(gradeApply(p, slip.value), `${p.id}: ${slip.value}`).toBe(false);
      }
    }
  });

  it('reads each mistake off its own number and no other', () => {
    for (const p of APPLY_PROBLEMS) {
      for (const slip of p.slips) {
        expect(matchSlip(slip.value, p.slips), `${p.id}: ${slip.value}`).toBe(slip);
      }
      // Nothing is read off the right answer, a rounding of it or a plain miss.
      for (const value of [p.answer, p.answer * 1.3, 99, Number.NaN]) {
        expect(matchSlip(value, p.slips), `${p.id}: ${value}`).toBeNull();
      }
    }
  });

  it('reads √(Ka · C) off every rule-breaker, the mistake the section is there for', () => {
    const breakers = APPLY_PROBLEMS.filter((p) => !p.approximationValid);
    expect(breakers).toHaveLength(3);
    for (const p of breakers) {
      const approx = solveWeakAcid(p.acid!.ka, p.concentration).pHApprox;
      expect(gradeApply(p, approx), p.id).toBe(false);
      const slip = matchSlip(approx, p.slips);
      expect(slip?.text, p.id).toMatch(/√\(Ka · C\)/);
      expect(slip?.text, p.id).toMatch(/x² \+ Ka·x − Ka·C = 0/);
    }
  });

  it('prints the answer in no sentence a first verdict can show', () => {
    for (const p of APPLY_PROBLEMS) {
      for (const text of [p.method, ...p.slips.map((slip) => slip.text)]) {
        expect(text, p.id).not.toContain(p.answerText);
        for (const n of numbersIn(text)) {
          expect(gradeApply(p, n), `${p.id}: ${n} in "${text}"`).toBe(false);
        }
      }
    }
  });

  it('prints an answer the game itself grades right', () => {
    for (const p of APPLY_PROBLEMS) {
      const printed = numbersIn(p.answerText.replace(/^\p{L}+ = /u, ''));
      expect(printed, `${p.id}: ${p.answerText}`).toHaveLength(1);
      expect(gradeApply(p, printed[0]), `${p.id}: ${p.answerText}`).toBe(true);
    }
  });

  it('writes every number with the decimal comma', () => {
    for (const p of APPLY_PROBLEMS) {
      const text = [p.method, p.answerText, ...p.slips.map((slip) => slip.text)].join(' ');
      expect(text.match(/\d\.\d/), p.id).toBeNull();
    }
  });
});
