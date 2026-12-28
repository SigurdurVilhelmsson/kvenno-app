// @vitest-environment jsdom
/**
 * Where the screen lands, and where focus goes, as a student moves through the game.
 *
 * On a phone every screen of this game is taller than the viewport, and the browser keeps the
 * old scroll offset when React swaps the content. Without help, a student who taps Næsta at the
 * foot of the screen lands below the next question, and opening part 2 from the menu lands
 * halfway down its teaching text. The game uses the shared helpers in `@shared/utils`
 * (`reveal.ts`, `armed.ts`) and the shared practice loop, and these tests hold it to them:
 *
 * - A screen swap starts the new screen at the top, at every width, and focuses the section's
 *   name in its bar. Back on the menu, the first level not yet done is focused.
 * - After Athuga, focus moves to the verdict, not to Næsta, so a second Enter lands on
 *   nothing; and the row after a check ignores a press within 400 ms of appearing, so a second
 *   tap cannot skip the verdict either.
 * - Næsta brings the new item's top back and focuses its own start (its n value, its element).
 * - "Reyna aftur" focuses the control again: the options, or the field with what was typed.
 *
 * jsdom has no layout, so every box is stubbed. Queries are scoped to the rendered container
 * (vitest `retry: 2`).
 */
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY } from '@shared/utils';

import App from '../App';
import { GildiScreen } from '../components/GildiScreen';
import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { configPuzzles } from '../data/electron-configs';
import { periodicPuzzles } from '../data/periodic-configs';
import { puzzles } from '../data/quantum-numbers';
import { radios, setTicks, tickBoxes } from './playthrough';

/** Animation frames wait in a queue until `frame()` runs the ones already asked for. */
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
const TOP = { top: 0, behavior: 'auto' };

/** The position in the section's bar, "2 af 8". */
const position = (container: HTMLElement) =>
  container.querySelector('span[aria-label*=" af "]')?.getAttribute('aria-label');

/** The verdict group focus lands in after a check. */
function expectVerdictFocused(text: 'Rétt!' | 'Rangt') {
  expect(focused()?.getAttribute('role')).toBe('group');
  expect(focused()?.getAttribute('aria-label')).toBe('Niðurstaða');
  expect(focused()?.textContent).toContain(text);
}

describe('1. Skammtatölur', () => {
  function toLevel() {
    const { container } = render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    return { container, view: within(container) };
  }
  function toPractice() {
    const level = toLevel();
    for (const label of ['Áfram', 'Áfram', 'Byrja']) {
      fireEvent.click(level.view.getByRole('button', { name: label }));
    }
    return level;
  }

  it.each([
    ['a desktop', false],
    ['a phone', true],
  ])('opens every teaching page and the practice at the top on %s', (_, isPhone) => {
    phone = isPhone;
    const { container, view } = toLevel();
    // The level's first page is opened by the menu, which does the scrolling.
    expect(scrollTo).not.toHaveBeenCalled();

    const headings = ['Dæmi: annað hvolf, n = 2', 'Dæmi: þriðja hvolf, n = 3'];
    for (const [i, label] of ['Áfram', 'Áfram', 'Byrja'].entries()) {
      scrollTo.mockClear();
      fireEvent.click(view.getByRole('button', { name: label }));
      expect(scrollTo).toHaveBeenCalledWith(TOP);
      expect(focused()?.tagName).toBe('H1');
      expect(focused()?.textContent).toBe('1. Skammtatölur');
      if (i < 2) expect(view.getByRole('heading', { level: 2, name: headings[i] })).toBeTruthy();
    }
    expect(position(container)).toBe('1 af 8');
  });

  it('after Athuga focuses the verdict, and drops a Næsta press within 400 ms', () => {
    const { container, view } = toPractice();
    setTicks(container, 0, (valid) => !valid);
    const check = view.getByRole('button', { name: 'Athuga' });
    press(check);

    expectVerdictFocused('Rangt');
    // Athuga is gone, not relabelled: Næsta is a different element.
    expect(check.isConnected).toBe(false);

    clock += 150;
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(position(container)).toBe('1 af 8');
    // The second try is guarded the same way.
    fireEvent.click(view.getByRole('button', { name: 'Reyna aftur' }));
    expect(view.queryByRole('button', { name: 'Athuga' })).toBeNull();

    clock += 400;
    scrollBy.mockClear();
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(position(container)).toBe('2 af 8');
    // The card's top was above the screen: it comes back to the top of the screen.
    expect(scrollBy).toHaveBeenCalledWith({ top: -308, behavior: 'smooth' });
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
    expect(focused()?.textContent).toBe(`n = ${puzzles[1].n}`);
  });

  it('Athuga drops a press within 400 ms of "Reyna aftur", so a double press spends no try', () => {
    const { container, view } = toPractice();
    setTicks(container, 0, (valid) => !valid);
    press(view.getByRole('button', { name: 'Athuga' }));
    clock += 500;
    press(view.getByRole('button', { name: 'Reyna aftur' }));

    // The ticks are still the ones marked wrong, and Athuga is live again.
    clock += 150;
    press(view.getByRole('button', { name: 'Athuga' }));
    expect(view.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(view.getByRole('button', { name: 'Athuga' })).toBeTruthy();

    clock += 400;
    press(view.getByRole('button', { name: 'Athuga' }));
    expectVerdictFocused('Rangt');
    expect(view.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('"Reyna aftur" focuses the options again, with the ticks kept', () => {
    const { container, view } = toPractice();
    setTicks(container, 0, (valid) => !valid);
    const ticked = tickBoxes(container).map((box) => box.getAttribute('aria-checked'));
    press(view.getByRole('button', { name: 'Athuga' }));
    clock += 500;
    press(view.getByRole('button', { name: 'Reyna aftur' }));
    expect(focused()?.getAttribute('role')).toBe('group');
    expect(focused()?.getAttribute('aria-label')).toBe(puzzles[0].description_is);
    expect(tickBoxes(container).map((box) => box.getAttribute('aria-checked'))).toEqual(ticked);
  });

  it('on a desktop too, focus moves to the verdict and then to the next question', () => {
    phone = false;
    const { container, view } = toPractice();
    setTicks(container, 0, (valid) => valid);
    press(view.getByRole('button', { name: 'Athuga' }));
    expectVerdictFocused('Rétt!');
    clock += 500;
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(focused()?.textContent).toBe(`n = ${puzzles[1].n}`);
  });
});

describe('2. Rafeindaskipan', () => {
  function toPractice() {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const view = within(container);
    fireEvent.click(view.getByRole('button', { name: 'Byrja' }));
    return { container, view };
  }
  const field = (container: HTMLElement) =>
    container.querySelector<HTMLInputElement>('input.config-input')!;

  it('opens the practice at the top, with focus on the name of the section', () => {
    const { container } = toPractice();
    expect(scrollTo).toHaveBeenCalledWith(TOP);
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('2. Rafeindaskipan');
    expect(position(container)).toBe(`1 af ${configPuzzles.length}`);
  });

  it('after Athuga focuses the verdict, and Næsta focuses the next element', () => {
    const { container, view } = toPractice();
    fireEvent.change(field(container), { target: { value: '1s2' } });
    press(view.getByRole('button', { name: 'Athuga' }));
    expectVerdictFocused('Rangt');

    clock += 150;
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(position(container)).toBe(`1 af ${configPuzzles.length}`);

    clock += 400;
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(position(container)).toBe(`2 af ${configPuzzles.length}`);
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
    expect(focused()?.textContent).toContain(configPuzzles[1].elementName_is);
    expect(field(container).value).toBe('');
  });

  it('"Reyna aftur" focuses the field, which keeps what was typed', () => {
    const { container, view } = toPractice();
    fireEvent.change(field(container), { target: { value: '1s2' } });
    press(view.getByRole('button', { name: 'Athuga' }));
    clock += 500;
    press(view.getByRole('button', { name: 'Reyna aftur' }));
    expect(focused()).toBe(field(container));
    expect(field(container).value).toBe('1s2');
  });

  it('Enter in the field checks the answer, as Athuga does', () => {
    const { container } = toPractice();
    fireEvent.change(field(container), { target: { value: '1s2' } });
    fireEvent.keyDown(field(container), { key: 'Enter' });
    frame();
    expectVerdictFocused('Rangt');
  });

  it('Enter within 400 ms of "Reyna aftur" spends no try', () => {
    const { container, view } = toPractice();
    fireEvent.change(field(container), { target: { value: '1s2' } });
    press(view.getByRole('button', { name: 'Athuga' }));
    clock += 500;
    press(view.getByRole('button', { name: 'Reyna aftur' }));
    // The second Enter of a double press lands in the field, which has focus now.
    clock += 150;
    fireEvent.keyDown(field(container), { key: 'Enter' });
    frame();
    expect(view.queryByRole('button', { name: 'Næsta' })).toBeNull();
    expect(view.getByRole('button', { name: 'Athuga' })).toBeTruthy();

    clock += 400;
    fireEvent.keyDown(field(container), { key: 'Enter' });
    frame();
    expectVerdictFocused('Rangt');
    expect(view.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });

  it('keeps phone keyboards from capitalising or correcting the configuration', () => {
    const { container } = toPractice();
    const input = field(container);
    expect(input.getAttribute('autocapitalize')).toBe('none');
    expect(input.getAttribute('autocorrect')).toBe('off');
    expect(input.getAttribute('autocomplete')).toBe('off');
    expect(input.getAttribute('spellcheck')).toBe('false');
  });
});

describe('3. Lotukerfi og rafeindir', () => {
  function toPractice() {
    const { container } = render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
    const view = within(container);
    fireEvent.click(view.getByRole('button', { name: 'Byrja' }));
    return { container, view };
  }
  const wrong = (container: HTMLElement, index: number) =>
    radios(container).find((b) => b.textContent !== periodicPuzzles[index].fullShorthand)!;

  it('after Athuga focuses the verdict, and Næsta focuses the next element', () => {
    const { container, view } = toPractice();
    expect(focused()?.textContent).toBe('3. Lotukerfi og rafeindir');
    fireEvent.click(wrong(container, 0));
    press(view.getByRole('button', { name: 'Athuga' }));
    expectVerdictFocused('Rangt');

    clock += 150;
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(position(container)).toBe(`1 af ${periodicPuzzles.length}`);

    clock += 400;
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(position(container)).toBe(`2 af ${periodicPuzzles.length}`);
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
    expect(focused()?.textContent).toContain(periodicPuzzles[1].elementName_is);
  });

  it('"Reyna aftur" focuses the options again, with nothing chosen', () => {
    const { container, view } = toPractice();
    fireEvent.click(wrong(container, 0));
    press(view.getByRole('button', { name: 'Athuga' }));
    clock += 500;
    press(view.getByRole('button', { name: 'Reyna aftur' }));
    expect(focused()?.getAttribute('role')).toBe('radiogroup');
    expect(container.querySelector('[role="radio"][aria-checked="true"]')).toBeNull();
    expect((view.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('Gildisrafeindir og jónir', () => {
  it('opens the practice at the top, and after Athuga focuses the verdict', () => {
    const { container } = render(<GildiScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    const view = within(container);
    fireEvent.click(view.getByRole('button', { name: 'Byrja' }));
    expect(scrollTo).toHaveBeenCalledWith(TOP);
    expect(focused()?.textContent).toBe('Gildisrafeindir og jónir');
    expect(position(container)).toBe('1 af 10');

    fireEvent.click(radios(container)[0]);
    press(view.getByRole('button', { name: 'Athuga' }));
    expect(focused()?.getAttribute('role')).toBe('group');
    expect(focused()?.getAttribute('aria-label')).toBe('Niðurstaða');
  });
});

describe('the menu', () => {
  it('on return, focuses the first level not yet done', () => {
    localStorage.setItem(
      'rafeindabygging-progress',
      JSON.stringify({ level1Completed: true, level2Completed: false, level3Completed: false })
    );
    const { container } = render(<App />);
    const view = within(container);
    fireEvent.click(view.getByRole('button', { name: /3\. Lotukerfi og rafeindir/ }));
    expect(scrollTo).toHaveBeenCalledWith(TOP);
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('3. Lotukerfi og rafeindir');

    scrollTo.mockClear();
    fireEvent.click(view.getByRole('button', { name: '← Til baka' }));
    expect(scrollTo).toHaveBeenCalledWith(TOP);
    expect(view.getByRole('heading', { name: 'Af hverju rafeindabygging?' })).toBeTruthy();
    expect(focused()?.getAttribute('data-level-card')).toBe('2');
  });

  it('on return with every level done, focuses the page heading, never <body>', () => {
    localStorage.setItem(
      'rafeindabygging-progress',
      JSON.stringify({ level1Completed: true, level2Completed: true, level3Completed: true })
    );
    const { container } = render(<App />);
    const view = within(container);
    fireEvent.click(view.getByRole('button', { name: /Gildisrafeindir og jónir/ }));
    expect(focused()?.textContent).toBe('Gildisrafeindir og jónir');
    fireEvent.click(view.getByRole('button', { name: '← Til baka' }));
    // No card is waiting, so focus goes to the menu's first heading.
    expect(focused()).not.toBe(document.body);
    expect(focused()?.tagName).toMatch(/^H[12]$/);
  });
});
