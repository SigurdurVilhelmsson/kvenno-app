// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Level1, LEVEL1_ITEMS } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { StructureFromNameChallenge } from '../components/StructureFromNameChallenge';
import {
  begin,
  check,
  place,
  position,
  press,
  retry,
  throughLevel1Teaching,
  pick,
  typeName,
  verdictText,
} from './play';

/**
 * The second press of a double press must do nothing. `Næsta` and `Reyna aftur` stand where
 * `Athuga` was, so they ignore a press within 400 ms of appearing: a double tap on `Athuga`
 * cannot skip the verdict. And where the answer stays for the second try (a built name, a
 * typed name, a chain), the `Athuga` that comes back where `Reyna aftur` stood ignores a
 * press within 400 ms too, or a double tap on `Reyna aftur` would spend the second try on
 * the same wrong answer. The row under the verdict is a second `<PracticeActions>`, so each
 * of these screens keeps that guard itself (`useArmedSince`).
 *
 * A teaching page's `Áfram` stands where the next page's button will, so it ignores a press
 * within 400 ms of its page opening: a double tap turns one page, not two.
 *
 * The clock is held by hand. Queries are scoped to the rendered container.
 */

let clock = 1000;
const wait = (ms: number) => {
  clock += ms;
};
beforeEach(() => {
  clock = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('a second press right after `Áfram`', () => {
  it('does not turn a teaching page nobody has read', () => {
    const { container } = render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    const cards = () => container.querySelectorAll('[data-group-card]').length;
    expect(cards()).toBe(4);
    // A press right after the page opened turns nothing.
    wait(100);
    press(ui, 'Áfram');
    expect(cards()).toBe(4);
    wait(400);
    press(ui, 'Áfram');
    // The second tap of a double tap lands on `Byrja`, which stands where `Áfram` did: the
    // page on the ester stays.
    wait(100);
    press(ui, 'Byrja');
    expect(cards()).toBe(1);
    expect(container.querySelector('h2')?.textContent).toBe('Ester');
    expect(container.querySelectorAll('[role="radio"]')).toHaveLength(0);
    wait(400);
    press(ui, 'Byrja');
    expect(container.querySelectorAll('[role="radio"]')).toHaveLength(4);
  });
});

describe('a second press right after `Athuga`', () => {
  it('does not skip a verdict in part 1', () => {
    const { container } = render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    throughLevel1Teaching(ui, () => wait(500));
    wait(500);
    pick(container, LEVEL1_ITEMS[0].options.find((o) => !o.correct)!.text);
    check(ui);
    wait(100);
    press(ui, 'Næsta');
    press(ui, 'Reyna aftur');
    expect(position(container)).toBe('1/10');
    expect(verdictText(container)).toMatch(/Rangt/);
    wait(400);
    press(ui, 'Næsta');
    expect(position(container)).toBe('2/10');
  });
});

describe('a second press right after `Reyna aftur`', () => {
  it('does not spend the second try on a typed name', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    begin(ui);
    press(ui, 'Skrifa nafnið í staðinn');
    typeName(container, 'própen');
    check(ui);
    wait(500);
    retry(ui);
    wait(150);
    check(ui);
    expect(verdictText(container)).toBe('');
    // Enter in the field presses the same button.
    fireEvent.keyDown(container.querySelector('input[type=text]')!, { key: 'Enter' });
    expect(verdictText(container)).toBe('');
    wait(400);
    check(ui);
    expect(verdictText(container)).toMatch(/Rangt.*Rétt svar: etan\./);
  });

  it('does not spend it on a built name', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    begin(ui);
    place(container, 'próp-', 'zone-prefix');
    place(container, '-en', 'zone-suffix');
    check(ui);
    wait(500);
    retry(ui);
    wait(150);
    check(ui);
    expect(verdictText(container)).toBe('');
    wait(400);
    check(ui);
    expect(verdictText(container)).toMatch(/Rétt svar: etan\./);
  });

  it('does not spend it on a chain in Byggja sameindir', () => {
    const { container } = render(
      <StructureFromNameChallenge onComplete={vi.fn()} onBack={vi.fn()} />
    );
    const ui = within(container);
    begin(ui);
    check(ui);
    wait(500);
    retry(ui);
    wait(150);
    check(ui);
    expect(verdictText(container)).toBe('');
    wait(400);
    check(ui);
    expect(verdictText(container)).toMatch(/Rétt svar: 3 kolefni og eingöngu eintengi\./);
  });
});
