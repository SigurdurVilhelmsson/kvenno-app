import { describe, expect, it } from 'vitest';

import {
  ELECTRONEGATIVITY,
  electronegativity,
  electronegativityDifference,
} from '../electronegativity';

/**
 * The rows are read by hand from the book's figure (m68738), whose spoken summary gives no
 * number. The book's text does: it works differences out of the same figure and prints them, so
 * a slip in a row shows here as a difference that no longer comes out.
 */
describe("electronegativities from the book's figure", () => {
  it('gives every difference the book works out in its text', () => {
    // „Algildi rafneikvæðnismunarins … H–H, H–Cl og Na–Cl eru 0, 0,9 og 2,1“; „H- og F-atómin í
    // HF [hafa] rafneikvæðnimun upp á 1,9 og N- og H-atómin í NH₃ mun upp á 0,9“; the table of
    // C–C 0,0, C–H 0,4, Si–C 0,7 and Si–O 1,7.
    expect(electronegativityDifference('H', 'H')).toBe(0);
    expect(electronegativityDifference('H', 'Cl')).toBe(0.9);
    expect(electronegativityDifference('Na', 'Cl')).toBe(2.1);
    expect(electronegativityDifference('H', 'F')).toBe(1.9);
    expect(electronegativityDifference('N', 'H')).toBe(0.9);
    expect(electronegativityDifference('C', 'C')).toBe(0);
    expect(electronegativityDifference('C', 'H')).toBe(0.4);
    expect(electronegativityDifference('Si', 'C')).toBe(0.7);
    expect(electronegativityDifference('Si', 'O')).toBe(1.7);
  });

  it('has flúor highest, at the 4,0 the text names', () => {
    expect(ELECTRONEGATIVITY.F).toBe(4.0);
    for (const value of Object.values(ELECTRONEGATIVITY)) expect(value).toBeLessThanOrEqual(4.0);
  });

  it('carries one decimal a row, as the figure does', () => {
    for (const [symbol, value] of Object.entries(ELECTRONEGATIVITY)) {
      expect(Math.round(value * 10) / 10, symbol).toBe(value);
      expect(value, symbol).toBeGreaterThan(0.6);
    }
  });

  it('is the same whichever atom is named first, and free of float noise', () => {
    expect(electronegativityDifference('O', 'H')).toBe(1.4);
    expect(electronegativityDifference('H', 'O')).toBe(1.4);
  });

  it('refuses an atom the table has no row for', () => {
    expect(() => electronegativity('Xe')).toThrow(/No electronegativity for Xe/);
    expect(() => electronegativityDifference('C', 'Xe')).toThrow();
  });
});
