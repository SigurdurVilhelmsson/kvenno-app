import { describe, expect, it } from 'vitest';

import {
  CARBONATE,
  CARBONATE_EXPECTED,
  CC_BONDS,
  CO_BONDS,
  TENGIN_STEPS,
  TENGIN_SUMMARY,
  TWICE_SINGLE,
  angstrom,
} from '../data/tengin';
import { chargeLines, electronCount, everyOctet } from '../utils/formalCharge';

/**
 * Kanna's three predictions on measured bonds. The numbers are the book's table (Efnafræði 2e,
 * kafli 7, average bond lengths and bond energies); what happens is worked out from them
 * wherever the table decides it, so a changed number cannot leave a stale answer behind.
 */

const step = (id: (typeof TENGIN_STEPS)[number]['id']) => TENGIN_STEPS.find((s) => s.id === id)!;

describe('the table', () => {
  it("is the book's five rows", () => {
    expect(CC_BONDS.map((b) => [b.sign, b.length, b.energy])).toEqual([
      ['C–C', 1.54, 345],
      ['C=C', 1.34, 611],
      ['C≡C', 1.2, 837],
    ]);
    expect(CO_BONDS.map((b) => [b.sign, b.length, b.energy])).toEqual([
      ['C–O', 1.43, 350],
      ['C=O', 1.23, 741],
    ]);
  });

  it('a bond of more pairs is shorter and stronger, in both families', () => {
    for (const bonds of [CC_BONDS, CO_BONDS]) {
      for (let i = 1; i < bonds.length; i++) {
        expect(bonds[i].pairs).toBeGreaterThan(bonds[i - 1].pairs);
        expect(bonds[i].length).toBeLessThan(bonds[i - 1].length);
        expect(bonds[i].energy).toBeGreaterThan(bonds[i - 1].energy);
      }
    }
  });

  it('prints a length to two decimals with a comma', () => {
    expect(angstrom(1.2)).toBe('1,20 Å');
    expect(angstrom(1.54)).toBe('1,54 Å');
  });
});

describe('the three predictions', () => {
  it('are three, each with an outcome among three or four different options', () => {
    expect(TENGIN_STEPS.map((s) => s.id)).toEqual(['lengd', 'orka', 'karbonat']);
    for (const s of TENGIN_STEPS) {
      expect(s.options.length).toBeGreaterThanOrEqual(3);
      expect(s.options.length).toBeLessThanOrEqual(4);
      expect(new Set(s.options.map((o) => o.id)).size).toBe(s.options.length);
      expect(new Set(s.options.map((o) => o.label)).size).toBe(s.options.length);
      expect(s.options.map((o) => o.id)).toContain(s.outcome);
    }
  });

  it('the shortest bond is the one the table says', () => {
    const shortest = [...CC_BONDS].sort((a, b) => a.length - b.length)[0];
    const option = step('lengd').options.find((o) => o.id === step('lengd').outcome)!;
    expect(option.label).toContain(shortest.sign);
    expect(shortest.sign).toBe('C≡C');
  });

  it("the double bond's energy lies where the table puts it: over one single bond, under two", () => {
    const [single, double] = CC_BONDS;
    expect(TWICE_SINGLE).toBe(2 * single.energy);
    expect(double.energy).toBeGreaterThan(single.energy);
    expect(double.energy).toBeLessThan(TWICE_SINGLE);
    expect(step('orka').outcome).toBe('milli');
    const option = step('orka').options.find((o) => o.id === 'milli')!;
    expect(option.label).toContain(String(single.energy));
    expect(option.label).toContain(String(TWICE_SINGLE));
    // The explanation shows the sum it argues from.
    expect(step('orka').explanation).toContain(`2 · ${single.energy} = ${TWICE_SINGLE}`);
    expect(step('orka').explanation).toContain(`${double.energy} kJ/mól`);
  });

  it('no set-up or option gives its own answer away', () => {
    // The lengths are what the first prediction is about: they come with the outcome.
    const lengd = step('lengd');
    for (const bond of CC_BONDS) {
      expect(lengd.setup).not.toContain(angstrom(bond.length));
      for (const o of lengd.options) expect(o.label).not.toContain(angstrom(bond.length));
    }
    // The double bond's energy is what the second is about.
    const orka = step('orka');
    expect(orka.setup).not.toContain(String(CC_BONDS[1].energy));
    for (const o of orka.options) expect(o.label).not.toContain(String(CC_BONDS[1].energy));
    // The third set-up says what one formula would give, never what is measured.
    expect(step('karbonat').setup).not.toMatch(/eins|jafnl/);
  });

  it('the carbonate formula is a true Lewis formula of the ion', () => {
    expect(everyOctet(CARBONATE)).toBe(true);
    // C 4 + 3 · O 6 + 2 for the charge.
    expect(electronCount(CARBONATE)).toBe(24);
    const charges = chargeLines(CARBONATE).map((line) => line.charge);
    expect(charges.reduce((sum, c) => sum + c, 0)).toBe(CARBONATE.ionCharge);
  });

  it('one formula would give one short bond and two long, which is not what is measured', () => {
    expect(CARBONATE_EXPECTED.map((b) => b.sign)).toEqual(['C=O', 'C–O', 'C–O']);
    expect(step('karbonat').outcome).toBe('jofn');
    // The book gives no measured length for the ion's bonds, so none is printed.
    expect(step('karbonat').explanation).not.toMatch(/\d,\d+ Å/);
    expect(TENGIN_SUMMARY).not.toMatch(/\d,\d+ Å/);
  });

  it('writes every number with a decimal comma and the unit as the book does', () => {
    const text = TENGIN_STEPS.flatMap((s) => [
      s.setup,
      s.question,
      s.explanation,
      ...s.options.map((o) => o.label),
    ]).join(' ');
    expect(text).not.toMatch(/\d\.\d/);
    expect(text).not.toMatch(/kJ\/mol\b/);
    expect(text).toContain('kJ/mól');
  });
});
