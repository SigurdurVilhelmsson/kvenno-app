import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { parseStudentNumber } from '@shared/utils';

import { insertAtCaret } from '../components/ScientificKeys';
import { APPLY_PROBLEMS, PRACTICE_PROBLEMS, gradeApply } from '../data/problems';
import { isRelativelyClose } from '../engine/grade';
import { solveWeakAcid } from '../engine/ka';
import { clockPastNextGuard } from './next-guard-clock';
import { APPLY_FIELD, X_FIELD, onward, openApply, openPractice, panelText, press } from './play';

/**
 * Playing on a phone, beyond layout.
 *
 * **The `e` and `−` keys matter most.** Every answer field raises the decimal
 * keypad, and that keypad has no `e` anywhere and, on an iPhone, no minus. Part 2's
 * first step and part 3's Ka and Kb are answered in scientific notation — the
 * placeholder and the hints say `1,3e-3` and `1,8e-5` — so without the two keys
 * a student on a phone could only reach a Kb of 5,6 × 10⁻¹⁰ by typing nine
 * zeros. These tests play answers through the keys.
 */

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

clockPastNextGuard();

const E_KEY = 'Bæta e við svarið';
const MINUS_KEY = 'Bæta mínus við svarið';

/** Characters the decimal keypad offers on every phone: digits and the separator. */
const KEYPAD = /^[0-9,]*$/;

/** A value as a student builds it: keypad mantissa, the e key, the minus key, keypad power. */
function keyedParts(value: number): { mantissa: string; power: string } {
  const [m, e] = value.toExponential(2).split('e');
  expect(Number(e), `${value} has a negative power of ten`).toBeLessThan(0);
  return { mantissa: m.replace('.', ','), power: String(Math.abs(Number(e))) };
}

/** Type a scientific-notation answer into `input` the way the keypad and keys allow. */
function keyIn(input: HTMLInputElement, value: number) {
  const { mantissa, power } = keyedParts(value);
  expect(mantissa).toMatch(KEYPAD);
  expect(power).toMatch(KEYPAD);
  fireEvent.change(input, { target: { value: mantissa } });
  fireEvent.click(screen.getByRole('button', { name: E_KEY }));
  fireEvent.click(screen.getByRole('button', { name: MINUS_KEY }));
  expect(input.value).toBe(`${mantissa}e-`);
  fireEvent.change(input, { target: { value: `${input.value}${power}` } });
}

describe('insertAtCaret', () => {
  it('inserts at the caret, not at the end', () => {
    expect(insertAtCaret('1,8-5', 3, 3, 'e')).toEqual({ value: '1,8e-5', caret: 4 });
  });

  it('replaces a selection', () => {
    expect(insertAtCaret('1,8x5', 3, 4, 'e')).toEqual({ value: '1,8e5', caret: 4 });
  });

  it('appends when the field reports no caret', () => {
    expect(insertAtCaret('1,8', null, null, 'e')).toEqual({ value: '1,8e', caret: 4 });
  });
});

describe('every scientific answer can be keyed on a phone and graded right', () => {
  it('in part 2, x for every problem', () => {
    for (const p of PRACTICE_PROBLEMS) {
      const x = solveWeakAcid(p.acid.ka, p.concentration).hApprox;
      const { mantissa, power } = keyedParts(x);
      const typed = `${mantissa}e-${power}`;
      expect(isRelativelyClose(parseStudentNumber(typed), x, 0.02), p.id).toBe(true);
    }
  });

  it('in part 3, Ka and Kb', () => {
    const scientific = APPLY_PROBLEMS.filter((p) => p.kind === 'ka' || p.kind === 'kb');
    expect(scientific.length).toBe(2);
    for (const p of scientific) {
      const { mantissa, power } = keyedParts(p.answer);
      expect(gradeApply(p, parseStudentNumber(`${mantissa}e-${power}`)), p.id).toBe(true);
    }
  });
});

describe('Part 2 on a phone', () => {
  it('offers the keys for x and grades an answer keyed through them', () => {
    const p = openPractice();
    const input = screen.getByLabelText(X_FIELD) as HTMLInputElement;
    const x = solveWeakAcid(p.acid.ka, p.concentration);

    keyIn(input, x.hApprox);
    press('Athuga');
    expect(panelText()).toContain('Rétt!');
    // Answered: the keys go with the field.
    expect(screen.queryByRole('button', { name: E_KEY })).toBeNull();
  });

  it('keeps the keys through a second try, and takes them away while the verdict is up', () => {
    openPractice();
    const input = screen.getByLabelText(X_FIELD) as HTMLInputElement;
    fireEvent.change(input, { target: { value: '5' } });
    press('Athuga');
    expect(screen.queryByRole('button', { name: E_KEY })).toBeNull();
    press('Reyna aftur');
    expect(screen.getByRole('button', { name: E_KEY })).toBeTruthy();
    expect(screen.getByRole('button', { name: MINUS_KEY })).toBeTruthy();
  });

  it('does not offer them for pH, which has no power of ten', () => {
    const p = openPractice();
    const x = solveWeakAcid(p.acid.ka, p.concentration);
    keyIn(screen.getByLabelText(X_FIELD) as HTMLInputElement, x.hApprox);
    press('Athuga');
    expect(screen.getByText(/Skref 3 af 3/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: E_KEY })).toBeNull();
  });
});

describe('Part 3 on a phone', () => {
  it('offers the keys only for Ka and Kb, and grades both keyed through them', () => {
    openApply();
    const input = () => screen.getByLabelText(APPLY_FIELD) as HTMLInputElement;

    expect(APPLY_PROBLEMS[0].kind).toBe('pH');
    expect(screen.queryByRole('button', { name: E_KEY })).toBeNull();
    fireEvent.change(input(), {
      target: { value: APPLY_PROBLEMS[0].answer.toFixed(2).replace('.', ',') },
    });
    press('Athuga');
    onward();

    for (const index of [1, 2]) {
      const problem = APPLY_PROBLEMS[index];
      expect(['ka', 'kb']).toContain(problem.kind);
      keyIn(input(), problem.answer);
      press('Athuga');
      expect(panelText(), problem.id).toContain('Rétt!');
      onward();
    }

    expect(APPLY_PROBLEMS[3].kind).toBe('pKa');
    expect(screen.queryByRole('button', { name: E_KEY })).toBeNull();
  });
});
