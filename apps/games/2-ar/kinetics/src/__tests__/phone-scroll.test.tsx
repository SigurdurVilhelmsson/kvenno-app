// @vitest-environment jsdom
/**
 * Where the screen lands, and where focus goes, as the student moves through the game.
 *
 * Every screen here is taller than a phone. The browser keeps the scroll offset when React
 * swaps the content, so a level used to open part-way down (part 3's practice about 170 px
 * past its title), and focus fell to <body> each time the pressed button unmounted: Athuga,
 * Næsta, Byrja, the hint. The game uses the shared helpers in `@shared/utils` (`reveal.ts`,
 * `armed.ts`) and the shared practice loop, and these tests hold it to them:
 *
 * - A screen swap starts the new screen at the top, at every width, and focuses the section's
 *   name in its bar; back on the menu, the first level not yet done is focused.
 * - After Athuga, focus moves to the verdict, not to Næsta, so a second Enter lands on
 *   nothing; and the row after a check ignores a press within 400 ms of appearing, so a second
 *   tap cannot skip the verdict either.
 * - Næsta brings the new item's top back and focuses its title.
 * - Opening the hint focuses the hint, and "Reyna aftur" focuses the control again.
 *
 * jsdom has no layout, so every box is stubbed. Queries are scoped to the rendered container
 * (vitest `retry: 2`).
 */
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY } from '@shared/utils';

import App from '../App';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { challenges as level3 } from '../data/level3-questions';

/**
 * jsdom has no ResizeObserver, and part 1's collision demo sizes itself with one. A no-op is
 * enough: nothing here reads the drawings.
 */
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

/**
 * Animation frames wait in a queue until `frame()` runs the ones already asked for. Running
 * them at once would spin part 1's particle simulation, which asks for the next frame from
 * inside each one, forever.
 */
let frames = new Map<number, FrameRequestCallback>();
let lastFrame = 0;
function frame() {
  const due = [...frames.values()];
  frames = new Map();
  act(() => due.forEach((cb) => cb(0)));
}

/** A click, then the frame in which the game reveals and focuses what it opened. */
function press(el: Element) {
  fireEvent.click(el);
  frame();
}

/** Where every element's top is, as far as the components can tell. */
let top = -300;
let phone = true;
let clock = 1000;
const scrollBy = vi.fn();
const scrollTo = vi.fn();

beforeEach(() => {
  localStorage.clear();
  top = -300;
  phone = true;
  clock = 1000;
  scrollBy.mockClear();
  scrollTo.mockClear();
  window.scrollBy = scrollBy as unknown as typeof window.scrollBy;
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
  window.matchMedia = vi.fn((query: string) => ({
    matches: query === PHONE_QUERY && phone,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
  Object.defineProperty(window, 'innerHeight', { value: 640, configurable: true });
  Object.defineProperty(window, 'visualViewport', { value: undefined, configurable: true });
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  frames = new Map();
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    frames.set(++lastFrame, cb);
    return lastFrame;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    frames.delete(id);
  });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    () =>
      ({
        top,
        bottom: top + 100,
        left: 0,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: top,
        toJSON: () => ({}),
      }) as DOMRect
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const focused = () => document.activeElement as HTMLElement | null;

/** The answer option whose own text is exactly `text`. */
function option(container: HTMLElement, text: string): HTMLElement {
  const found = [...container.querySelectorAll<HTMLElement>('button.text-left')].find(
    (b) => b.querySelector('span.flex-1')?.textContent === text
  );
  if (!found) throw new Error(`no option "${text}"`);
  return found;
}

/** The position in the section's bar, "2 af 6". */
const position = (container: HTMLElement) =>
  container
    .querySelector('[aria-label$=" rétt"], span[aria-label*=" af "]')
    ?.getAttribute('aria-label');

describe('1. Áhrif á hvarfhraða', () => {
  function toLevel() {
    const { container } = render(<App />);
    const view = within(container);
    fireEvent.click(view.getByRole('button', { name: /1\. Áhrif á hvarfhraða/ }));
    return { container, view };
  }
  function toPractice() {
    const level = toLevel();
    fireEvent.click(level.view.getByRole('button', { name: 'Byrja' }));
    return level;
  }

  it('opens at the top, with focus on the name of the section', () => {
    const { view } = toLevel();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('1. Áhrif á hvarfhraða');

    // The teaching page ends in Byrja; the practice opens at the top the same way.
    scrollTo.mockClear();
    fireEvent.click(view.getByRole('button', { name: 'Byrja' }));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(view.getByRole('heading', { level: 2, name: 'Hvað er hvarfhraði?' })).toBeTruthy();
  });

  it('after Athuga focuses the verdict, and drops a Næsta press within 400 ms', () => {
    const { container, view } = toPractice();
    fireEvent.click(option(container, '0,5 M/s'));
    const check = view.getByRole('button', { name: 'Athuga' });
    press(check);

    const feedback = focused();
    expect(feedback?.getAttribute('role')).toBe('group');
    expect(feedback?.getAttribute('aria-label')).toBe('Niðurstaða');
    expect(feedback?.textContent).toContain('Rangt');
    // Athuga is gone, not relabelled: Næsta is a different element.
    expect(check.isConnected).toBe(false);
    const next = view.getByRole('button', { name: 'Næsta' });
    expect(next).not.toBe(feedback);

    clock += 150;
    fireEvent.click(next);
    expect(position(container)).toBe('1 af 6');
    // The second try is guarded the same way.
    fireEvent.click(view.getByRole('button', { name: 'Reyna aftur' }));
    expect(view.queryByRole('button', { name: 'Athuga' })).toBeNull();

    clock += 400;
    scrollBy.mockClear();
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(position(container)).toBe('2 af 6');
    // The card's top was above the screen: it comes back to the top of the screen.
    expect(scrollBy).toHaveBeenCalledWith({ top: -308, behavior: 'smooth' });
    expect(focused()?.textContent).toBe('Áhrif styrks');
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  });

  it('opening the hint focuses the hint, not <body>', () => {
    const { view } = toPractice();
    press(view.getByRole('button', { name: 'Vísbending' }));
    expect(focused()).not.toBe(document.body);
    expect(focused()?.textContent?.startsWith('Vísbending:')).toBe(true);
  });

  it('"Reyna aftur" focuses the options again, with nothing chosen', () => {
    const { container, view } = toPractice();
    fireEvent.click(option(container, '0,5 M/s'));
    press(view.getByRole('button', { name: 'Athuga' }));
    clock += 500;
    press(view.getByRole('button', { name: 'Reyna aftur' }));
    expect(focused()?.getAttribute('role')).toBe('radiogroup');
    expect(container.querySelector('[role="radio"][aria-checked="true"]')).toBeNull();
    expect((view.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('on a desktop too, a new screen starts at the top and focus moves the same way', () => {
    phone = false;
    const { container, view } = toPractice();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    fireEvent.click(option(container, '0,5 M/s'));
    press(view.getByRole('button', { name: 'Athuga' }));
    expect(focused()?.getAttribute('role')).toBe('group');
    clock += 500;
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(focused()?.textContent).toBe('Áhrif styrks');
  });
});

describe('2. Hraðalögmál', () => {
  it('opens the practice at the top, and after Athuga focuses the verdict', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const view = within(container);
    fireEvent.click(view.getByRole('button', { name: 'Byrja' }));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.textContent).toBe('2. Hraðalögmál');
    expect(view.getByRole('heading', { level: 2, name: 'Einföld hvörf' })).toBeTruthy();

    // Every row of order buttons: order 0.
    for (const row of container.querySelectorAll('.space-y-4 > div')) {
      fireEvent.click(row.querySelector('button')!);
    }
    fireEvent.click(view.getByRole('button', { name: 'M/s' }));
    press(view.getByRole('button', { name: 'Athuga' }));
    const verdict = focused();
    expect(verdict?.getAttribute('role')).toBe('group');
    expect(verdict?.getAttribute('aria-label')).toBe('Niðurstaða');
    expect(verdict?.textContent).toContain('Rangt');

    clock += 150;
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(position(container)).toBe('1 af 6');

    clock += 400;
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(focused()?.textContent).toBe('Mettað ensím');
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  });

  it('"Reyna aftur" focuses the orders, which keep the first try', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const view = within(container);
    fireEvent.click(view.getByRole('button', { name: 'Byrja' }));
    for (const row of container.querySelectorAll('.space-y-4 > div')) {
      fireEvent.click(row.querySelector('button')!);
    }
    fireEvent.click(view.getByRole('button', { name: 'M/s' }));
    press(view.getByRole('button', { name: 'Athuga' }));
    clock += 500;
    press(view.getByRole('button', { name: 'Reyna aftur' }));
    expect(focused()?.getAttribute('aria-labelledby')).toBe('kinetics-l2-orders');
    expect(container.querySelectorAll('[data-order-row] [aria-pressed="true"]')).toHaveLength(2);
  });

  it('Athuga drops a press within 400 ms of "Reyna aftur", so a double press spends no try', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const view = within(container);
    fireEvent.click(view.getByRole('button', { name: 'Byrja' }));
    for (const row of container.querySelectorAll('.space-y-4 > div')) {
      fireEvent.click(row.querySelector('button')!);
    }
    fireEvent.click(view.getByRole('button', { name: 'M/s' }));
    press(view.getByRole('button', { name: 'Athuga' }));
    clock += 500;
    press(view.getByRole('button', { name: 'Reyna aftur' }));

    // The answer is still the one marked wrong, and Athuga is live again.
    clock += 150;
    press(view.getByRole('button', { name: 'Athuga' }));
    expect(view.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(view.getByRole('button', { name: 'Athuga' })).toBeTruthy();

    clock += 400;
    press(view.getByRole('button', { name: 'Athuga' }));
    expect(focused()?.getAttribute('aria-label')).toBe('Niðurstaða');
    expect(view.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });
});

describe('3. Hvarfgangur', () => {
  function toPractice() {
    const { container } = render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
    const view = within(container);
    fireEvent.click(view.getByRole('button', { name: 'Byrja' }));
    return { container, view };
  }

  it('after Athuga focuses the verdict, and Næsta focuses the next title', () => {
    const { container, view } = toPractice();
    expect(focused()?.textContent).toBe('3. Hvarfgangur');
    fireEvent.click(option(container, 'NO₂'));
    press(view.getByRole('button', { name: 'Athuga' }));

    // The verdict is the shared panel: it says right or wrong, and why this option is not it.
    const verdict = focused();
    expect(verdict?.getAttribute('role')).toBe('group');
    expect(verdict?.textContent).toContain('Rangt');
    expect(verdict?.textContent).toContain(
      level3[0].options.find((o) => o.text === 'NO₂')?.explanation
    );
    // A first wrong try does not get the concept, which states the rule.
    expect(verdict?.textContent).not.toContain(level3[0].conceptExplanation);

    clock += 150;
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(position(container)).toBe(`1 af ${level3.length}`);

    clock += 400;
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(focused()?.textContent).toBe(level3[1].title);
  });

  it('sets short options two by two on a phone, and holds them there after a check', () => {
    const { container, view } = toPractice();
    const grid = () => container.querySelector('button.text-left')!.parentElement!;
    const twoByTwo: string[] = [];
    for (const [i, challenge] of level3.entries()) {
      const short = grid().classList.contains('phone:grid-cols-2');
      if (short) {
        twoByTwo.push(challenge.title);
        // The grid's gap is the only spacing: a phone:space-y-2 would win over phone:space-y-0.
        expect(grid().classList.contains('phone:space-y-2')).toBe(false);
      }
      fireEvent.click(container.querySelector<HTMLElement>('button.text-left')!);
      press(view.getByRole('button', { name: 'Athuga' }));
      // The reason is in the panel under the list, so the options do not move.
      expect(grid().classList.contains('phone:grid-cols-2')).toBe(short);
      if (i === level3.length - 1) break;
      clock += 500;
      fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    }
    // 'F (flúoratóm)' and every rate law are too long for half a 320 px card.
    expect(twoByTwo).toEqual([level3[3].title, level3[5].title]);
  });
});

describe('the menu', () => {
  it('on return, focuses the first level not yet done', () => {
    localStorage.setItem(
      'kinetics-progress',
      JSON.stringify({
        level1Completed: true,
        level1Score: 60,
        level2Completed: false,
        level2Score: 0,
        level3Completed: false,
        level3Score: 0,
        totalGamesPlayed: 1,
      })
    );
    const { container } = render(<App />);
    const view = within(container);
    fireEvent.click(view.getByRole('button', { name: /3\. Hvarfgangur/ }));
    expect(focused()?.tagName).toBe('H1');
    fireEvent.click(view.getByRole('button', { name: '← Til baka' }));
    expect(focused()?.getAttribute('data-level-card')).toBe('2');
  });
});
