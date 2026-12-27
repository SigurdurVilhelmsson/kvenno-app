// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import {
  angleField,
  answerAngle,
  check,
  isRight,
  POOL,
  printedAngles,
  retry,
  startLevel2,
  toAngleStep,
  verdict,
} from './play';

/**
 * Stig 2's angle step read numbers with `/[\d.]+/` after stripping spaces, so
 * the Icelandic decimal comma split one angle in two (`107,6` → 107 and 6) and
 * a space glued two angles into one (`90 120` → 90120). `109,5` passed only
 * because 109 happens to sit inside the ±2° tolerance. Every angle on screen
 * was printed with a point, and the answer field's placeholder showed the
 * answer to three of the ten molecules.
 *
 * Queries are scoped to the rendered container (the repo runs vitest with
 * `retry: 2` and no RTL auto-cleanup), and the level is unmounted afterwards
 * so the repulsion animation's timers do not leak into the next test.
 */

let unmount: (() => void) | null = null;

// Næsta ignores a press within 400 ms of appearing; these tests press it at once.
clockPastNextGuard();

beforeEach(() => {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  unmount?.();
  unmount = null;
});

/** Start the level and stop on the angle step of molecule `index`. */
function atAngleStep(index: number) {
  const level = startLevel2();
  unmount = level.unmount;
  toAngleStep(level.ui, level.container, index);
  return level;
}

const ASK_AGAIN = 'Skrifaðu hornið sem tölu í gráðum.';
const CH4 = POOL.findIndex((m) => m.formula === 'CH₄');
const PCL5 = POOL.findIndex((m) => m.formula === 'PCl₅');

describe('the angle step reads what a student types', () => {
  it('reads the decimal comma as a decimal comma', () => {
    // 107,6 is 1,9° from 109,5, inside the level's ±2°. Read as 107 and 6, it
    // was 2,5° out and marked wrong while 107.6 was marked right.
    const { ui, container } = atAngleStep(CH4);
    answerAngle(ui, container, '107,6');
    expect(isRight(container)).toBe(true);
    expect(printedAngles(container)).toEqual(['109,5°']);
  });

  it('reads two angles separated by a space', () => {
    const { ui, container } = atAngleStep(PCL5);
    answerAngle(ui, container, '90 120');
    expect(isRight(container)).toBe(true);
    expect(printedAngles(container)).toEqual(['90°', '120°']);
  });

  it('rejects a list of every common angle', () => {
    // It contained 109,5, so the old grader marked it right (decisions item 70).
    const { ui, container } = atAngleStep(CH4);
    answerAngle(ui, container, '90 104,5 107 109,5 120 180');
    expect(verdict(container)).toContain('Rangt');
    expect(verdict(container)).not.toContain('Rétt svar');
    retry(ui);
    check(ui);
    expect(verdict(container)).toContain('Rétt svar: 109,5°');
  });

  it('still rejects an angle outside the tolerance', () => {
    const { ui, container } = atAngleStep(CH4);
    answerAngle(ui, container, '104,5');
    expect(verdict(container)).toContain('Rangt');
  });

  it('asks again for an answer with no number in it, and takes no try for it', () => {
    const { ui, container } = atAngleStep(CH4);
    answerAngle(ui, container, 'ferflötungur');
    expect(verdict(container)).toBe('');
    expect(ui.getByRole('alert').textContent).toBe(ASK_AGAIN);
    // Both tries are still there: wrong, and the second try is offered.
    answerAngle(ui, container, '90');
    expect(container.textContent).not.toContain(ASK_AGAIN);
    expect(ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('keeps what was typed for the second try', () => {
    const { ui, container } = atAngleStep(CH4);
    answerAngle(ui, container, '120');
    retry(ui);
    expect(angleField(container).value).toBe('120');
    fireEvent.change(angleField(container), { target: { value: '109,5' } });
    check(ui);
    expect(isRight(container)).toBe(true);
  });
});

describe('angles are printed with the decimal comma', () => {
  it('in the drawing and the reference table', () => {
    const { ui, container } = atAngleStep(CH4);
    // Until the answer is in, the drawing keeps the angle to itself.
    expect(printedAngles(container)).toEqual([]);
    answerAngle(ui, container, '109,5');
    expect(printedAngles(container)).toEqual(['109,5°']);
    expect(container.textContent).not.toMatch(/\d\.\d+\s*°/);
  });
});

describe('the answer field', () => {
  it('does not show an angle in its placeholder', () => {
    // It read "t.d. 109.5° eða 90° og 120°", which is the answer for CH₄,
    // PCl₅ and SF₄.
    for (const index of [CH4, PCL5]) {
      const { container } = atAngleStep(index);
      expect(angleField(container).placeholder, POOL[index].formula).not.toMatch(/\d/);
      unmount?.();
      unmount = null;
    }
  });
});
