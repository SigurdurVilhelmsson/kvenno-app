import { describe, it, expect } from 'vitest';

import { countSignificantFigures } from '../utils/scoring';
import { parseUnit, predictResultingUnit } from '../utils/unitConversion';

// ---------------------------------------------------------------------------
// unitConversion.ts
// ---------------------------------------------------------------------------

describe('parseUnit', () => {
  it('should parse a simple unit with no denominator', () => {
    expect(parseUnit('g')).toEqual({ numerator: 'g', denominator: null });
  });

  it('should parse a compound unit with a slash', () => {
    expect(parseUnit('km/klst')).toEqual({ numerator: 'km', denominator: 'klst' });
  });

  it('should trim whitespace around numerator and denominator', () => {
    expect(parseUnit('  km / klst  ')).toEqual({ numerator: 'km', denominator: 'klst' });
  });

  it('should trim whitespace on a simple unit', () => {
    expect(parseUnit('  mol  ')).toEqual({ numerator: 'mol', denominator: null });
  });
});

describe('predictResultingUnit', () => {
  it('should cancel a simple unit when factor denominator matches', () => {
    // km * (1000 m / 1 km) => m
    const result = predictResultingUnit('km', { num: '1000 m', den: '1 km', units: ['m', 'km'] });
    expect(result).toBe('m');
  });

  it('should create a compound unit when no cancellation occurs on a simple unit', () => {
    // g * (1000 mL / 1 L) => g·mL/L (no cancellation)
    const result = predictResultingUnit('g', { num: '1000 mL', den: '1 L', units: ['mL', 'L'] });
    expect(result).toBe('g·mL/L');
  });

  it('should cancel numerator in compound unit and replace with factor numerator', () => {
    // km/klst * (1000 m / 1 km): km cancels with km, leaving m/klst
    const result = predictResultingUnit('km/klst', {
      num: '1000 m',
      den: '1 km',
      units: ['m', 'km'],
    });
    expect(result).toBe('m/klst');
  });

  it('should cancel denominator in compound unit when factor numerator matches', () => {
    // m/s * (3600 s / 1 klst): s cancels with s, leaving m/klst
    const result = predictResultingUnit('m/s', {
      num: '3600 s',
      den: '1 klst',
      units: ['s', 'klst'],
    });
    expect(result).toBe('m/klst');
  });

  it('should create compound denominators when no cancellation in denominator', () => {
    // m/s * (1 klst / 60 mín) => m/s·mín (multiply denominators, no numerator cancel)
    const result = predictResultingUnit('m/s', {
      num: '1 klst',
      den: '60 mín',
      units: ['klst', 'mín'],
    });
    expect(result).toBe('m·klst/s·mín');
  });

  it('should cancel matching units across numerator and denominator', () => {
    // m/km * (1000 m / 1 km): no cross-cancellation (m≠km), so result is m·m/km·km
    const result = predictResultingUnit('m/km', { num: '1000 m', den: '1 km', units: ['m', 'km'] });
    expect(result).toBe('m·m/km·km');
  });
});

// ---------------------------------------------------------------------------
// scoring.ts
// ---------------------------------------------------------------------------

describe('countSignificantFigures', () => {
  it('should count sig figs in a simple integer', () => {
    expect(countSignificantFigures('123')).toBe(3);
  });

  it('should count sig figs ignoring leading zeros in an integer', () => {
    expect(countSignificantFigures('00456')).toBe(3);
  });

  it('should count all digits in a decimal number', () => {
    expect(countSignificantFigures('1.50')).toBe(3);
  });

  it('should not count leading zeros in decimals', () => {
    // 0.0045 => leading zeros (0.00) are not significant, only 45 count
    expect(countSignificantFigures('0.0045')).toBe(2);
  });

  it('should handle scientific notation by counting only the base', () => {
    // 1.08e12 => base is "1.08" => 3 sig figs
    expect(countSignificantFigures('1.08e12')).toBe(3);
  });

  it('should handle uppercase E in scientific notation', () => {
    expect(countSignificantFigures('2.5E8')).toBe(2);
  });

  it('should handle a negative number', () => {
    expect(countSignificantFigures('-3.14')).toBe(3);
  });

  it('should handle a number with trailing zeros after decimal', () => {
    expect(countSignificantFigures('10.00')).toBe(4);
  });

  it('should handle a simple integer with trailing zeros (ambiguous case)', () => {
    // Without decimal point, trailing zeros are not significant: 100 => 1 sig fig
    expect(countSignificantFigures('100')).toBe(1);
  });

  it('should handle single digit', () => {
    expect(countSignificantFigures('5')).toBe(1);
  });

  it('should trim whitespace before processing', () => {
    expect(countSignificantFigures('  2.50  ')).toBe(3);
  });
});
