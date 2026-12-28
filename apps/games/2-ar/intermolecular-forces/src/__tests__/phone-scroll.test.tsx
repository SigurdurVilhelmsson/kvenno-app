// @vitest-environment jsdom
/**
 * Where the screen lands, and where focus goes, as the student moves through the game.
 *
 * Every screen here is taller than a phone. The browser keeps the scroll offset when React
 * swaps the content, so the part 1 quiz used to open about 870 px down with the molecule above
 * the screen, and focus fell to <body> each time the button that was pressed unmounted. The
 * game uses the shared helpers in `@shared/utils` (`reveal.ts`, `armed.ts`), and these tests
 * hold it to them:
 *
 * - A section opens at the top, at every width, with the bar that names it focused
 *   (docs/game-ux-standard.md); back on the menu, the first level not yet done is focused.
 * - After Athuga, focus moves to the verdict, not to Næsta, so a second Enter lands on
 *   nothing; and Næsta ignores a press within 400 ms of appearing, so a second tap cannot
 *   skip the verdict either.
 * - Reyna aftur takes the verdict away, and focus returns to the answer to be corrected.
 * - Næsta brings the new item's top back and focuses its first line.
 *
 * jsdom has no layout, so every box is stubbed. Queries are scoped to the rendered container
 * (vitest `retry: 2`).
 */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY } from '@shared/utils';

import App from '../App';
import { LeysniScreen } from '../components/LeysniScreen';
import {
  button,
  radioWith,
  radios,
  setOrder,
  setTicks,
  startFasar,
  startLevel1,
  startLevel2,
  startLevel3,
  tickBoxes,
} from './playthrough';

/** Where every element's top is, as far as the components can tell. -300 is scrolled past. */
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
  // Frames run at once, so the commit reveal can be read synchronously.
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    cb(0);
    return 0;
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
const isVerdict = (el: HTMLElement | null) =>
  el?.getAttribute('role') === 'group' && el.getAttribute('aria-label') === 'Niðurstaða';
/** The section bar's place in the run, which it gives as an accessible name. */
const position = (container: HTMLElement) =>
  container.querySelector('[aria-label$=" af 10"]')?.getAttribute('aria-label');
const check = (container: HTMLElement) => fireEvent.click(button(container, 'Athuga'));
const card = (container: HTMLElement, id: number | string) =>
  container.querySelector(`[data-level-card="${id}"]`) as HTMLElement;

const SECTIONS: [number | string, string][] = [
  ['kanna', 'Kanna'],
  ['naermynd', 'Nærmynd'],
  ['leysni', 'Leysni'],
  [1, '1. Greina kraftana'],
  [2, '2. Raða eftir eiginleikum'],
  [3, '3. Skýra eiginleika efna'],
  ['vetnistengi', 'Hvar verkar vetnistengið?'],
  ['fasar', 'Fasabreytingar og fasarit'],
  ['lausnir', 'Samþynningareiginleikar'],
];

describe('the menu', () => {
  for (const at of ['phone', 'laptop'] as const) {
    it(`opens every section at the top on a ${at}, with its name focused`, () => {
      // The menu is longer than a laptop screen too, and a section would open at its offset.
      phone = at === 'phone';
      const { container } = render(<App />);
      expect(scrollTo).not.toHaveBeenCalled();

      for (const [id, title] of SECTIONS) {
        scrollTo.mockClear();
        fireEvent.click(card(container, id));
        expect(scrollTo, title).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
        // Every section screen opens with the bar that names it.
        expect(focused()?.tagName, title).toBe('H1');
        expect(focused()?.textContent, title).toBe(title);
        fireEvent.click(button(container, '← Til baka'));
      }
    });
  }

  it('on return, focuses the first level not yet done', () => {
    localStorage.setItem(
      'imf-progress',
      JSON.stringify({
        level1Completed: true,
        level1Score: 90,
        level2Completed: false,
        level2Score: 0,
        level3Completed: false,
        level3Score: 0,
        totalGamesPlayed: 1,
      })
    );
    const { container } = render(<App />);
    fireEvent.click(card(container, 3));
    fireEvent.click(button(container, '← Til baka'));
    expect(focused()?.getAttribute('data-level-card')).toBe('2');
  });
});

describe('1. Greina kraftana', () => {
  it('opens the molecules at the top, with the section named and focused', () => {
    const { container } = startLevel1();
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('1. Greina kraftana');
    expect(position(container)).toBe('1 af 10');
  });

  it('after Athuga focuses the verdict, and drops a Næsta press within 400 ms', () => {
    const { container } = startLevel1();
    // Water with London forces alone: wrong.
    setTicks(container, ['london']);
    check(container);

    expect(isVerdict(focused())).toBe(true);
    expect(focused()?.textContent).toContain('Rangt');

    clock += 150;
    fireEvent.click(button(container, 'Næsta'));
    expect(position(container)).toBe('1 af 10');

    clock += 400;
    scrollBy.mockClear();
    fireEvent.click(button(container, 'Næsta'));
    expect(position(container)).toBe('2 af 10');
    // The card's top was above the screen: it comes back to the top edge, on a phone in one
    // jump so the reveal of Athuga measures the page at rest, and the formula is focused.
    expect(scrollBy).toHaveBeenCalledWith({ top: -300, behavior: 'auto' });
    expect(focused()?.textContent).toBe('CH₄');
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  });

  it('Reyna aftur drops a press within 400 ms, then returns focus to the ticks, which stay', () => {
    const { container } = startLevel1();
    setTicks(container, ['london']);
    check(container);

    clock += 150;
    fireEvent.click(button(container, 'Reyna aftur'));
    expect(isVerdict(focused())).toBe(true);

    clock += 400;
    fireEvent.click(button(container, 'Reyna aftur'));
    expect(container.querySelector('[aria-label="Niðurstaða"]')).toBeNull();
    expect(focused()?.contains(tickBoxes(container)[0])).toBe(true);
    expect(tickBoxes(container).map((box) => box.getAttribute('aria-checked'))).toEqual([
      'true',
      'false',
      'false',
    ]);

    // The ticks are still the ones marked wrong: a check within 400 ms spends no try on them.
    clock += 150;
    check(container);
    expect(container.querySelector('[aria-label="Niðurstaða"]')).toBeNull();
    clock += 400;
    check(container);
    expect(isVerdict(focused())).toBe(true);
    expect(container.textContent).not.toContain('Reyna aftur');
  });

  it('the hint takes focus when it opens, since its button is gone', () => {
    const { container } = startLevel1();
    fireEvent.click(button(container, 'Vísbending'));
    expect(focused()?.textContent).toMatch(/^Vísbending: /);
  });

  it('on a laptop, moves focus the same way', () => {
    phone = false;
    const { container } = startLevel1();
    expect(focused()?.tagName).toBe('H1');
    setTicks(container, ['london']);
    check(container);
    expect(isVerdict(focused())).toBe(true);
    clock += 500;
    fireEvent.click(button(container, 'Næsta'));
    expect(focused()?.textContent).toBe('CH₄');
  });
});

describe('2. Raða eftir eiginleikum', () => {
  it('after Athuga focuses the verdict, and Næsta focuses the next question', () => {
    const { container } = startLevel2();
    setOrder(container, 0, ['C', 'B', 'A']);
    check(container);
    expect(isVerdict(focused())).toBe(true);

    clock += 150;
    fireEvent.click(button(container, 'Næsta'));
    expect(position(container)).toBe('1 af 10');

    clock += 400;
    fireEvent.click(button(container, 'Næsta'));
    expect(position(container)).toBe('2 af 10');
    expect(focused()?.tagName).toBe('H2');
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  });

  it('Athuga drops a press within 400 ms of Reyna aftur, so a double press spends no try', () => {
    const { container } = startLevel2();
    setOrder(container, 0, ['C', 'B', 'A']);
    check(container);
    clock += 500;
    fireEvent.click(button(container, 'Reyna aftur'));

    // The order is still the one marked wrong.
    clock += 150;
    check(container);
    expect(container.querySelector('[aria-label="Niðurstaða"]')).toBeNull();
    clock += 400;
    check(container);
    expect(isVerdict(focused())).toBe(true);
    expect(container.textContent).not.toContain('Reyna aftur');
  });
});

describe('3. Skýra eiginleika efna', () => {
  it('after Athuga focuses the verdict, and Næsta focuses the next title', () => {
    const { container } = startLevel3();
    fireEvent.click(radios(container)[0]);
    check(container);
    expect(isVerdict(focused())).toBe(true);

    clock += 150;
    fireEvent.click(button(container, 'Næsta'));
    expect(position(container)).toBe('1 af 10');

    clock += 400;
    fireEvent.click(button(container, 'Næsta'));
    expect(position(container)).toBe('2 af 10');
    expect(focused()?.tagName).toBe('H2');
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  });
});

describe('a practice beside the levels', () => {
  it('focuses the verdict after Athuga, and the field again after Reyna aftur', () => {
    const { container } = startFasar();
    expect(focused()?.textContent).toBe('Fasabreytingar og fasarit');
    const field = () => container.querySelector<HTMLInputElement>('input[aria-label^="Svar í"]')!;
    fireEvent.change(field(), { target: { value: '65,7' } });
    check(container);
    expect(isVerdict(focused())).toBe(true);

    clock += 500;
    fireEvent.click(button(container, 'Reyna aftur'));
    expect(focused()).toBe(field());
    expect(field().value).toBe('65,7');

    // The number is still the one marked wrong: a check within 400 ms spends no try on it,
    // from the button or from Enter in the field, where focus is.
    clock += 150;
    check(container);
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(container.querySelector('[aria-label="Niðurstaða"]')).toBeNull();

    clock += 400;
    check(container);
    expect(isVerdict(focused())).toBe(true);
    expect(container.textContent).not.toContain('Reyna aftur');
    clock += 500;
    fireEvent.click(button(container, 'Næsta'));
    expect(position(container)).toBe('2 af 10');
    // The item starts at its setting, with the question under it.
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
    expect(focused()?.querySelector('h2')).not.toBeNull();
  });

  it('Enter in the field checks the answer, as Athuga does', () => {
    const { container } = startFasar();
    const field = container.querySelector<HTMLInputElement>('input[aria-label^="Svar í"]')!;
    fireEvent.change(field, { target: { value: '65,7' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(isVerdict(focused())).toBe(true);
    expect(focused()?.textContent).toContain('Rangt');
  });

  it('Enter in an empty field checks nothing', () => {
    const { container } = startFasar();
    const field = container.querySelector<HTMLInputElement>('input[aria-label^="Svar í"]')!;
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(container.querySelector('[aria-label="Niðurstaða"]')).toBeNull();
    expect(container.querySelector('[role="alert"]')).toBeNull();
  });
});

describe('Leysni', () => {
  it('focuses what happened, and Áfram drops a press within 400 ms', () => {
    const { container } = render(<LeysniScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(radioWith(container, 'Já, leysist'));
    fireEvent.click(button(container, 'Sjá hvað gerist'));
    expect(focused()?.getAttribute('role')).toBe('group');
    expect(focused()?.textContent).toContain('Spáin stóðst');

    clock += 150;
    fireEvent.click(button(container, 'Áfram'));
    expect(container.textContent).toContain('1/6');

    clock += 400;
    fireEvent.click(button(container, 'Áfram'));
    expect(container.textContent).toContain('2/6');
  });
});
