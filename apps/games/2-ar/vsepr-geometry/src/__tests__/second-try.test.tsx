// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import {
  answerCount,
  check,
  isRight,
  options,
  pickShape,
  POOL,
  retry,
  rightAnswer,
  startLevel2,
  startLevel3,
  startQuiz,
  toShapeStep,
  typeCount,
  verdict,
} from './play';

/**
 * The practice loop, the same in all three levels (docs/game-ux-standard.md): a wrong first
 * try is told what is wrong and offered `Reyna aftur` beside `Næsta`; the answer is printed
 * only after a second wrong try. A step with two shapes to choose from has no second try,
 * since ruling one out leaves the answer.
 *
 * Queries are scoped to the rendered container (the repo runs vitest with `retry: 2` and no
 * RTL auto-cleanup), and each level is unmounted afterwards.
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

const button = (ui: ReturnType<typeof startQuiz>['ui'], name: string) =>
  ui.queryByRole('button', { name });

/**
 * The answer as a whole word. A reason may name the wrong option it belongs to, and that can
 * hold the answer's letters (`sp³d` picked where the answer is `sp³`).
 */
const asWord = (answer: string) =>
  new RegExp(
    `(^|[^\\p{L}\\p{N}²³])${answer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\p{N}²³])`,
    'u'
  );

for (const level of [1, 3] as const) {
  describe(`part ${level}`, () => {
    function start() {
      const started = level === 1 ? startQuiz() : startLevel3();
      unmount = started.unmount;
      return started;
    }
    const wrong = (container: HTMLElement, nth = 0) =>
      options(container).filter((o) => o.textContent !== rightAnswer(container, level))[nth];
    const right = (container: HTMLElement) =>
      options(container).find((o) => o.textContent === rightAnswer(container, level))!;

    it('keeps Athuga off until an option is picked', () => {
      const { ui, container } = start();
      expect((button(ui, 'Athuga') as HTMLButtonElement).disabled).toBe(true);
      fireEvent.click(wrong(container));
      expect((button(ui, 'Athuga') as HTMLButtonElement).disabled).toBe(false);
    });

    it('offers a second try after a first wrong answer, and keeps the answer back', () => {
      const { ui, container } = start();
      const answer = rightAnswer(container, level);
      fireEvent.click(wrong(container));
      check(ui);
      expect(verdict(container)).toContain('Rangt');
      expect(verdict(container)).not.toContain('Rétt svar');
      expect(verdict(container)).not.toMatch(asWord(answer));
      expect(button(ui, 'Reyna aftur')).not.toBeNull();
      expect(button(ui, 'Næsta')).not.toBeNull();
      expect(button(ui, 'Athuga')).toBeNull();
      // The options are closed while the verdict shows.
      for (const option of options(container)) expect(option.disabled).toBe(true);
    });

    it('clears the wrong pick for the second try, and counts a right one', () => {
      const { ui, container } = start();
      fireEvent.click(wrong(container));
      check(ui);
      retry(ui);
      expect(verdict(container)).toBe('');
      for (const option of options(container)) {
        expect(option.getAttribute('aria-checked')).toBe('false');
        expect(option.disabled).toBe(false);
      }
      fireEvent.click(right(container));
      check(ui);
      expect(isRight(container)).toBe(true);
      expect(button(ui, 'Reyna aftur')).toBeNull();
    });

    it('prints the answer after a second wrong try, with no third', () => {
      const { ui, container } = start();
      const answer = rightAnswer(container, level);
      fireEvent.click(wrong(container, 0));
      check(ui);
      retry(ui);
      fireEvent.click(wrong(container, 1));
      check(ui);
      expect(verdict(container)).toContain('Rangt');
      expect(verdict(container)).toContain(`Rétt svar: ${answer}`);
      expect(button(ui, 'Reyna aftur')).toBeNull();
      expect(button(ui, 'Næsta')).not.toBeNull();
    });

    it('has no second try after a right answer', () => {
      const { ui, container } = start();
      fireEvent.click(right(container));
      check(ui);
      expect(isRight(container)).toBe(true);
      expect(button(ui, 'Reyna aftur')).toBeNull();
    });
  });
}

describe('2. Spá fyrir um lögun', () => {
  function start() {
    const started = startLevel2();
    unmount = started.unmount;
    return started;
  }
  const at = (formula: string) => POOL.findIndex((m) => m.formula === formula);
  const fields = (container: HTMLElement) =>
    Array.from(container.querySelectorAll<HTMLInputElement>('#count-bonding, #count-lone'));

  it('tells a first wrong count which number to look at, without the answer', () => {
    const { ui, container } = start();
    answerCount(ui, container, 2, 1); // H₂O: 2 and 2
    expect(verdict(container)).toContain('Rangt');
    expect(verdict(container)).toContain(
      'Fjöldi tengisvæða er réttur. Skoðaðu ótengdu pörin aftur.'
    );
    expect(verdict(container)).not.toContain('Rétt svar');
    expect(verdict(container)).not.toMatch(/\d/);
    expect(button(ui, 'Reyna aftur')).not.toBeNull();
    for (const field of fields(container)) expect(field.disabled).toBe(true);
  });

  it('keeps the numbers typed for the second try, and counts a right one', () => {
    const { ui, container } = start();
    answerCount(ui, container, 2, 1);
    retry(ui);
    expect(fields(container).map((f) => f.value)).toEqual(['2', '1']);
    for (const field of fields(container)) expect(field.disabled).toBe(false);
    typeCount(container, 2, 2);
    check(ui);
    expect(isRight(container)).toBe(true);
    expect(verdict(container)).toContain('Samtals svæði rafeindaþéttleika: 4');
  });

  it('draws the molecule only when the shape is settled', () => {
    const { ui, container } = start();
    toShapeStep(ui, container, at('H₂O'));
    const drawn = () => container.querySelector('[data-revealed]') !== null;
    expect(drawn()).toBe(false);

    pickShape(ui, 'Ferflötungur');
    check(ui);
    expect(verdict(container)).toContain('Rangt');
    expect(verdict(container)).toContain('Þetta er rúmfræði rafeindapara');
    expect(verdict(container)).not.toContain('Bogin');
    expect(drawn()).toBe(false);

    retry(ui);
    expect(ui.getByRole('radio', { name: 'Ferflötungur' }).getAttribute('aria-checked')).toBe(
      'false'
    );
    pickShape(ui, 'Þríhyrningslaga pýramídi');
    check(ui);
    expect(verdict(container)).toContain('Rétt svar: Bogin');
    // The answer is out: the molecule is shown, right or wrong.
    expect(drawn()).toBe(true);
    expect(button(ui, 'Reyna aftur')).toBeNull();
  });

  it('gives a step with two shapes one try', () => {
    // BF₃: flat triangle or bent. Ruling one out would leave the answer.
    const { ui, container } = start();
    toShapeStep(ui, container, at('BF₃'));
    expect(options(container)).toHaveLength(2);
    pickShape(ui, 'Bogin');
    check(ui);
    expect(verdict(container)).toContain('Rangt');
    expect(verdict(container)).toContain('Rétt svar: Þríhyrningslaga flatt');
    expect(button(ui, 'Reyna aftur')).toBeNull();
    expect(button(ui, 'Næsta')).not.toBeNull();
    expect(container.querySelector('[data-revealed]')).not.toBeNull();
  });

  it('offers no more than two shapes only where the count of regions allows no more', () => {
    const { ui, container } = start();
    for (let index = 0; index < POOL.length; index++) {
      const m = POOL[index];
      answerCount(ui, container, m.bondingPairs, m.lonePairs);
      fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
      const offered = options(container).map((o) => o.textContent);
      expect(offered, m.formula).toContain(m.shape);
      if (m.wrongShape) expect(offered, m.formula).toContain(m.wrongShape);
      else expect(offered, m.formula).toEqual([m.shape]);
      pickShape(ui, m.shape);
      check(ui);
      expect(isRight(container), m.formula).toBe(true);
      // On to the next molecule: the angle, the explanation.
      fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
      fireEvent.change(container.querySelector('#vsepr-angle') as HTMLElement, {
        target: { value: m.angle },
      });
      check(ui);
      expect(isRight(container), m.formula).toBe(true);
      fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
      fireEvent.change(container.querySelector('textarea') as HTMLElement, {
        target: { value: 'Svæðin hrinda hvert öðru frá sér.' },
      });
      fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
      fireEvent.click(ui.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
    }
    expect(container.querySelector('[data-result]')?.textContent).toBe('30 af 30 rétt');
  });
});
