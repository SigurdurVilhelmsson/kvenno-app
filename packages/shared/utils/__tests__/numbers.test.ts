import { describe, it, expect } from 'vitest';

import {
  counted,
  countForm,
  parseStudentNumber,
  formatDecimal,
  normaliseMinus,
  printDecimal,
  DECIMAL_INPUT_PROPS,
} from '../numbers';

describe('parseStudentNumber', () => {
  it('reads the Icelandic decimal comma', () => {
    // parseFloat('0,5') is 0 — the defect this exists to fix.
    expect(parseStudentNumber('0,5')).toBe(0.5);
    expect(parseStudentNumber('18,02')).toBe(18.02);
    expect(parseStudentNumber('-33,5')).toBe(-33.5);
  });

  it('still reads a full stop, for a student on a different keyboard', () => {
    expect(parseStudentNumber('0.5')).toBe(0.5);
    expect(parseStudentNumber('18.02')).toBe(18.02);
  });

  it("reads the book's unambiguous thousands forms, and keeps a lone d.ddd a decimal", () => {
    // Decisions item 5 (b), 2026-10-02. Both of these used to read as their first group.
    expect(parseStudentNumber('1.000.000')).toBe(1_000_000);
    expect(parseStudentNumber('2.219,2')).toBe(2219.2);
    expect(parseStudentNumber('12.345.678,9')).toBe(12_345_678.9);
    expect(parseStudentNumber('-1.000,5')).toBe(-1000.5);
    // A unit after it reads as it always has.
    expect(parseStudentNumber('1.300,5 g')).toBe(1300.5);
    // A lone group stays a decimal point: the book also writes 1,008.
    expect(parseStudentNumber('1.300')).toBe(1.3);
    expect(parseStudentNumber('1.008')).toBe(1.008);
  });

  it('refuses a mix of marks no reading makes safe', () => {
    expect(parseStudentNumber('1.30,5')).toBeNaN();
    expect(parseStudentNumber('1,300.5')).toBeNaN();
    expect(parseStudentNumber('1.2.3')).toBeNaN();
  });

  it('reads whole numbers and scientific notation', () => {
    expect(parseStudentNumber('12')).toBe(12);
    expect(parseStudentNumber('4.2e5')).toBe(420000);
    expect(parseStudentNumber('6,022e23')).toBe(6.022e23);
  });

  it('reads a thousands space, including the ones a paste carries', () => {
    expect(parseStudentNumber('1 234,5')).toBe(1234.5);
    expect(parseStudentNumber('1 234,5')).toBe(1234.5);
    expect(parseStudentNumber('1 234,5')).toBe(1234.5);
    expect(parseStudentNumber('  7,5  ')).toBe(7.5);
  });

  it('returns NaN for nothing, rather than zero', () => {
    // Number('') is 0, which would grade an empty box as a correct zero.
    expect(parseStudentNumber('')).toBeNaN();
    expect(parseStudentNumber('   ')).toBeNaN();
    expect(parseStudentNumber('svar')).toBeNaN();
  });

  it('reads the typographic minus the screens print', () => {
    // parseFloat stops at U+2212: a pasted −8,9 read as nothing, and 1,84e−5
    // read as 1,84 — a number 10⁵ times too big, graded as if typed.
    expect(parseStudentNumber('\u22128,9')).toBe(-8.9);
    expect(parseStudentNumber('\u2212 8,9')).toBe(-8.9);
    expect(parseStudentNumber('1,84e\u22125')).toBe(1.84e-5);
  });

  it('reads an en dash as a minus only where a sign can stand', () => {
    // The textbook writes –196 °C and oxunartöluna –2 with an en dash.
    expect(parseStudentNumber('\u2013196')).toBe(-196);
    expect(parseStudentNumber('1,8e\u20135')).toBe(1.8e-5);
  });

  it('refuses a range rather than grading its lower bound', () => {
    // The textbook also writes ranges with an en dash (0,8–1,0 M), and
    // parseFloat read one as its first number.
    expect(parseStudentNumber('0,8\u20131,0')).toBeNaN();
    expect(parseStudentNumber('2\u20133')).toBeNaN();
    expect(parseStudentNumber('\u20132\u20133')).toBeNaN();
  });

  it('leaves the hyphen minus exactly as it was', () => {
    expect(parseStudentNumber('-8,9')).toBe(-8.9);
    expect(parseStudentNumber('1,84e-5')).toBe(1.84e-5);
    expect(parseStudentNumber('-')).toBeNaN();
  });

  it('reads text after the number as a unit', () => {
    expect(parseStudentNumber('4,64 g')).toBe(4.64);
    expect(parseStudentNumber('22,4 L/mól')).toBe(22.4);
    // A rate constant's unit carries digits, and starts with a letter.
    expect(parseStudentNumber('0,05 M-1s-1')).toBe(0.05);
    expect(parseStudentNumber('25 °C')).toBe(25);
    expect(parseStudentNumber('95 %')).toBe(95);
    // A bare trailing comma or point changes nothing (Markverðir stafir, rule 4).
    expect(parseStudentNumber('1200,')).toBe(1200);
    expect(parseStudentNumber('60.')).toBe(60);
  });

  it('refuses text that carries the number on, rather than grading its first part', () => {
    // 2026-10-23, item 5's trailing-text half. Each of these read as its first number.
    expect(parseStudentNumber('8,3 × 10²')).toBeNaN();
    expect(parseStudentNumber('8,3x10^2')).toBeNaN();
    expect(parseStudentNumber('8,3 * 10^2')).toBeNaN();
    expect(parseStudentNumber('1,5·10³')).toBeNaN();
    expect(parseStudentNumber('0,8-1,0')).toBeNaN();
    expect(parseStudentNumber('1,5,2')).toBeNaN();
    expect(parseStudentNumber('4,64/2')).toBeNaN();
    expect(parseStudentNumber('8,3²')).toBeNaN();
    // Scientific notation with an e is still read whole.
    expect(parseStudentNumber('8,3e2')).toBe(830);
  });

  it('offers text + decimal input, never type=number', () => {
    // type="number" discards the comma before any code sees it, so no amount
    // of normalising downstream can recover it.
    expect(DECIMAL_INPUT_PROPS.type).toBe('text');
    expect(DECIMAL_INPUT_PROPS.inputMode).toBe('decimal');
  });
});

describe('printDecimal', () => {
  it('prints a negative number with a real minus, and changes nothing else', () => {
    expect(printDecimal(-393.51)).toBe('−393,51');
    expect(printDecimal(-393.51, 1)).toBe('−393,5');
    for (const n of [0, 4.64, 1200, -0]) expect(printDecimal(n)).toBe(formatDecimal(n));
    expect(printDecimal(-0.04, 1)).toBe('0,0');
  });

  it('prints what a student can copy back into a field', () => {
    for (const n of [-393.51, -0.76, -1]) expect(parseStudentNumber(printDecimal(n))).toBe(n);
  });
});

describe('formatDecimal', () => {
  it('writes the Icelandic decimal comma', () => {
    expect(formatDecimal(4.6421, 2)).toBe('4,64');
    expect(formatDecimal(0.1, 3)).toBe('0,100');
    expect(formatDecimal(-0.2, 2)).toBe('-0,20');
  });

  it('never prints a negative zero', () => {
    // toFixed keeps the sign of what it rounds away: (-0.3).toFixed(0) is '-0'.
    expect(formatDecimal(-0.3, 0)).toBe('0');
    expect(formatDecimal(-0.04, 1)).toBe('0,0');
    expect(formatDecimal(-0.004, 2)).toBe('0,00');
    expect(formatDecimal(-1e-9, 3)).toBe('0,000');
    expect(formatDecimal(-0)).toBe('0');
    expect(formatDecimal(-0, 2)).toBe('0,00');
    for (let i = 1; i < 500; i += 1) {
      const value = -i / 10000;
      for (const decimals of [0, 1, 2, 3]) {
        expect(formatDecimal(value, decimals), `${value} to ${decimals}`).not.toMatch(/^-0(,0*)?$/);
      }
    }
  });

  it('keeps the sign of a negative value that does not round to zero', () => {
    expect(formatDecimal(-0.3, 1)).toBe('-0,3');
    expect(formatDecimal(-0.006, 2)).toBe('-0,01');
    expect(formatDecimal(-0.6, 0)).toBe('-1');
    expect(formatDecimal(-33.5)).toBe('-33,5');
  });

  it('prints the value as written when no precision is given', () => {
    expect(formatDecimal(7.4)).toBe('7,4');
    expect(formatDecimal(200)).toBe('200');
  });

  it('round-trips through parseStudentNumber', () => {
    for (const x of [0.0355, 1.82, -0.26, 119.98, 9.26]) {
      expect(parseStudentNumber(formatDecimal(x, 4))).toBeCloseTo(x, 4);
    }
  });
});

describe('normaliseMinus', () => {
  it('turns U+2212 into a hyphen wherever it stands', () => {
    expect(normaliseMinus('\u22125')).toBe('-5');
    expect(normaliseMinus('1e\u22125')).toBe('1e-5');
  });

  it('turns an en dash into a hyphen only at the front or after e', () => {
    expect(normaliseMinus('\u20135')).toBe('-5');
    expect(normaliseMinus('1E\u20135')).toBe('1E-5');
    expect(normaliseMinus('1\u20135')).toBeNull();
  });

  it('leaves everything else alone', () => {
    expect(normaliseMinus('-5')).toBe('-5');
    expect(normaliseMinus('8,3')).toBe('8,3');
    expect(normaliseMinus('')).toBe('');
  });
});

describe('counted', () => {
  it('takes the singular after a number that ends in 1, but not after one that ends in 11', () => {
    const electrons = (n: number) => counted(n, 'rafeind', 'rafeindir');
    expect([1, 21, 91, 101].map(electrons)).toEqual([
      '1 rafeind',
      '21 rafeind',
      '91 rafeind',
      '101 rafeind',
    ]);
    expect([0, 2, 11, 12, 111].map(electrons)).toEqual([
      '0 rafeindir',
      '2 rafeindir',
      '11 rafeindir',
      '12 rafeindir',
      '111 rafeindir',
    ]);
  });
});

describe('countForm with decimals', () => {
  const mol = (n: number) => countForm(n, 'móli', 'mólum');

  it('takes the singular where 1 is the one digit, wherever it stands', () => {
    expect([1, 0.1, 0.01, 0.001].map(mol)).toEqual(['móli', 'móli', 'móli', 'móli']);
  });

  it('takes the plural after every other decimal', () => {
    for (const n of [0.25, 0.5, 1.5, 2.1, 0.11, 0.21, 10.1, 0.05])
      expect(mol(n), String(n)).toBe('mólum');
  });

  it('is not moved by the last bit of a sum', () => {
    expect(mol(0.1 + 0.2)).toBe('mólum');
    expect(mol(1.0000000000000002)).toBe('móli');
    expect(mol(0.07 + 0.03)).toBe('móli');
  });

  it('keeps the rule of whole numbers', () => {
    expect([21, 31, 101].map(mol)).toEqual(['móli', 'móli', 'móli']);
    expect([0, 2, 10, 11, 100, 111].map(mol)).toEqual(Array(6).fill('mólum'));
  });
});
