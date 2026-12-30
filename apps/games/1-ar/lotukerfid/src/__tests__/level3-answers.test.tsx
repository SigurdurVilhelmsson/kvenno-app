import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach } from 'vitest';

import { Level3, generateQuestions } from '../components/Level3';
import { ELEMENTS } from '../data/elements';
import { averageMass, ISOTOPE_SAMPLES } from '../data/isotopes';
import { clockPastNextGuard } from './next-guard-clock';
import { cell, check, field, next, question, retry, start, type, verdict } from './play';

// The action row ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

afterEach(cleanup);

/**
 * Part 1 grades the number the student typed, and writes its questions in
 * Icelandic that agrees with itself.
 *
 * Until 2026-09-23 the grader read its field with `parseInt`, which stops at
 * the first character it cannot use: `6.5` graded as `6`, so a non-whole
 * count of protons was marked right. And the templates dropped the element's
 * nominative name where the sentence needed another case — `Sætistala
 * Brennisteinn er 16, þannig að það hefur …`, where the genitive is
 * `brennisteins` and `það` agrees with no masculine name.
 */

/** Gets past an item this test is not about. */
function skip() {
  if (field()) type(1);
  else fireEvent.click(cell(1));
  check();
  next();
}

/** The answer to a numeric question, read back from its own text. */
function answerTo(text: string): number | string | null {
  if (/meðalatómmassi/.test(text)) {
    const sample = ISOTOPE_SAMPLES.find((s) => text.includes(`% ${s.symbol}-`))!;
    return averageMass(sample).toFixed(2).replace('.', ',');
  }
  const ion = text.match(/\(([A-Z][a-z]?)([²³]?)([⁺⁻])\)/);
  if (ion) {
    const size = ion[2] === '²' ? 2 : ion[2] === '³' ? 3 : 1;
    const charge = ion[3] === '⁺' ? size : -size;
    return ELEMENTS.find((e) => e.symbol === ion[1])!.atomicNumber - charge;
  }
  const m = text.match(/\(([A-Z][a-z]?)(?:-(\d+))?\)/);
  if (!m) return null;
  const el = ELEMENTS.find((e) => e.symbol === m[1])!;
  if (/nifteindir/.test(text)) return Number(m[2]) - el.atomicNumber;
  return el.atomicNumber;
}

describe('Part 1 grader', () => {
  it('marks a non-whole count wrong instead of reading its integer part', () => {
    render(<Level3 onBack={() => {}} onComplete={() => {}} />);
    start();

    let checked = 0;
    for (let i = 0; i < 12; i++) {
      const input = screen.queryByPlaceholderText('t.d. 12');
      if (input) {
        const answer = answerTo(question());
        expect(answer, question()).not.toBeNull();
        type(`${answer}.5`);
        check();
        expect(verdict()!.textContent, `${answer}.5`).toContain('Rangt');
        // It is a wrong try, told why, and the answer is not given away.
        expect(verdict()!.textContent).toContain('Eindir eru taldar í heilum tölum.');
        expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
        checked++;
        next();
      } else {
        skip();
      }
    }
    expect(checked).toBe(8);
  });

  it('still marks the whole number right', () => {
    render(<Level3 onBack={() => {}} onComplete={() => {}} />);
    start();
    for (let i = 0; i < 12; i++) {
      if (field()) {
        type(String(answerTo(question())));
        check();
        expect(verdict()!.textContent).toContain('Rétt');
        return;
      }
      skip();
    }
    throw new Error('no numeric question in the run');
  });

  it('does not grade an empty field', () => {
    render(<Level3 onBack={() => {}} onComplete={() => {}} />);
    start();
    for (let i = 0; i < 12; i++) {
      const input = field();
      if (input) {
        expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Athuga' }).disabled).toBe(
          true
        );
        fireEvent.keyDown(input, { key: 'Enter' });
        expect(verdict()).toBeNull();
        return;
      }
      skip();
    }
    throw new Error('no numeric question in the run');
  });

  it('asks again for an entry that is not a number, and uses no try on it', () => {
    render(<Level3 onBack={() => {}} onComplete={() => {}} />);
    start();
    for (let i = 0; i < 12; i++) {
      // Only the average mass is typed into a text field; a count's field is
      // a number field, which holds nothing but digits.
      if (screen.queryByPlaceholderText('t.d. 12,01')) {
        type('tólf');
        check();
        expect(verdict()).toBeNull();
        expect(screen.getByRole('alert').textContent).toContain('Þetta er ekki tala.');

        // Typing takes the line away, and the next answer is still the first try.
        type('1');
        expect(screen.queryByRole('alert')).toBeNull();
        check();
        expect(verdict()!.textContent).toContain('Rangt');
        expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
        return;
      }
      skip();
    }
    throw new Error('no average-mass question in the run');
  });

  it('keeps a wrong answer in the field for the second try, and prints the answer after it', () => {
    render(<Level3 onBack={() => {}} onComplete={() => {}} />);
    start();
    for (let i = 0; i < 12; i++) {
      if (screen.queryByPlaceholderText('t.d. 12')) {
        const answer = Number(answerTo(question()));
        const wrong = answer + 100;
        type(wrong);
        check();
        // The first verdict does not print the answer, and the field is closed.
        expect(verdict()!.textContent).not.toMatch(new RegExp(`(^|\\D)${answer}(\\D|$)`));
        expect(field()!.readOnly).toBe(true);

        retry();
        expect(verdict()).toBeNull();
        expect(field()!.readOnly).toBe(false);
        expect(field()!.value).toBe(String(wrong));

        check();
        // The second wrong try prints the worked answer and offers no third.
        expect(verdict()!.textContent).toMatch(new RegExp(`(^|\\D)${answer}(\\D|$)`));
        expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
        return;
      }
      skip();
    }
    throw new Error('no count question in the run');
  });
});

describe('Part 1 templates', () => {
  const questions = Array.from({ length: 300 }, () => generateQuestions()).flat();

  it('covers every element in the pool but the one the teaching page works through', () => {
    const pool = ELEMENTS.filter((e) => e.period <= 4 && e.symbol !== 'C').map((e) => e.symbol);
    const seen = new Set(questions.map((q) => q.element.symbol));
    expect([...seen].sort()).toEqual(pool.sort());
  });

  it('never asks what the teaching page has answered', () => {
    for (const q of questions) {
      expect(q.element.symbol, q.text).not.toBe('C');
      if (q.ion) expect(['Na', 'O'], q.text).not.toContain(q.element.symbol);
      if (q.sample) expect(q.element.symbol, q.text).not.toBe('B');
    }
  });

  it('never puts a nominative name after `Sætistala`, nor `það` for an element', () => {
    for (const q of questions) {
      for (const text of [q.text, q.explanation]) {
        expect(text, text).not.toMatch(new RegExp(`Sætistala ${q.element.name}`, 'i'));
        expect(text, text).not.toMatch(/þannig að það hefur/);
      }
    }
  });

  it('does not wedge a name between `hlutlaust` and `atóm`', () => {
    for (const q of questions.filter((x) => x.type === 'electrons')) {
      expect(q.text).not.toMatch(/hlutlaust \S+ \([A-Z][a-z]?\) atóm/);
    }
  });

  /**
   * A number ending in 1, other than 11, takes a singular noun in Icelandic:
   * `1 róteind`, `21 róteind`, `11 róteindir`. Until 2026-09-23 every template
   * wrote the plural, so vetni, skandíum and gallíum read `1 róteindir`,
   * `21 róteindir`, `31 rafeindir`.
   */
  it('agrees each count with its noun in number', () => {
    let singulars = 0;
    for (const q of questions) {
      for (const text of [q.text, q.explanation]) {
        for (const m of text.matchAll(/(\d+) (róteind|rafeind|nifteind)(ir)?(?!\p{L})/gu)) {
          const n = Number(m[1]);
          const singular = n % 10 === 1 && n % 100 !== 11;
          expect(m[3] === undefined, `${m[0]} in: ${text}`).toBe(singular);
          if (singular) singulars++;
        }
      }
    }
    // The pool holds Z = 1, 21 and 31, so the singular must actually be met.
    expect(singulars).toBeGreaterThan(0);
  });
});
