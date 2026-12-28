// @vitest-environment jsdom
/**
 * Where focus goes and when the page moves, as a student plays.
 *
 * - A screen swap focuses the new screen's heading: a teaching step its own
 *   heading, a practice the level's heading in its bar. No answer field takes
 *   focus as a screen or a question opens, so no keyboard comes up over the
 *   question before it is read. Back on the menu, the next level not yet done
 *   is focused, or Kanna while neither it nor part 1 is done.
 * - A new question focuses its start, the question itself, in all three levels.
 * - `Athuga` focuses the verdict, never `Næsta`, and `Næsta` ignores a press
 *   within 400 ms of appearing, so a double tap cannot skip the verdict.
 *   `Næsta` is its own element, not `Athuga` relabelled.
 * - `Reyna aftur` returns focus to the field, with the answer still in it, and
 *   Enter there waits 400 ms, so a double Enter cannot spend the second try.
 * - A section opens at the top of the page at every width, since the menu is
 *   taller than a laptop screen. The menu itself moves only on a phone.
 *
 * jsdom has no layout, so every box is stubbed at one place, below the fold.
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY } from '@shared/utils';

import App from '../App';
import { HINT, Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import {
  TITLES,
  button,
  compound1,
  field,
  question2,
  question3,
  verdict,
  write,
  writeBoth,
} from './play';

let phone = true;
let clock = 1000;
const scrollBy = vi.fn();
const scrollTo = vi.fn();

let frames = new Map<number, FrameRequestCallback>();
let lastFrame = 0;
/** Runs the animation frames asked for so far: where the game reveals and focuses after a commit. */
function frame() {
  const due = [...frames.values()];
  frames = new Map();
  act(() => due.forEach((cb) => cb(0)));
}

function press(el: Element) {
  fireEvent.click(el);
  frame();
}

const focused = () => document.activeElement as HTMLElement | null;

const NOTHING_DONE = { level1Completed: false, level2Completed: false, level3Completed: false };

beforeEach(() => {
  localStorage.clear();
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
  // Everything sits below the fold, so every reveal has somewhere to go.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    () =>
      ({
        top: 900,
        bottom: 1000,
        height: 100,
        left: 0,
        right: 100,
        width: 100,
        x: 0,
        y: 900,
        toJSON: () => ({}),
      }) as DOMRect
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** The focused element is the verdict group, holding the verdict panel. */
function expectVerdictFocused() {
  expect(focused()).toBe(verdict());
  expect(focused()?.querySelector('.feedback-panel')).toBeTruthy();
}

/** The focused element is the start of the item: its prompt. */
function expectPromptFocused() {
  expect(focused()?.hasAttribute('data-item-start')).toBe(true);
}

const named = (name: string | RegExp) => screen.getByRole('button', { name });

function startPart1() {
  render(<Level1 title={TITLES[1]} onBack={vi.fn()} onComplete={vi.fn()} />);
  press(named('Áfram'));
  press(named('Áfram'));
  press(named('Byrja'));
}

/** A number no problem in this game comes to. */
const WRONG = '0,000001';

describe('screen swaps', () => {
  it('focuses each teaching step’s own heading, then the level’s as the ten open', () => {
    render(<Level1 title={TITLES[1]} onBack={vi.fn()} onComplete={vi.fn()} />);
    press(named('Áfram'));
    expect(focused()?.textContent).toBe('Dæmi: vatn, H₂O');
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    press(named('Áfram'));
    expect(focused()?.textContent).toBe('Dæmi: koldíoxíð, CO₂');
    scrollTo.mockClear();
    press(named('Byrja'));
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe(TITLES[1]);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    // The field does not take focus: on a phone that opens the keyboard over the formula.
    expect(focused()).not.toBe(field());
  });

  it('opens a level at its heading, and returns to Kanna while nothing is done', () => {
    const { container } = render(<App />);
    press(named(/3\. Dæmi í þremur skrefum/));
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe(TITLES[3]);
    press(named(/Til baka$/));
    expect(focused()).toBe(container.querySelector('[data-level-card="kanna"]'));
  });

  it('returns to the next level not yet done once Kanna is', () => {
    localStorage.setItem(
      'molhugtakidProgress',
      JSON.stringify({ ...NOTHING_DONE, kannaCompleted: true })
    );
    render(<App />);
    press(named(/3\. Dæmi í þremur skrefum/));
    press(named(/Til baka$/));
    expect(focused()).toBe(named(/1\. Mólmassi/));
  });

  it('does not send a student who finished part 1 before Kanna existed back to it', () => {
    localStorage.setItem(
      'molhugtakidProgress',
      JSON.stringify({ ...NOTHING_DONE, level1Completed: true })
    );
    render(<App />);
    press(named(/3\. Dæmi í þremur skrefum/));
    press(named(/Til baka$/));
    expect(focused()).toBe(named(/2\. Í mól og til baka/));
  });

  it('starts every section at the top of the page on a laptop too, and leaves the menu where it is', () => {
    phone = false;
    for (const card of [
      /Kanna/,
      /1\. Mólmassi/,
      /2\. Í mól og til baka/,
      /3\. Dæmi í þremur skrefum/,
    ]) {
      const { unmount } = render(<App />);
      scrollTo.mockClear();
      press(screen.getAllByRole('button', { name: card })[0]);
      expect(scrollTo, String(card)).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
      scrollTo.mockClear();
      scrollBy.mockClear();
      press(screen.getAllByRole('button', { name: /Til baka/ })[0]);
      expect(scrollTo, `${card}, back`).not.toHaveBeenCalled();
      expect(scrollBy, `${card}, back`).not.toHaveBeenCalled();
      unmount();
    }
  });

  it('opens a replay of part 2 straight on a question, with the heading focused and not the field', () => {
    localStorage.setItem(
      'molhugtakidProgress',
      JSON.stringify({ level1Completed: true, level2Completed: true, level3Completed: false })
    );
    render(<App />);
    press(named(/2\. Í mól og til baka/));
    expect(question2()).not.toBe('');
    expect(focused()?.textContent).toBe(TITLES[2]);
    expect(focused()).not.toBe(field());
    press(named(/Til baka$/));
    expect(focused()).toBe(named(/3\. Dæmi í þremur skrefum/));
  });
});

describe('1. Mólmassi', () => {
  it('focuses the verdict after Athuga, drops an early Næsta, and focuses the next compound', () => {
    startPart1();
    const first = compound1().formula;
    write('5000');
    scrollBy.mockClear();
    press(named('Athuga'));
    expectVerdictFocused();
    expect(scrollBy).toHaveBeenCalled();

    clock += 150;
    fireEvent.click(named('Næsta'));
    expect(compound1().formula).toBe(first);

    clock += 400;
    press(named('Næsta'));
    expect(compound1().formula).not.toBe(first);
    expectPromptFocused();
    expect(focused()?.textContent).toContain(compound1().formula);
    expect(field().value).toBe('');
  });

  it('ignores Athuga within 400 ms of Næsta', () => {
    startPart1();
    write('5000');
    press(named('Athuga'));
    clock += 500;
    press(named('Næsta'));
    write('5000');
    clock += 150;
    press(named('Athuga'));
    expect(verdict()).toBeNull();
    clock += 400;
    press(named('Athuga'));
    expect(verdict()).not.toBeNull();
  });

  it('Reyna aftur returns focus to the field with the answer in it, and Enter waits 400 ms', () => {
    startPart1();
    write('5000');
    press(named('Athuga'));
    clock += 500;
    press(named('Reyna aftur'));
    expect(verdict()).toBeNull();
    expect(focused()).toBe(field());
    expect(field().value).toBe('5000');

    // The second Enter of a double Enter on `Reyna aftur` lands in the field.
    clock += 150;
    fireEvent.keyDown(field(), { key: 'Enter' });
    frame();
    expect(verdict()).toBeNull();

    clock += 400;
    fireEvent.keyDown(field(), { key: 'Enter' });
    frame();
    expectVerdictFocused();
    // That was the second try: the answer is out and there is no third.
    expect(button('Reyna aftur')).toBeNull();
  });

  it('focuses the hint it opens, since the button that opened it is gone', () => {
    startPart1();
    press(named('Vísbending'));
    expect(focused()?.textContent).toBe(HINT);
    expect(button('Vísbending')).toBeNull();
  });

  it('returns focus to the Lotukerfið button when the table closes', () => {
    startPart1();
    press(named('Lotukerfið'));
    expect(screen.getByRole('dialog')).toBeTruthy();
    press(named('Loka lotukerfinu'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(focused()).toBe(named('Lotukerfið'));
  });

  it('moves focus the same way on a laptop', () => {
    phone = false;
    startPart1();
    write('5000');
    press(named('Athuga'));
    expectVerdictFocused();
    clock += 500;
    press(named('Næsta'));
    expectPromptFocused();
  });

  it('opens the result at the top with its heading focused', () => {
    startPart1();
    for (let i = 0; i < 10; i++) {
      write('5000');
      clock += 500;
      press(named('Athuga'));
      clock += 500;
      scrollTo.mockClear();
      press(named(i < 9 ? 'Næsta' : 'Sjá niðurstöður'));
    }
    expect(document.querySelector('[data-result]')?.textContent).toBe('0 af 10 rétt');
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe(TITLES[1]);
  });
});

describe('2. Í mól og til baka', () => {
  it('focuses the verdict after Athuga, drops an early Næsta, and focuses the next question', () => {
    render(<Level2 title={TITLES[2]} onBack={vi.fn()} onComplete={vi.fn()} initialProgress />);
    const first = question2();
    write(WRONG);
    press(named('Athuga'));
    expectVerdictFocused();

    clock += 150;
    fireEvent.click(named('Næsta'));
    expect(question2()).toBe(first);

    clock += 400;
    press(named('Næsta'));
    expect(question2()).not.toBe(first);
    expectPromptFocused();
    expect(focused()?.textContent).toContain(question2());
    expect(focused()).not.toBe(field());
  });

  it('Reyna aftur returns focus to the field, and Enter there waits 400 ms', () => {
    render(<Level2 title={TITLES[2]} onBack={vi.fn()} onComplete={vi.fn()} initialProgress />);
    write(WRONG);
    press(named('Athuga'));
    clock += 500;
    press(named('Reyna aftur'));
    expect(focused()).toBe(field());
    expect(field().value).toBe(WRONG);
    clock += 150;
    fireEvent.keyDown(field(), { key: 'Enter' });
    frame();
    expect(verdict()).toBeNull();
    clock += 400;
    fireEvent.keyDown(field(), { key: 'Enter' });
    frame();
    expectVerdictFocused();
  });
});

describe('3. Dæmi í þremur skrefum', () => {
  it('shows Næsta as its own element in Athuga’s place, and drops a press on it within 400 ms', () => {
    render(<Level3 title={TITLES[3]} onBack={vi.fn()} onComplete={vi.fn()} />);
    const first = question3();
    write(WRONG);
    const athuga = named('Athuga');
    press(athuga);
    const naesta = named('Næsta');
    expect(naesta).not.toBe(athuga);
    expect(athuga.isConnected).toBe(false);
    expectVerdictFocused();

    // The second tap of a double tap on Athuga lands on Næsta.
    clock += 150;
    fireEvent.click(naesta);
    expect(screen.getByLabelText('1 af 8')).toBeTruthy();
    expect(question3()).toBe(first);

    clock += 400;
    press(named('Næsta'));
    expect(screen.getByLabelText('2 af 8')).toBeTruthy();
    expectPromptFocused();
    expect(focused()?.textContent).toContain(question3());
  });

  it('Reyna aftur returns focus to the field, and Enter there waits 400 ms', () => {
    render(<Level3 title={TITLES[3]} onBack={vi.fn()} onComplete={vi.fn()} />);
    writeBoth(WRONG);
    press(named('Athuga'));
    clock += 500;
    press(named('Reyna aftur'));
    expect(focused()).toBe(field());
    clock += 150;
    fireEvent.keyDown(field(), { key: 'Enter' });
    frame();
    expect(verdict()).toBeNull();
    clock += 400;
    fireEvent.keyDown(field(), { key: 'Enter' });
    frame();
    expectVerdictFocused();
  });

  it('returns focus to the Lotukerfið button when the table closes', () => {
    render(<Level3 title={TITLES[3]} onBack={vi.fn()} onComplete={vi.fn()} />);
    press(named('Lotukerfið'));
    press(named('Loka lotukerfinu'));
    expect(focused()).toBe(named('Lotukerfið'));
  });
});
