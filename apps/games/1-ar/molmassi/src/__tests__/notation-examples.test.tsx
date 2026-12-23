// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { TITLES, check, entryAlert, field, next, setup, write } from './play';
import {
  Level2,
  NOTATION_HELP as HELP_2,
  answerInputMode,
  generateAllProblems,
  unreadableAnswerMessage,
} from '../components/Level2';
import {
  Level3,
  NOTATION_HELP as HELP_3,
  PLACEHOLDER,
  UNREADABLE_ANSWER,
  buildProblem,
  DESCRIPTORS,
} from '../components/Level3';
import { parseScientificAnswer } from '../utils/parseAnswer';

/**
 * The examples that show how to write a number must not be answers.
 *
 * Stig 3's field said `t.d. 1,2e24 eða 22,0`, and its help line and its error
 * repeated `1,2e24`. Five of its six mass-to-molecules problems came to
 * 1,20 × 10²⁴ (36 g of water, 88 g of CO₂, 117 g of NaCl, 34 g of NH₃, 64 g of
 * O₂ — two moles each, until decision 43 varied the first three), and CO₂'s
 * particles-to-mass problem comes to 22,0 g. A
 * student who typed the example was graded correct. Both levels grade at 5 %,
 * so an example within 5 % of a key is that key.
 *
 * What is on screen is what is checked: the field's placeholder, the help line
 * under it and the line that asks again for an entry that cannot be read.
 */

setup();

/** Every number written in a line of help text, as the grader reads it. */
function examplesIn(text: string): number[] {
  const written = text.match(/\d+(?:,\d+)?(?:e\d+|\s*×\s*10\^\d+)?/g) ?? [];
  return written.map((w) => {
    const value = parseScientificAnswer(w);
    expect(value, w).not.toBeNull();
    return value as number;
  });
}

function withinFivePercent(value: number, key: number): boolean {
  return Math.abs(value - key) / Math.abs(key) <= 0.05;
}

describe('Stig 3', () => {
  it('shows no example that is the answer to one of its problems', () => {
    render(<Level3 title={TITLES[3]} onBack={vi.fn()} onComplete={vi.fn()} />);

    expect(field().getAttribute('placeholder')).toBe(PLACEHOLDER);
    expect(screen.getByText(HELP_3)).toBeTruthy();
    write('abc');
    check();
    expect(entryAlert()).toBe(UNREADABLE_ANSWER);

    const examples = [PLACEHOLDER, HELP_3, UNREADABLE_ANSWER].flatMap(examplesIn);
    expect(examples.length).toBeGreaterThan(0);

    for (const d of DESCRIPTORS) {
      const { question, answer } = buildProblem(d);
      for (const example of examples) {
        expect(withinFivePercent(example, answer), `${example} answers "${question}"`).toBe(false);
      }
    }
  });
});

describe('Stig 2', () => {
  it('shows no notation example that a molecule or atom count could equal', () => {
    // The help line, the placeholder and the full-keyboard message are only
    // shown on the Avogadro-scale questions; the third problem of a run is
    // always one.
    render(<Level2 title={TITLES[2]} onBack={vi.fn()} onComplete={vi.fn()} initialProgress />);
    for (let i = 0; i < 2; i++) {
      expect(screen.queryByText(HELP_2)).toBeNull();
      write('0,000001');
      check();
      next();
    }
    expect(screen.getByText(HELP_2)).toBeTruthy();
    const placeholder = field().getAttribute('placeholder') ?? '';
    expect(placeholder).not.toBe('');
    write('abc');
    check();
    expect(entryAlert()).toBe(unreadableAnswerMessage('text'));

    const examples = [placeholder, HELP_2, unreadableAnswerMessage('text')].flatMap(examplesIn);
    expect(examples.length).toBeGreaterThan(0);

    for (let run = 0; run < 300; run++) {
      for (const { correctAnswer, questionText } of generateAllProblems()) {
        if (answerInputMode(correctAnswer) !== 'text') continue;
        for (const example of examples) {
          expect(
            withinFivePercent(example, correctAnswer),
            `${example} answers "${questionText}"`
          ).toBe(false);
        }
      }
    }
  });
});
