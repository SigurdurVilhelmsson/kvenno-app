// @vitest-environment jsdom
import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import {
  advance,
  answerLevel3,
  check,
  finishCounted,
  LEVEL3_COUNTED,
  open,
  openVok,
  playVok,
} from './playthrough';

/**
 * Vokmyndir are Ítarefni in EFNA2EH05 (Siggi, 2026-12-31): the class meets the word beside a
 * picture of benzene and works with it in the third-year elective. So part 3 counts its five
 * questions on formal charge, and the three on vokmyndir come after the result, marked and
 * uncounted, behind a teaching page of their own.
 */

afterEach(cleanup);

// Næsta ignores a press within 400 ms of appearing; these tests press it at once.
clockPastNextGuard();

const marks = (container: HTMLElement) => container.querySelectorAll('[data-extra-mark]');

describe('part 3, vokmyndir as Ítarefni', () => {
  it('ends on five counted questions, none of them marked', () => {
    const section = open(3);
    for (let index = 0; index < LEVEL3_COUNTED; index++) {
      expect(marks(section.container)).toHaveLength(0);
      answerLevel3(section.container, index, true);
      check(section.ui);
      advance(section.ui);
    }
    expect(section.container.textContent).toContain('5 af 5 rétt');
    expect(section.onComplete.mock.calls).toEqual([[5, 5]]);
  });

  it('opens them on SO₂, marked, and each question carries the mark', () => {
    const section = open(3);
    const { container, ui } = section;
    finishCounted(section);
    fireEvent.click(ui.getByRole('button', { name: 'Opna ítarefni' }));
    expect(
      ui.getByRole('heading', { name: /^Vokmyndir: brennisteinsdíoxíð, SO₂,\s?Ítarefni$/ })
    ).toBeTruthy();
    expect(ui.queryByRole('radio')).toBeNull();
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    for (let index = LEVEL3_COUNTED; index < 8; index++) {
      expect(marks(container)).toHaveLength(1);
      answerLevel3(container, index, true);
      check(ui);
      advance(ui);
    }
  });

  it('comes back to the same result, however they went, and reports nothing again', () => {
    for (const picks of ['correct', 'wrong', 'twice'] as const) {
      const run = playVok(picks);
      expect([run.correct, run.total, run.reports]).toEqual([5, 5, 1]);
      expect(run.result).toContain('5 af 5 rétt');
    }
  });

  it('starts over with the counted questions, and opens the page again after them', () => {
    const section = open(3);
    const { container, ui, onComplete } = section;
    finishCounted(section);
    openVok(section);
    answerLevel3(container, LEVEL3_COUNTED, true);
    check(ui);
    advance(ui);
    answerLevel3(container, LEVEL3_COUNTED + 1, true);
    check(ui);
    advance(ui);
    answerLevel3(container, LEVEL3_COUNTED + 2, true);
    check(ui);
    advance(ui);
    fireEvent.click(ui.getByRole('button', { name: 'Æfa aftur' }));
    expect(marks(container)).toHaveLength(0);
    finishCounted(section);
    expect(onComplete).toHaveBeenCalledTimes(2);
    openVok(section);
    expect(marks(container)).toHaveLength(1);
  });
});
