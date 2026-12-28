// @vitest-environment jsdom
/**
 * Where focus goes and when the page moves, as a student plays.
 *
 * - The menu, a level, its questions and its result each open at the top of
 *   the page, at every width, as this game's screens always did. Focus goes to
 *   the new screen's heading; back on the menu, to the first level not yet done.
 * - A new question, and a new step of a part 3 problem, focuses its prompt. No
 *   answer field takes focus as it opens, so no keyboard comes up over the
 *   question before it is read.
 * - `Athuga` focuses the verdict, never `Næsta`, and `Næsta` ignores a press
 *   within 400 ms of appearing, so a double tap cannot skip the verdict.
 *   `Næsta` is its own element, not `Athuga` relabelled.
 * - `Reyna aftur` returns focus to the field, with the answer still in it.
 *
 * jsdom has no layout, so every box is stubbed at one place, below the fold.
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY } from '@shared/utils';

import App from '../App';
import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import {
  FAR_OFF,
  FAR_OFF_MASS,
  PROGRESS_KEY,
  TITLES,
  field,
  options,
  position,
  problem3,
  result,
  verdict,
  write,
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

/** Lets a guard's 400 ms pass. */
function later() {
  clock += 500;
}

const focused = () => document.activeElement as HTMLElement | null;
const named = (name: string | RegExp) => screen.getByRole('button', { name });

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

function startPart1() {
  render(<Level1 title={TITLES[1]} onBack={vi.fn()} onComplete={vi.fn()} />);
  press(named('Byrja'));
}

/** Picks the first reactant and checks. */
function answerPart1() {
  fireEvent.click(options()[0]);
  press(named('Athuga'));
}

describe('1. Hvort klárast fyrst?', () => {
  it('opens the questions at the top with the level’s heading focused', () => {
    startPart1();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe(TITLES[1]);
  });

  it('focuses the verdict after Athuga, and brings what follows it into view', () => {
    startPart1();
    scrollBy.mockClear();
    const athuga = named('Athuga');
    answerPart1();
    expectVerdictFocused();
    expect(scrollBy).toHaveBeenCalled();
    // Næsta is its own button: the one that checked has gone.
    expect(athuga.isConnected).toBe(false);
  });

  it('drops a press on Næsta within 400 ms, then opens the next question at its prompt', () => {
    startPart1();
    answerPart1();
    press(named('Næsta'));
    expect(position()).toBe('1/8');

    later();
    press(named('Næsta'));
    expect(position()).toBe('2/8');
    expectPromptFocused();
    expect(verdict()).toBeNull();
  });

  it('wider than a phone, focus moves the same way', () => {
    phone = false;
    startPart1();
    answerPart1();
    expectVerdictFocused();
    later();
    press(named('Næsta'));
    expectPromptFocused();
  });

  it('opens the result at the top with its heading focused', () => {
    startPart1();
    for (let q = 0; q < 8; q++) {
      later();
      answerPart1();
      later();
      scrollTo.mockClear();
      press(named(/^(Næsta|Sjá niðurstöður)$/));
    }
    expect(result()).not.toBeNull();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe(TITLES[1]);
  });
});

describe('2. Hve mikið myndast?', () => {
  function start() {
    render(<Level2 title={TITLES[2]} onBack={vi.fn()} onComplete={vi.fn()} />);
  }

  it('focuses the verdict after Athuga, and the next question’s prompt, not its field', () => {
    start();
    write(FAR_OFF);
    const athuga = named('Athuga');
    press(athuga);
    expectVerdictFocused();
    expect(athuga.isConnected).toBe(false);

    press(named('Næsta'));
    expect(position(), 'a double tap skipped the verdict').toBe('1/8');
    later();
    press(named('Næsta'));
    expect(position()).toBe('2/8');
    expectPromptFocused();
    // The field does not take focus: on a phone that opens the keyboard over the question.
    expect(focused()).not.toBe(field());
    expect(field().value).toBe('');
  });

  it('focuses the verdict when the answer is checked with Enter', () => {
    start();
    write(FAR_OFF);
    fireEvent.keyDown(field(), { key: 'Enter' });
    frame();
    expectVerdictFocused();
  });

  it('after Reyna aftur focus returns to the field, with the answer still in it', () => {
    start();
    write(FAR_OFF);
    press(named('Athuga'));
    later();
    press(named('Reyna aftur'));
    expect(focused()).toBe(field());
    expect(field().value).toBe(FAR_OFF);
    expect(verdict()).toBeNull();
  });
});

describe('3. Heimtur í grömmum', () => {
  function start() {
    render(<Level3 title={TITLES[3]} onBack={vi.fn()} onComplete={vi.fn()} />);
    press(named('Byrja'));
    later();
  }

  function checkLimiting() {
    const formula = problem3().result.limitingFormula;
    fireEvent.click(options().find((o) => o.textContent === formula)!);
    press(named('Athuga'));
  }

  it('moves from step to step at the prompt, without going back to the top of the page', () => {
    start();
    checkLimiting();
    expectVerdictFocused();

    later();
    scrollTo.mockClear();
    press(named('Næsta'));
    expect(position()).toBe('2/15');
    expectPromptFocused();
    expect(focused()?.textContent).toMatch(/fræðilegar heimtur/);
    expect(scrollTo).not.toHaveBeenCalled();
    // The field waits to be tapped.
    expect(focused()).not.toBe(field());

    // Athuga stands where Næsta was, and is guarded as Næsta is.
    write(FAR_OFF_MASS);
    press(named('Athuga'));
    expect(verdict(), 'a double tap on Næsta checked the next step').toBeNull();
    later();
    press(named('Athuga'));
    expectVerdictFocused();
    later();
    press(named('Næsta'));
    expect(position()).toBe('3/15');
    expectPromptFocused();
    expect(focused()?.textContent).toMatch(/prósentuheimtur/);
  });

  it('wider than a phone, focus moves the same way', () => {
    phone = false;
    start();
    checkLimiting();
    expectVerdictFocused();
    later();
    press(named('Næsta'));
    expectPromptFocused();
  });

  it('after Reyna aftur focus returns to the answer, not to <body>', () => {
    start();
    checkLimiting();
    later();
    press(named('Næsta'));
    write(FAR_OFF_MASS);
    later();
    press(named('Athuga'));
    later();
    press(named('Reyna aftur'));
    expect(focused()).toBe(field());
    expect(field().value).toBe(FAR_OFF_MASS);
  });

  it('drops a press on Næsta within 400 ms of the verdict', () => {
    start();
    checkLimiting();
    press(named('Næsta'));
    expect(position()).toBe('1/15');
    expect(verdict()).not.toBeNull();
  });
});

describe('the menu', () => {
  const card = (level: number | 'blodrur') =>
    document.querySelector(`[data-level-card="${level}"]`)!;

  it('opens a level at the top with its heading focused', () => {
    for (const level of [1, 2, 3] as const) {
      const { unmount } = render(<App />);
      scrollTo.mockClear();
      press(card(level));
      expect(scrollTo, TITLES[level]).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
      expect(focused()?.tagName).toBe('H1');
      expect(focused()?.textContent).toBe(TITLES[level]);
      unmount();
    }
  });

  it('back from a level, focuses the opening for a student who has done nothing', () => {
    render(<App />);
    press(card(3));
    scrollTo.mockClear();
    press(named(/Til baka/));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()).toBe(card('blodrur'));
  });

  it('once the opening is done, focuses part 1', () => {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ blodrurCompleted: true }));
    render(<App />);
    press(card(3));
    press(named(/Til baka/));
    expect(focused()).toBe(card(1));
  });

  it('once part 1 is done, focuses part 2', () => {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ level1Completed: true, level1Score: 50, totalGamesPlayed: 1 })
    );
    render(<App />);
    press(card(1));
    press(named(/Til baka/));
    expect(focused()).toBe(card(2));
  });

  it('once all three are done, focuses part 1', () => {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ level1Completed: true, level2Completed: true, level3Completed: true })
    );
    render(<App />);
    press(card(2));
    press(named(/Til baka/));
    expect(focused()).toBe(card(1));
  });

  it('wider than a phone still opens every screen at the top, as it always did', () => {
    phone = false;
    render(<App />);
    scrollTo.mockClear();
    press(card(2));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    scrollTo.mockClear();
    scrollBy.mockClear();
    press(named(/Til baka/));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    // Only a phone brings the level card into view.
    expect(scrollBy).not.toHaveBeenCalled();
    expect(focused()).toBe(card('blodrur'));
  });
});
