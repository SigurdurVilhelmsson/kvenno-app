import { describe, expect, it } from 'vitest';

import { deltaNGas } from '@shared/engine/equilibrium';

import { COUPLED_PROBLEMS } from '../data/coupled';
import { BEITA_PROBLEMS, DIRECTION_PROBLEMS, KP_PROBLEMS } from '../data/problems';
import { REACTIONS } from '../data/reactions';
import {
  deltaNLine,
  equationInX,
  given,
  kelvinLine,
  kpLine,
  power,
  quotientLine,
  routeLine,
  written,
  writtenEntry,
  writtenK,
} from '../engine/written';
import { halfUnit, sides, workOut } from './calculator';

/** The right-hand side of a line is what its left-hand side comes to, as printed. */
function holds(line: string, name: string) {
  const [sum, printed] = sides(line);
  expect(printed, name).toBeTruthy();
  expect(Math.abs(workOut(sum) - workOut(printed)), `${name}: ${line}`).toBeLessThanOrEqual(
    halfUnit(printed) * 1.0001
  );
}

describe('how a number is written', () => {
  it('is a plain decimal from 0,01 up to 1000, and a power of ten outside that', () => {
    expect(written(0.64, 2)).toBe('0,64');
    expect(written(0.64, 3)).toBe('0,640');
    expect(written(160, 3)).toBe('160');
    expect(written(0.01, 2)).toBe('0,010');
    expect(written(0.00999, 2)).toBe('0,010');
    expect(written(0.0041, 2)).toBe('4,1 × 10⁻³');
    expect(written(1234, 2)).toBe('1,2 × 10³');
    expect(written(0, 3)).toBe('0');
    expect(written(Infinity, 3)).toBe('∞');
  });

  it('gives a stored amount at least two figures', () => {
    expect(given(0.5)).toBe('0,50');
    expect(given(0.004)).toBe('0,0040');
    expect(given(0.781)).toBe('0,781');
    expect(given(1)).toBe('1,0');
    expect(given(0)).toBe('0');
  });

  it('writes a power of ten after the plain number an entry asks for, and once where they agree', () => {
    expect(writtenEntry(0.14, 2)).toBe('0,14 = 1,4 × 10⁻¹');
    expect(writtenEntry(0.00014, 2)).toBe('1,4 × 10⁻⁴');
    expect(writtenEntry(6.54, 3)).toBe('6,54 = 6,54 × 10⁰, því 10⁰ = 1');
  });

  it('writes no power of one', () => {
    expect([1, 2, 3, -2, -1].map(power)).toEqual(['', '²', '³', '⁻²', '⁻¹']);
  });

  it('writes every constant as the number it is', () => {
    for (const reaction of REACTIONS) {
      if (!reaction.constant) continue;
      const { value } = reaction.constant;
      expect(Math.abs(workOut(writtenK(value)) / value - 1), reaction.id).toBeLessThan(1e-9);
    }
  });
});

describe('the sums under a verdict', () => {
  it('Q follows from the amounts the student was given', () => {
    for (const p of DIRECTION_PROBLEMS) {
      if (!Number.isFinite(p.q)) continue;
      holds(quotientLine(p.reaction, p.amounts, p.q), p.id);
    }
  });

  it('Kp follows from Δn and T, and each of those from the equation and the temperature', () => {
    for (const p of KP_PROBLEMS) {
      holds(deltaNLine(p.reaction), `${p.id}, Δn`);
      expect(workOut(sides(deltaNLine(p.reaction))[1])).toBe(deltaNGas(p.reaction));
      const kelvin = sides(kelvinLine(p.temperatureC).replace(' K', ''));
      expect(workOut(kelvin[0]), `${p.id}, T`).toBeCloseTo(workOut(kelvin[1]), 9);
      holds(kpLine(p.reaction, p.kc, p.temperatureC), `${p.id}, Kp`);
      expect(kpLine(p.reaction, p.kc, p.temperatureC), p.id).toContain(kelvin[1]);
    }
  });

  it('K for a target equation follows from the constants on the cards', () => {
    for (const p of COUPLED_PROBLEMS) {
      const line = routeLine(p.route, p.result.constant!.value);
      holds(line, p.id);
      for (const step of p.route) {
        expect(line, p.id).toContain(writtenK(step.reaction.constant!.value));
      }
    }
  });

  it("x solves the equation written under a problem's table", () => {
    for (const p of BEITA_PROBLEMS) {
      const k = p.reaction.constant!.value;
      const backwards = p.result.direction === 'afturabak';
      const line = equationInX(p.reaction, p.initial, k, backwards);
      const [left, right] = sides(line);
      const x = Math.abs(p.result.extent);
      expect(Math.abs(workOut(left, x) / workOut(right) - 1), `${p.id}: ${line}`).toBeLessThan(
        1e-6
      );
    }
  });
});
