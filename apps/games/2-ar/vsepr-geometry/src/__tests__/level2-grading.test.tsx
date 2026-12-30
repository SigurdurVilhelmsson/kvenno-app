// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { EXPLANATION_NOTE, wholeCount } from '../components/Level2';
import { molecules } from '../data/molecules';
import { clockPastNextGuard } from './next-guard-clock';
import {
  answerAngle,
  answerCount,
  check,
  next,
  POOL,
  startLevel2,
  toAngleStep,
  typeCount,
  verdict,
} from './play';

/**
 * Two grading slips in part 2, found 2026-11-02:
 *
 *  - the count step read each field with `parseInt`, so `2.5` bonding pairs graded as 2 and was
 *    marked right (Lewis-myndir's part 1 had the same bug and fix);
 *  - Athuga turned on at 10 characters of explanation but the step passed only above 20, so an
 *    answer of 10–20 characters, which is never counted anyway, was told `Rangt`.
 *
 * Since the level moved onto the one interface a count that is not a whole number is asked for
 * again and uses no try, and the explanation has no verdict at all: `Áfram` opens an example
 * to compare it with. Since 2026-12-24 the box may be left empty (Siggi: "Optional, model answer
 * after"), so no length is checked any more, and the line under the question says so.
 *
 * Queries are scoped to the rendered container (the repo runs vitest with `retry: 2` and no RTL
 * auto-cleanup), and the level is unmounted afterwards.
 */

let unmount: (() => void) | null = null;
afterEach(() => {
  unmount?.();
  unmount = null;
});

// Næsta ignores a press within 400 ms of appearing; these tests press it at once.
clockPastNextGuard();

const ASK_AGAIN = 'Skrifaðu heila tölu í báða reitina.';

describe('wholeCount', () => {
  it('reads whole numbers and nothing else', () => {
    expect(wholeCount('2')).toBe(2);
    expect(wholeCount(' 0 ')).toBe(0);
    for (const text of ['', ' ', '2.5', '2,5', '2e0x', 'tveir']) {
      expect(wholeCount(text), JSON.stringify(text)).toBeNaN();
    }
  });
});

describe('Part 2 grading', () => {
  it('does not grade a count that is not a whole number, and takes no try for it', () => {
    const { ui, container, unmount: u } = startLevel2();
    unmount = u;
    const water = POOL[0];
    typeCount(container, `${water.bondingPairs}.5`, water.lonePairs);
    check(ui);

    expect(verdict(container)).toBe('');
    expect(ui.getByRole('alert').textContent).toBe(ASK_AGAIN);

    // Both tries are still there: a wrong count now is the first, with a second offered.
    answerCount(ui, container, water.bondingPairs + 1, water.lonePairs);
    expect(container.textContent).not.toContain(ASK_AGAIN);
    expect(verdict(container)).toContain('Rangt');
    expect(ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('keeps Athuga off until both counts are filled in', () => {
    const { ui, container, unmount: u } = startLevel2();
    unmount = u;
    const athuga = () => ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    expect(athuga().disabled).toBe(true);
    typeCount(container, 2, '');
    expect(athuga().disabled).toBe(true);
    typeCount(container, 2, 2);
    expect(athuga().disabled).toBe(false);
  });

  it('gives the written explanation no verdict: Áfram opens an example', () => {
    const { ui, container, unmount: u } = startLevel2();
    unmount = u;
    toAngleStep(ui, container, 0);
    answerAngle(ui, container, POOL[0].angle);
    next(ui);

    const afram = () => ui.getByRole('button', { name: 'Áfram' }) as HTMLButtonElement;
    const field = container.querySelector('textarea') as HTMLTextAreaElement;
    // Any text goes on, however short. An explanation used to end in Rangt.
    fireEvent.change(field, { target: { value: 'Pörin.' } });
    expect(afram().disabled).toBe(false);
    fireEvent.click(afram());

    expect(verdict(container)).toBe('');
    expect(container.textContent).not.toContain('Rangt');
    expect(container.textContent).toContain('Dæmi um útskýringu:');
    // What was written stays beside the example, to compare the two.
    expect((container.querySelector('textarea') as HTMLTextAreaElement).value).toBe('Pörin.');
    expect((container.querySelector('textarea') as HTMLTextAreaElement).disabled).toBe(true);
    expect(ui.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });

  // Siggi, 2026-12-24: the box may be left empty, and the example is shown either way. Until
  // then Áfram waited for ten characters, though nothing read them.
  it('lets the written explanation be left empty, and says so by the box', () => {
    const { ui, container, unmount: u } = startLevel2();
    unmount = u;
    toAngleStep(ui, container, 0);
    answerAngle(ui, container, POOL[0].angle);
    next(ui);

    const field = container.querySelector('textarea') as HTMLTextAreaElement;
    expect(field.value).toBe('');
    expect(container.textContent).toContain(EXPLANATION_NOTE);
    expect(EXPLANATION_NOTE).toMatch(/^Þú mátt sleppa þessu\./);
    // The note is read with the field.
    const note = container.querySelector(`#${field.getAttribute('aria-describedby')}`);
    expect(note?.textContent).toBe(EXPLANATION_NOTE);

    const afram = ui.getByRole('button', { name: 'Áfram' }) as HTMLButtonElement;
    expect(afram.disabled).toBe(false);
    fireEvent.click(afram);

    expect(verdict(container)).toBe('');
    expect(container.textContent).toContain('Dæmi um útskýringu:');
    expect(container.textContent).toContain(molecules[0].explanation);
    // No empty box is left beside the example, and the note has done its work.
    expect(container.querySelector('textarea')).toBeNull();
    expect(container.textContent).not.toContain(EXPLANATION_NOTE);
    // The question the example answers stands above it, and no longer asks for writing.
    expect(container.textContent).toContain('Af hverju er sameindabygging H₂O bogin?');
    expect(container.textContent).not.toContain('Útskýrðu');
    expect(ui.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });

  it('counts the same whether the box is filled or left empty', () => {
    const play = (write: boolean) => {
      const { ui, container, onComplete, unmount: done } = startLevel2();
      toAngleStep(ui, container, 0);
      answerAngle(ui, container, POOL[0].angle);
      next(ui);
      if (write) {
        fireEvent.change(container.querySelector('textarea')!, {
          target: { value: 'Ótengdu pörin ýta tengjunum saman.' },
        });
      }
      fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
      next(ui);
      // The next molecule's first step: three of thirty are behind, none of them the box.
      const position = container
        .querySelector('[aria-label$=" af 30"]')
        ?.getAttribute('aria-label');
      done();
      return [position, onComplete.mock.calls.length];
    };
    expect(play(true)).toEqual(['4 af 30', 0]);
    expect(play(false)).toEqual(['4 af 30', 0]);
  });
});
