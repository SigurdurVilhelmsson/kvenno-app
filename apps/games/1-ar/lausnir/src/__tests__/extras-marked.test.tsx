// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EXTRA_LABEL, EXTRAS_NOTE, EXTRAS_OPEN } from '@shared/components';

import { Level3 } from '../components/Level3';
import type { Problem } from '../types';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * The problem in ppm or ppb is Ítarefni (Siggi, 2026-12-24, part D of the
 * leftover round): the course need not reach it, so it carries the mark and
 * comes last, and "each level counts its taught items only … The Ítarefni items
 * follow, marked, and a student may stop before them." (2026-12-23). So Stig 3
 * ends `N af 10 rétt`, and its result offers the eleventh problem, uncounted.
 *
 * The level is the real component, played through its buttons.
 */

const generated: Problem[] = [];
vi.mock('../utils/problem-generator', async (importOriginal) => {
  const real = await importOriginal<typeof import('../utils/problem-generator')>();
  return {
    ...real,
    generateProblem: (...args: Parameters<typeof real.generateProblem>) => {
      const p = real.generateProblem(...args);
      generated.push(p);
      return p;
    },
  };
});
vi.mock('../utils/concentration-units', async (importOriginal) => {
  const real = await importOriginal<typeof import('../utils/concentration-units')>();
  return {
    ...real,
    generateUnitProblem: (...args: Parameters<typeof real.generateUnitProblem>) => {
      const p = real.generateUnitProblem(...args);
      generated.push(p);
      return p;
    },
  };
});

clockPastNextGuard();
beforeEach(() => {
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(cleanup);

const TOTAL = 10;

function open() {
  generated.length = 0;
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<Level3 onComplete={onComplete} onBack={onBack} />);
  const ui = within(container);
  const press = (name: string | RegExp) => fireEvent.click(ui.getByRole('button', { name }));
  const problem = () => {
    const question = container.querySelector('[data-item-start] p.text-lg')?.textContent;
    return generated.find((p) => p.question === question)!;
  };
  const answer = (value: number) => {
    fireEvent.change(ui.getByRole('textbox'), {
      target: { value: String(value).replace('.', ',') },
    });
    press('Athuga');
  };
  const next = () => press(/^(Næsta|Sjá niðurstöður)$/);
  const result = () => container.querySelector('[data-result]')?.textContent ?? null;
  const position = () => container.querySelector('[aria-label*=" af "]')?.textContent ?? null;
  const mark = () => container.querySelector('[data-item-start] [data-extra-mark]');
  const verdict = () => container.querySelector('.feedback-panel')?.textContent ?? '';
  /** Answer the counted problems, the first `right` of them right. */
  const playTaught = (right = TOTAL) => {
    const seen: Problem[] = [];
    for (let i = 0; i < TOTAL; i++) {
      seen.push(problem());
      answer(i < right ? problem().answer : problem().answer / 3);
      next();
    }
    return seen;
  };
  return {
    container,
    ui,
    press,
    problem,
    answer,
    next,
    result,
    position,
    mark,
    verdict,
    playTaught,
    onComplete,
    onBack,
  };
}

describe('Stig 3 counts ten problems', () => {
  it('numbers them out of ten, none in ppm or ppb and none marked', () => {
    // The set is drawn at random, so several are played.
    for (let round = 0; round < 6; round++) {
      const s = open();
      const kinds: string[] = [];
      for (let i = 0; i < TOTAL; i++) {
        expect(s.position()).toBe(`${i + 1}/${TOTAL}`);
        expect(s.mark()).toBeNull();
        expect(s.container.textContent).not.toMatch(/ppm|ppb/);
        kinds.push(s.problem().type);
        s.answer(s.problem().answer);
        s.next();
      }
      // The two other units stay counted, and stand last.
      expect(kinds.slice(-2).sort()).toEqual(['massPercent', 'moleFraction']);
      expect(s.result()).toBe(`${TOTAL} af ${TOTAL} rétt`);
      cleanup();
    }
  });

  it('records the result once, as it opens', () => {
    const s = open();
    s.playTaught(7);
    expect(s.result()).toBe(`7 af ${TOTAL} rétt`);
    expect(s.onComplete).toHaveBeenCalledTimes(1);
    expect(s.onComplete).toHaveBeenCalledWith(7, TOTAL);
  });
});

describe('the problem in ppm or ppb', () => {
  it('is offered on the result, marked, and a student may leave without it', () => {
    const s = open();
    s.playTaught();
    const box = s.container.querySelector('[data-result-extras]');
    expect(box?.textContent).toContain(EXTRAS_NOTE);
    expect(box?.querySelector('[data-extra-mark]')?.textContent).toBe(EXTRA_LABEL);
    s.press('Til baka í valmynd');
    expect(s.onBack).toHaveBeenCalledTimes(1);
  });

  it('opens at its own count with the mark, and its formula on the card', () => {
    const s = open();
    s.playTaught();
    s.press(EXTRAS_OPEN);
    expect(s.position()).toBe('1/1');
    expect(s.mark()?.textContent).toContain(EXTRA_LABEL);
    expect(s.problem().type).toBe('ppm');
    const card = s.ui.getByRole('complementary', { name: 'Formúlukort' });
    expect(card.textContent).toMatch(/ppm = .*10⁶/);
    expect(card.textContent).toMatch(/ppb = .*10⁹/);
  });

  it('leads back to the same result, right or wrong, and records nothing new', () => {
    for (const right of [true, false]) {
      const s = open();
      s.playTaught(6);
      s.press(EXTRAS_OPEN);
      s.answer(right ? s.problem().answer : s.problem().answer / 3);
      expect(s.verdict()).toContain(right ? 'Rétt!' : 'Rangt');
      s.next();
      expect(s.result()).toBe(`6 af ${TOTAL} rétt`);
      expect(s.onComplete).toHaveBeenCalledTimes(1);
      cleanup();
    }
  });

  it('no hint warns of a count there, and no verdict speaks of one', () => {
    const s = open();
    s.playTaught();
    s.press(EXTRAS_OPEN);
    for (let i = 0; i < 3; i++) {
      expect(s.container.querySelector('[data-hint-costs]')).toBeNull();
      s.press('Vísbending');
    }
    expect(s.container.textContent).toContain('Vísbending 3:');
    s.answer(s.problem().answer);
    expect(s.verdict()).toContain('Rétt!');
    expect(s.container.textContent).not.toMatch(/telst (þá )?ekki með/);
    s.next();
    expect(s.result()).toBe(`${TOTAL} af ${TOTAL} rétt`);
  });

  it('"Æfa aftur" draws a new set and a new problem after it', () => {
    const s = open();
    const first = s.playTaught().map((p) => p.question);
    s.press(EXTRAS_OPEN);
    const firstExtra = s.problem();
    s.answer(firstExtra.answer);
    s.next();
    s.press('Æfa aftur');
    expect(s.position()).toBe(`1/${TOTAL}`);
    const second = s.playTaught(4).map((p) => p.question);
    expect(second).not.toEqual(first);
    expect(s.result()).toBe(`4 af ${TOTAL} rétt`);
    expect(s.onComplete).toHaveBeenLastCalledWith(4, TOTAL);
    s.press(EXTRAS_OPEN);
    expect(s.problem()).not.toBe(firstExtra);
  });
});
