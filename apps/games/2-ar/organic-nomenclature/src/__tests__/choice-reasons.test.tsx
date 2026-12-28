// @vitest-environment jsdom
import { cleanup, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ChoiceItem } from '../components/ChoiceLevel';
import { Level1, LEVEL1_ITEMS } from '../components/Level1';
import { Level3, LEVEL3_ITEMS } from '../components/Level3';
import {
  advance,
  check,
  clockPastGuards,
  optionTexts,
  pick,
  retry,
  throughLevel1Teaching,
  throughLevel3Teaching,
  verdictText,
} from './play';

/**
 * Parts 1 and 3 are choices on the shared practice loop (`docs/game-ux-standard.md`): a
 * first wrong try is told what is wrong with the option picked, and not which option is
 * right; a right second try counts; a second wrong try prints the answer.
 *
 * So every option carries a reason of its own, and a wrong option's reason must not name the
 * right one. Both levels used to answer any wrong pick with the right answer and its
 * explanation, and part 1 kept a `Minnisblað` under its questions that held six of its ten
 * answers. Queries are scoped to the rendered container (vitest `retry: 2`).
 */

clockPastGuards();
afterEach(cleanup);

const LEVELS: [name: string, items: readonly ChoiceItem[]][] = [
  ['1. Forskeyti og viðskeyti', LEVEL1_ITEMS],
  ['3. Fimm virknihópar', LEVEL3_ITEMS],
];

/** Whether `text` holds `name` as a whole word: `metanól` does not hold `etanól`. */
const names = (text: string, name: string) => {
  const at = text.toLowerCase().indexOf(name.toLowerCase());
  if (at < 0) return false;
  const letter = /[\p{L}\p{N}]/u;
  const before = text[at - 1] ?? ' ';
  const after = text[at + name.length] ?? ' ';
  return !letter.test(before) && !letter.test(after);
};

describe.each(LEVELS)('%s: every option has its own reason', (_name, items) => {
  it('one right option per question, and a full sentence for each option', () => {
    for (const item of items) {
      expect(
        item.options.filter((o) => o.correct),
        item.question
      ).toHaveLength(1);
      expect(new Set(item.options.map((o) => o.text)).size, item.question).toBe(
        item.options.length
      );
      for (const option of item.options) {
        expect(
          option.explanation.trim().length,
          `${item.question}: ${option.text}`
        ).toBeGreaterThan(15);
        expect(option.explanation.trim(), `${item.question}: ${option.text}`).toMatch(/[.!?]$/);
      }
    }
  });

  it('a wrong option’s reason does not name the right option', () => {
    const leaks: string[] = [];
    for (const item of items) {
      const right = item.options.find((o) => o.correct)!;
      for (const option of item.options) {
        if (option.correct) continue;
        if (names(option.explanation, right.text))
          leaks.push(`${item.question} | ${option.text}: ${option.explanation}`);
      }
    }
    expect(leaks, leaks.join('\n')).toEqual([]);
  });
});

describe('Part 1 on the practice loop', () => {
  function start() {
    const onComplete = vi.fn();
    const { container } = render(<Level1 onComplete={onComplete} onBack={vi.fn()} />);
    const ui = within(container);
    throughLevel1Teaching(ui);
    return { container, ui, onComplete };
  }
  const first = LEVEL1_ITEMS[0];
  const right = first.options.find((o) => o.correct)!;
  const wrongs = first.options.filter((o) => !o.correct);

  it('says what is wrong with the pick first, and not which option is right', () => {
    const { container, ui } = start();
    pick(container, wrongs[0].text);
    check(ui);
    const text = verdictText(container);
    expect(text).toMatch(/Rangt/);
    expect(text).toContain(wrongs[0].explanation);
    expect(text).not.toContain('Rétt svar');
    expect(ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    expect(ui.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });

  it('counts a right second try', () => {
    const { container, ui, onComplete } = start();
    pick(container, wrongs[0].text);
    check(ui);
    retry(ui);
    pick(container, right.text);
    check(ui);
    expect(verdictText(container)).toMatch(/Rétt!/);
    advance(ui);
    for (const item of LEVEL1_ITEMS.slice(1)) {
      pick(container, item.options.find((o) => o.correct)!.text);
      check(ui);
      advance(ui);
    }
    expect(onComplete).toHaveBeenCalledWith(LEVEL1_ITEMS.length, LEVEL1_ITEMS.length);
  });

  it('prints the answer with a second wrong try, and offers no third', () => {
    const { container, ui } = start();
    pick(container, wrongs[0].text);
    check(ui);
    retry(ui);
    pick(container, wrongs[1].text);
    check(ui);
    const text = verdictText(container);
    expect(text).toContain(wrongs[1].explanation);
    expect(text).toContain(`Rétt svar: ${right.text}`);
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('has no Minnisblað under its questions', () => {
    const { container } = start();
    expect(container.textContent).not.toMatch(/Minnisblað/);
    expect(optionTexts(container)).toHaveLength(first.options.length);
  });
});

describe('Part 3 on the practice loop', () => {
  it('says what is wrong with each wrong option of the first question', () => {
    const first = LEVEL3_ITEMS[0];
    for (const wrong of first.options.filter((o) => !o.correct)) {
      const { container, unmount } = render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
      const ui = within(container);
      throughLevel3Teaching(ui);
      pick(container, wrong.text);
      check(ui);
      const text = verdictText(container);
      expect(text, wrong.text).toContain(wrong.explanation);
      expect(text, wrong.text).not.toContain('Rétt svar');
      unmount();
    }
  });
});
