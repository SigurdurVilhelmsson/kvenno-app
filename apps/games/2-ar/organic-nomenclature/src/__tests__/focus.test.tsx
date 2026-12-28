// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Level1, LEVEL1_ITEMS, LEVEL1_TITLE } from '../components/Level1';
import { hintFor, Level2, LEVEL2_TITLE, molecules } from '../components/Level2';
import { Level3, LEVEL3_ITEMS } from '../components/Level3';
import {
  BUILD_CHALLENGES,
  BUILD_TITLE,
  hintFor as buildHintFor,
  StructureFromNameChallenge,
} from '../components/StructureFromNameChallenge';
import {
  advance,
  begin,
  check,
  nameField,
  openHint,
  pick,
  place,
  press,
  retry,
  throughLevel3Teaching,
  typeName,
} from './play';

/**
 * Where focus goes (design P3): after `Athuga` to the verdict group, never to `Næsta` and
 * never to `<body>`; after `Reyna aftur` back to the control; on a new item to the item; on a
 * new page to the section's name. The move waits for a frame, so the timers are faked and
 * stepped by hand. Queries are scoped to the rendered container (vitest `retry: 2`).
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
  // Never Næsta, nor a group that holds it: a second Enter must land on nothing.
  expect(focused()?.textContent).not.toMatch(/Næsta|Reyna aftur/);
}
function expectItemFocused(text: string) {
  expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  expect(focused()?.textContent).toContain(text);
}

describe('1. Forskeyti og viðskeyti', () => {
  it('focuses the section’s name on each page, then the verdict, the options and the next question', () => {
    const { container } = render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    // A page's button ignores a press within 400 ms of the page opening.
    wait();
    press(ui, 'Áfram');
    frame();
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe(LEVEL1_TITLE);
    expect(container.textContent).toContain('Viðskeyti (tegund tengja)');

    // Back to the first page is not offered; on through the chain to the questions.
    wait();
    press(ui, 'Áfram');
    press(ui, 'Bæta við kolefni');
    fireEvent.click(ui.getByRole('button', { name: /^Tengið milli C1 og C2/ }));
    wait();
    begin(ui);
    frame();
    expect(focused()?.tagName).toBe('H1');

    const [first, second] = LEVEL1_ITEMS;
    pick(container, first.options.find((o) => !o.correct)!.text);
    check(ui);
    frame();
    expectVerdictFocused('Rangt');
    wait();
    retry(ui);
    frame();
    expect(focused()?.getAttribute('role')).toBe('radiogroup');

    pick(container, first.options.find((o) => o.correct)!.text);
    check(ui);
    frame();
    expectVerdictFocused('Rétt!');
    wait();
    advance(ui);
    frame();
    expectItemFocused(second.question);
  });
});

describe('3. Fimm virknihópar', () => {
  it('focuses the verdict, then the next question', () => {
    const { container } = render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    throughLevel3Teaching(ui, wait);
    frame();
    const [first, second] = LEVEL3_ITEMS;
    pick(container, first.options.find((o) => o.correct)!.text);
    check(ui);
    frame();
    expectVerdictFocused('Rétt!');
    wait();
    advance(ui);
    frame();
    expectItemFocused(second.question);
  });
});

describe('2. Alkanar, alkenar og alkýnar', () => {
  function start() {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    begin(ui);
    frame();
    return { container, ui };
  }

  it('opens its molecules with the section’s name focused', () => {
    start();
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe(LEVEL2_TITLE);
  });

  it('a typed name: the verdict, then the field with what was typed, then the next molecule', () => {
    const { container, ui } = start();
    press(ui, 'Skrifa nafnið í staðinn');
    typeName(container, 'própen');
    check(ui);
    frame();
    expectVerdictFocused('Rangt');
    wait();
    retry(ui);
    frame();
    expect(focused()).toBe(nameField(container));
    expect(nameField(container)!.value).toBe('própen');

    wait();
    typeName(container, molecules[0].correctName);
    check(ui);
    frame();
    expectVerdictFocused('Rétt!');
    wait();
    advance(ui);
    frame();
    expectItemFocused('Hvert er nafn þessarar sameindar?');
    expect(focused()?.textContent).toContain(molecules[1].formula);
  });

  it('a built name: the verdict, then the name as it was built', () => {
    const { container, ui } = start();
    place(container, 'próp-', 'zone-prefix');
    place(container, '-en', 'zone-suffix');
    check(ui);
    frame();
    expectVerdictFocused('Rangt');
    wait();
    retry(ui);
    frame();
    expect(focused()?.hasAttribute('data-built-name')).toBe(true);
    expect(focused()?.textContent).toContain('própen');
  });

  it('moves focus to the hint when `Vísbending` opens it', () => {
    const { ui } = start();
    openHint(ui);
    frame();
    expect(focused()?.textContent).toContain(hintFor(molecules[0]));
    expect(ui.queryByRole('button', { name: 'Vísbending' })).toBeNull();
  });

  it('an unreadable name leaves the field as it is and opens no verdict', () => {
    const { container, ui } = start();
    press(ui, 'Skrifa nafnið í staðinn');
    typeName(container, 'abc');
    check(ui);
    frame();
    expect(container.querySelector('.feedback-panel')).toBeNull();
    expect(nameField(container)!.value).toBe('abc');
    expect(within(container).getByRole('alert')).toBeTruthy();
  });
});

describe('Byggja sameindir', () => {
  function start() {
    const { container } = render(
      <StructureFromNameChallenge onComplete={vi.fn()} onBack={vi.fn()} />
    );
    const ui = within(container);
    begin(ui);
    frame();
    return { container, ui };
  }

  it('opens its names with the section’s name focused', () => {
    start();
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe(BUILD_TITLE);
  });

  it('focuses the verdict, the chain after `Reyna aftur`, and the next name', () => {
    const { ui } = start();
    check(ui);
    frame();
    expectVerdictFocused('Rangt');
    wait();
    retry(ui);
    frame();
    expect(focused()?.getAttribute('aria-label')).toBe('Keðjan sem þú byggir');
    wait();
    press(ui, 'Fjarlægja kolefni');
    check(ui);
    frame();
    expectVerdictFocused('Rétt!');
    wait();
    advance(ui);
    frame();
    expectItemFocused(BUILD_CHALLENGES[1].name);
  });

  it('moves focus to the hint when `Vísbending` opens it, not to <body>', () => {
    const { ui } = start();
    openHint(ui);
    frame();
    expect(focused()?.textContent).toContain(buildHintFor(BUILD_CHALLENGES[0]));
    expect(focused()).not.toBe(document.body);
  });
});
