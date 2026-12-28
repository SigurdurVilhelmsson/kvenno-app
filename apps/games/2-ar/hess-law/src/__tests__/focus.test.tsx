// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { CHALLENGES } from '../data/challenges';
import { PUZZLES } from '../data/puzzles';
import {
  answerLevel1,
  answerLevel3,
  begin,
  check,
  level1Options,
  missPuzzle,
  retry,
  solvePuzzle,
} from './level-play';

/**
 * Where focus goes (design P3): after `Athuga` to the verdict group, never to `Næsta` and
 * never to `<body>`; after `Reyna aftur` back to the control; on a new item to its title.
 * The move waits for a frame, so the timers are faked and stepped by hand.
 */

let clock = 1000;
beforeEach(() => {
  vi.useFakeTimers();
  clock = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** The frame the focus move waits for. */
const frame = () =>
  act(() => {
    vi.advanceTimersByTime(50);
  });
const focused = () => document.activeElement as HTMLElement | null;
const wait = (ms = 500) => {
  clock += ms;
};

function expectVerdictFocused(text: 'Rétt!' | 'Rangt') {
  expect(focused()?.getAttribute('role')).toBe('group');
  expect(focused()?.getAttribute('aria-label')).toBe('Niðurstaða');
  expect(focused()?.textContent).toContain(text);
}

describe('1. Formerki ΔH og reglurnar tvær', () => {
  it('focuses the verdict, the options after `Reyna aftur`, and the next item’s title', () => {
    const { container } = render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    begin(ui);
    frame();
    answerLevel1(ui, level1Options(0).right);
    frame();
    expectVerdictFocused('Rétt!');
    wait();
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
    frame();
    expect(focused()?.textContent).toBe(CHALLENGES[1].title);

    answerLevel1(ui, level1Options(1).wrong);
    frame();
    expectVerdictFocused('Rangt');
    wait();
    retry(ui);
    frame();
    expect(focused()?.getAttribute('role')).toBe('radiogroup');
    expect(focused()).not.toBe(document.body);
  });
});

describe('2. Jöfnur lagðar saman', () => {
  it('focuses the verdict after a wrong check and after the solve', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    frame();
    missPuzzle(ui, container);
    frame();
    expectVerdictFocused('Rangt');

    // A second wrong check of other cards gets a verdict of its own, focused again.
    fireEvent.click(container.querySelectorAll<HTMLElement>('[data-equation-select]')[1]);
    expect(container.querySelector('.feedback-panel')).toBeNull();
    check(ui);
    frame();
    expectVerdictFocused('Rangt');

    fireEvent.click(ui.getByRole('button', { name: 'Hreinsa' }));
    solvePuzzle(ui, container, PUZZLES[0]);
    frame();
    expectVerdictFocused('Rétt!');
    wait();
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
    frame();
    expect(focused()?.textContent).toBe(PUZZLES[1].title);
  });

  it('focuses the next puzzle’s title after `Sleppa`', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    frame();
    missPuzzle(ui, container);
    frame();
    wait();
    fireEvent.click(ui.getByRole('button', { name: 'Sleppa' }));
    frame();
    expect(focused()?.textContent).toBe(PUZZLES[1].title);
  });
});

describe('3. ΔH úr myndunarvermi', () => {
  it('focuses the verdict, then the field after `Reyna aftur`', () => {
    const { container } = render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    begin(ui);
    frame();
    answerLevel3(ui, '1');
    frame();
    expectVerdictFocused('Rangt');
    wait();
    retry(ui);
    frame();
    const field = ui.getByRole('textbox') as HTMLInputElement;
    expect(focused()).toBe(field);
    expect(field.value).toBe('1');
  });
});
