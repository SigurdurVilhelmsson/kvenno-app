// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { Level2, generateAllProblems, isCount } from '../components/Level2';
import {
  Level3,
  UNREADABLE as UNREADABLE_3,
  buildProblem,
  DESCRIPTORS,
} from '../components/Level3';
import { COUNT_HELP, COUNT_UNREADABLE, parseScientificAnswer } from '../utils/parseAnswer';
import { TITLES, check, entryAlert, field, next, power, setup, write } from './play';

/**
 * The examples that show how to write a number must not be answers.
 *
 * Part 3's field said `t.d. 1,2e24 eða 22,0`, and its help line and its error
 * repeated `1,2e24`. Five of its six mass-to-molecules problems came to
 * 1,20 × 10²⁴ (36 g of water, 88 g of CO₂, 117 g of NaCl, 34 g of NH₃, 64 g of
 * O₂ — two moles each, until decision 43 varied the first three), and CO₂'s
 * particles-to-mass problem comes to 22,0 g. A
 * student who typed the example was graded correct. Both levels grade at 5 %,
 * so an example within 5 % of a key is that key.
 *
 * What is on screen is what is checked: the help line under the field and the
 * line that asks again for an entry that cannot be read. No field carries a
 * placeholder.
 */

setup();

/** Every number written in a line of help text, as the grader reads it. */
function examplesIn(text: string): number[] {
  const written = text.match(/\d+(?:,\d+)?(?:\s*×\s*10[⁰¹²³⁴⁵⁶⁷⁸⁹]+)?/g) ?? [];
  return written.map((w) => {
    const value = parseScientificAnswer(w);
    expect(value, w).not.toBeNull();
    return value as number;
  });
}

function withinFivePercent(value: number, key: number): boolean {
  return Math.abs(value - key) / Math.abs(key) <= 0.05;
}

describe('3. Dæmi í þremur skrefum', () => {
  it('shows no example that is the answer to one of its problems', () => {
    render(<Level3 title={TITLES[3]} onBack={vi.fn()} onComplete={vi.fn()} />);

    // Every item of a run: a count has two fields and a help line, the rest one plain field.
    let counts = 0;
    for (let i = 0; i < 8; i++) {
      const isTwoFields = power() !== null;
      if (isTwoFields) counts++;
      expect(screen.queryByText(COUNT_HELP) !== null).toBe(isTwoFields);
      expect(field().getAttribute('placeholder') ?? '').toBe('');
      write('abc');
      check();
      expect(entryAlert()).toBe(isTwoFields ? COUNT_UNREADABLE : UNREADABLE_3);
      write('0,000001');
      check();
      next();
    }
    expect(counts).toBeGreaterThan(0);

    const examples = [COUNT_HELP, UNREADABLE_3].flatMap(examplesIn);
    expect(examples).toEqual([2.5e20, 2.5, 20, 12.5]);
    for (const d of DESCRIPTORS) {
      const { question, answer } = buildProblem(d);
      for (const example of examples) {
        expect(withinFivePercent(example, answer), `${example} answers "${question}"`).toBe(false);
      }
    }
  });
});

describe('2. Í mól og til baka', () => {
  it('shows no notation example that a molecule or atom count could equal', () => {
    // The two fields and their help line are only shown on a count of
    // particles; the third problem of a run is always one.
    render(<Level2 title={TITLES[2]} onBack={vi.fn()} onComplete={vi.fn()} initialProgress />);
    for (let i = 0; i < 2; i++) {
      expect(power()).toBeNull();
      expect(screen.queryByText(COUNT_HELP)).toBeNull();
      write('0,000001');
      check();
      next();
    }
    expect(power()).not.toBeNull();
    expect(screen.getByText(COUNT_HELP)).toBeTruthy();
    write('abc');
    check();
    expect(entryAlert()).toBe(COUNT_UNREADABLE);

    for (let run = 0; run < 300; run++) {
      for (const { correctAnswer, questionText } of generateAllProblems()) {
        if (!isCount(correctAnswer)) continue;
        for (const example of examplesIn(COUNT_HELP)) {
          expect(
            withinFivePercent(example, correctAnswer),
            `${example} answers "${questionText}"`
          ).toBe(false);
        }
      }
    }
  });
});
