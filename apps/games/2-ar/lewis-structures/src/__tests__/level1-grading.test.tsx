// @vitest-environment jsdom
import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import {
  advance,
  check,
  field,
  open,
  playLevel1,
  typeCount,
  verdictText,
  type Section,
} from './playthrough';

/**
 * Level 1's number questions, played through the real component.
 *
 *  - The grader read the answer with `parseInt`, which keeps the integer part:
 *    "4.5" was graded as 4, so a non-whole count of electrons was marked right.
 *  - OH⁻'s breakdown printed the electron the charge adds, +1, under the label
 *    "Hleðsla" — telling the student the ion's charge is +1.
 *
 * Queries are scoped to the rendered container, since the suite runs with retries.
 */

afterEach(cleanup);

// Næsta ignores a press within 400 ms of appearing; these tests press it at once.
clockPastNextGuard();

const answer = ({ container, ui }: Section, value: string) => {
  typeCount(container, value);
  check(ui);
};

describe('a count is graded as the number typed', () => {
  it('asks again for 4.5 where the answer is 4, and uses no try', () => {
    const level = open(1);
    // Question 1: valence electrons of carbon, 4. Before the fix 4.5 was graded correct.
    // A count is a whole number, so it is neither right nor wrong: it is asked for again.
    answer(level, '4.5');
    expect(verdictText(level.container)).toBe('');
    const ask = level.container.querySelector('p[role="alert"]');
    expect(ask?.textContent).toBe('Skrifaðu fjöldann sem heila tölu, t.d. 12.');
    expect(field(level.container)!.disabled).toBe(false);
    // The first real try is still the first: a wrong one keeps its second try.
    answer(level, '5');
    expect(verdictText(level.container)).toContain('Rangt');
    expect(level.ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('reads 4,0 and 4.0 as 4', () => {
    for (const typed of ['4.0', '4,0']) {
      const level = open(1);
      // A number field hands the script a full stop whatever the keyboard typed.
      answer(level, typed.replace(',', '.'));
      expect(verdictText(level.container)).toContain('Rétt!');
      level.unmount();
    }
  });

  it('still marks 4 right', () => {
    const level = open(1);
    answer(level, '4');
    expect(verdictText(level.container)).toContain('Rétt!');
    expect(level.container.textContent).not.toContain('Rétt svar:');
  });

  it('Enter in the field checks, as Athuga does', () => {
    const level = open(1);
    typeCount(level.container, '4');
    fireEvent.keyDown(field(level.container)!, { key: 'Enter' });
    expect(verdictText(level.container)).toContain('Rétt!');
  });
});

describe('the charge column states the charge', () => {
  it('shows OH⁻’s −1 being subtracted, not a charge of +1', () => {
    const level = open(1);
    const { ui } = level;
    // Questions 1–5: C, Cl, H₂O, NH₃, CO₂.
    for (const value of ['4', '7', '8', '8', '16']) {
      answer(level, value);
      advance(ui);
    }
    expect(ui.getByText('OH⁻')).toBeTruthy();
    // The breakdown is the working, so it waits for the last verdict: a first wrong try
    // does not open it.
    expect(ui.queryByText(/^Hleðslan/)).toBeNull();
    answer(level, '6');
    expect(ui.queryByText(/^Hleðslan/)).toBeNull();
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    answer(level, '8');
    const label = ui.getByText(/^Hleðslan/);
    // The column names the charge and shows what it does to the sum: one electron more.
    expect(label.textContent).toBe('Hleðslan −1');
    expect(label.nextElementSibling?.textContent).toBe('+ 1');
  });
});

describe('the level counts answers, not points', () => {
  it('reports every right answer, and none for wrong ones', () => {
    const right = playLevel1('correct');
    expect([right.correct, right.total, right.reports]).toEqual([8, 8, 1]);
    expect(right.result).toContain('8 af 8 rétt');
    const wrong = playLevel1('wrong');
    expect([wrong.correct, wrong.total, wrong.reports]).toEqual([0, 8, 1]);
    expect(wrong.result).toContain('0 af 8 rétt');
  });
});
