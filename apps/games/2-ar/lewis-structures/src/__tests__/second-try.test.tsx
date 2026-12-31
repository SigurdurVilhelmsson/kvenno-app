// @vitest-environment jsdom
import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { challenges as level1 } from '../data/level1';
import { challenges as level3 } from '../data/level3';
import { clockPastNextGuard } from './next-guard-clock';
import {
  LEVEL1_ANSWERS,
  LEVEL3_ANSWERS,
  LEVEL3_ONE_TRY,
  answerLevel3,
  check,
  open,
  playLevel1,
  playLevel3,
  radios,
  verdictText,
} from './playthrough';

/**
 * The practice loop every game has (docs/game-ux-standard.md), in parts 1 and 3:
 *
 *  - a wrong first try is told what is wrong, not the answer, and offered `Reyna aftur`
 *    beside `Næsta`;
 *  - a right second try counts;
 *  - a second wrong try prints `Rétt svar: …`, and only `Næsta` is left;
 *  - a question with two options has no second try: a wrong pick is told the answer.
 *
 * Part 2's board is the game's own instrument and keeps its own rule (part2-feedback).
 */

afterEach(cleanup);
clockPastNextGuard();

/** `number` standing alone in `text`. */
const states = (text: string, number: number | string) =>
  new RegExp(`(?<![\\d,.])${number}(?![\\d])`).test(text);

describe('1. Gildisrafeindir', () => {
  it('a first wrong try is told what is wrong, and never the answer', () => {
    const run = playLevel1('wrong');
    run.verdicts.forEach(([verdict], index) => {
      expect(verdict, level1[index].title).toContain('Rangt');
      expect(verdict).not.toContain('Rétt svar');
      // More than the bare verdict: a reason is printed under it.
      expect(verdict.length).toBeGreaterThan('✗RangtAf hverju?'.length + 20);
      const answer = level1[index].correctAnswer;
      expect(states(verdict, answer), `${level1[index].title}: ${verdict}`).toBe(false);
    });
    expect(run.correct).toBe(0);
  });

  it('a right second try counts', () => {
    const run = playLevel1('second');
    expect([run.correct, run.total]).toEqual([8, 8]);
    for (const [first, second] of run.verdicts) {
      expect(first).toContain('Rangt');
      expect(second).toContain('Rétt!');
    }
  });

  it('a second wrong try prints the answer and its working', () => {
    const run = playLevel1('twice');
    expect([run.correct, run.total]).toEqual([0, 8]);
    run.verdicts.forEach(([first, second], index) => {
      expect(first).not.toContain('Rétt svar');
      expect(second, level1[index].title).toContain(`Rétt svar: ${LEVEL1_ANSWERS[index]}`);
      expect(second).toContain(level1[index].explanation);
    });
  });

  it('offers Reyna aftur and Næsta after a first wrong try, and only Næsta after a second', () => {
    const { ui, container } = open(1);
    const type = (value: string) =>
      fireEvent.change(container.querySelector('input')!, { target: { value } });
    type('5');
    check(ui);
    expect(ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    expect(ui.getByRole('button', { name: 'Næsta' })).toBeTruthy();
    expect(ui.queryByRole('button', { name: 'Athuga' })).toBeNull();
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    // What was typed is still there, to be corrected.
    expect(container.querySelector('input')!.value).toBe('5');
    expect(verdictText(container)).toBe('');
    type('6');
    check(ui);
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(ui.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });

  it('counts each question once, whichever way it went', () => {
    // Right, wrong, right on the second try, wrong twice, and so on.
    const picks = ['correct', 'wrong', 'second', 'twice'] as const;
    const run = playLevel1((index) => picks[index % 4]);
    expect([run.correct, run.total, run.reports]).toEqual([4, 8, 1]);
    expect(run.result).toContain('4 af 8 rétt');
  });
});

describe('3. Formleg hleðsla og vokmyndir', () => {
  it('a first wrong try is told why that option is wrong, and never the answer', () => {
    const run = playLevel3('wrong');
    run.verdicts.forEach(([verdict], index) => {
      expect(verdict, level3[index].title).toContain('Rangt');
      if (LEVEL3_ONE_TRY.includes(index)) return;
      expect(verdict).not.toContain('Rétt svar');
      expect(verdict).not.toContain(level3[index].explanation);
      expect(verdict.length).toBeGreaterThan('✗RangtAf hverju?'.length + 15);
    });
    expect(run.correct).toBe(0);
  });

  it('a right second try counts, except where two options leave nothing to try', () => {
    const run = playLevel3('second');
    expect([run.correct, run.total]).toEqual([5 - LEVEL3_ONE_TRY.length, 5]);
    run.verdicts.forEach((tries, index) => {
      expect(tries).toHaveLength(LEVEL3_ONE_TRY.includes(index) ? 1 : 2);
    });
  });

  it('a second wrong try prints the answer and the explanation', () => {
    const run = playLevel3('twice');
    expect(run.correct).toBe(0);
    run.verdicts.forEach((tries, index) => {
      const last = tries[tries.length - 1];
      expect(last, level3[index].title).toContain(`Rétt svar: ${LEVEL3_ANSWERS[index]}`);
      expect(last).toContain(level3[index].explanation);
    });
  });

  it('the two-option question prints the answer at once, with no Reyna aftur', () => {
    expect(LEVEL3_ONE_TRY.map((index) => level3[index].options.length)).toEqual([2]);
    expect(level3.filter((challenge) => challenge.options.length === 2)).toHaveLength(1);
    const { ui, container } = open(3);
    for (let index = 0; index < LEVEL3_ONE_TRY[0]; index++) {
      answerLevel3(container, index, true);
      check(ui);
      fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
    }
    expect(radios(container)).toHaveLength(2);
    answerLevel3(container, LEVEL3_ONE_TRY[0], false);
    check(ui);
    expect(verdictText(container)).toContain(`Rétt svar: ${LEVEL3_ANSWERS[LEVEL3_ONE_TRY[0]]}`);
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(ui.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });

  it('colours no option right or wrong: the verdict is in the panel', () => {
    const { ui, container } = open(3);
    answerLevel3(container, 0, false);
    check(ui);
    for (const radio of radios(container)) {
      expect(radio.className).not.toMatch(/green|red/);
      expect((radio as HTMLButtonElement).disabled).toBe(true);
    }
    expect(
      radios(container).filter((radio) => radio.getAttribute('aria-checked') === 'true')
    ).toHaveLength(1);
  });
});
