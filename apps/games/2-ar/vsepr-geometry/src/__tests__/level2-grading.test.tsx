// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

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
import { explanationLongEnough, MIN_EXPLANATION_LENGTH, wholeCount } from '../components/Level2';

/**
 * Two grading slips in Stig 2, found 2026-11-02:
 *
 *  - the count step read each field with `parseInt`, so `2.5` bonding pairs graded as 2 and was
 *    marked right (Lewis-formúlur's Stig 1 had the same bug and fix);
 *  - Athuga turned on at 10 characters of explanation but the step passed only above 20, so an
 *    answer of 10–20 characters, which is never counted anyway, was told `Rangt`.
 *
 * Since the level moved onto the one interface a count that is not a whole number is asked for
 * again and uses no try, and the explanation has no verdict at all: `Áfram` opens an example
 * to compare it with.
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

describe('explanationLongEnough', () => {
  it('accepts the length that turns Áfram on, ignoring surrounding spaces', () => {
    expect(explanationLongEnough('x'.repeat(MIN_EXPLANATION_LENGTH))).toBe(true);
    expect(explanationLongEnough('x'.repeat(MIN_EXPLANATION_LENGTH - 1))).toBe(false);
    expect(explanationLongEnough(`   ${'x'.repeat(MIN_EXPLANATION_LENGTH - 1)}   `)).toBe(false);
  });
});

describe('Stig 2 grading', () => {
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
    expect(afram().disabled).toBe(true);
    fireEvent.change(field, { target: { value: 'Pörin.' } });
    expect(afram().disabled).toBe(true);
    // 15 characters: enough to go on, which used to end in Rangt.
    fireEvent.change(field, { target: { value: 'Pörin hrindast.' } });
    expect(afram().disabled).toBe(false);
    fireEvent.click(afram());

    expect(verdict(container)).toBe('');
    expect(container.textContent).not.toContain('Rangt');
    expect(container.textContent).toContain('Dæmi um útskýringu:');
    expect(ui.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });
});
