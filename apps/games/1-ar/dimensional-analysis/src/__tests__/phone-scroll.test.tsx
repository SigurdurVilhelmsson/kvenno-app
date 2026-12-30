// @vitest-environment jsdom
/**
 * Where the screen lands, and where focus goes, after the student moves on.
 *
 * Every screen of this game is taller than a phone, and the button that moves
 * on sits at the foot of it. The browser keeps the scroll offset when React
 * swaps the content, so part 2's first problem opened about 800 px down, with
 * its context and starting value above the screen. The levels are on the
 * shared parts now (`SectionBar`, `PracticeFrame`, `PracticeActions`), and
 * these tests hold the game to what they give:
 *
 * - A screen swap (a teaching page → practice) starts the new screen at the
 *   top of the page, **at every width**, with focus on its heading.
 * - After `Athuga` focus moves to the verdict, never to `Næsta`, and `Næsta`
 *   ignores a press within 400 ms of appearing, so a double tap cannot skip
 *   the feedback. On a phone the verdict and the action row are brought into
 *   view.
 * - `Næsta` opens the next item with focus on its prompt; `Reyna aftur`
 *   returns focus to what is to be changed.
 * - On a phone, a wrong pair in part 1's fraction challenge brings its
 *   explanation into view: it opens after the block tray, below the fold.
 *
 * jsdom has no layout, so every box is stubbed at one place (`top`).
 */

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY } from '@shared/utils';

import App from '../App';
import { Level0SigFigs } from '../components/Level0SigFigs';
import { Level1Conceptual } from '../components/Level1Conceptual';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { level2Problems } from '../data/problems';
import { applyFactorPath } from '../utils/grading';

/** Where every element's top is, as far as the components can tell. */
let top = -300;
let phone = true;
let clock = 1000;
const scrollBy = vi.fn();
const scrollTo = vi.fn();

let frames = new Map<number, FrameRequestCallback>();
let lastFrame = 0;
/** Runs the animation frames asked for so far: where a screen reveals and focuses. */
function frame() {
  const due = [...frames.values()];
  frames = new Map();
  act(() => due.forEach((cb) => cb(0)));
}

function press(el: Element) {
  fireEvent.click(el);
  frame();
}

/** Lets the 400 ms guard on `Næsta` and `Athuga` pass. */
function later() {
  clock += 500;
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const focused = () => document.activeElement as HTMLElement | null;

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

/** The focused element is the verdict: a group, not a button. */
function expectVerdictFocused() {
  expect(focused()?.getAttribute('role')).toBe('group');
  expect(focused()?.getAttribute('aria-label')).toBe('Niðurstaða');
}

/** Part 2's first problem, built in click mode with its right chain, and `typed` as its value. */
function answerLevel2(typed: string) {
  press(button(/Skipta yfir í hnappalista/));
  for (const factor of level2Problems[0].correctPath) {
    const label = factor.split(' / ').join('');
    press(screen.getAllByRole('button').find((b) => b.textContent === label)!);
  }
  fireEvent.change(screen.getByPlaceholderText('Sláðu inn svar'), { target: { value: typed } });
  press(button('Athuga'));
}

describe('the menu', () => {
  it('shows the site header on the menu only, and opens a level at its heading', () => {
    phone = false;
    const { container } = render(<App />);
    expect(container.querySelector('header')).not.toBeNull();
    expect(scrollTo).not.toHaveBeenCalled();

    press(button(/2\. Stuðlar í keðju/));
    expect(container.querySelector('header')).toBeNull();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('2. Stuðlar í keðju');
  });

  it('focuses the first level not yet done when the student comes back', () => {
    // Markverðir stafir has a count, part 1 is done from an old save: part 2 is next.
    localStorage.setItem(
      'dimensional-analysis-progress',
      JSON.stringify({ completed: [1], level0Correct: 12, level0Total: 16 })
    );
    render(<App />);
    press(button(/3\. Lengri dæmi og villuleit/));
    press(button(/Til baka/));
    expect(focused()?.getAttribute('data-level-card')).toBe('2');
  });

  it('goes to Markverðir stafir after part 2, before part 3 marks figures', () => {
    localStorage.setItem(
      'dimensional-analysis-progress',
      JSON.stringify({ completed: [1], level2Correct: 12, level2Total: 17 })
    );
    render(<App />);
    press(button(/Tveir kvarðar/));
    press(button(/Til baka/));
    expect(focused()?.getAttribute('data-level-card')).toBe('0');
  });

  it('sends someone new to the opening, and past it once it is done', () => {
    const { unmount } = render(<App />);
    press(button(/3\. Lengri dæmi og villuleit/));
    press(button(/Til baka/));
    expect(focused()?.getAttribute('data-level-card')).toBe('kvardar');
    unmount();

    localStorage.setItem(
      'dimensional-analysis-progress',
      JSON.stringify({ completed: [], kvardarCompleted: true })
    );
    render(<App />);
    press(button(/3\. Lengri dæmi og villuleit/));
    press(button(/Til baka/));
    expect(focused()?.getAttribute('data-level-card')).toBe('1');
  });
});

describe('2. Stuðlar í keðju', () => {
  it('opens the first problem at the top of the page, with focus on the heading', () => {
    render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    frame();
    scrollTo.mockClear();

    press(button('Byrja'));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(screen.getByText(/Verkefni:/)).toBeTruthy();
  });

  it('does so at any width', () => {
    phone = false;
    render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    frame();
    scrollTo.mockClear();
    press(button('Byrja'));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
  });

  it('moves focus to the verdict after Athuga, not to Næsta, and shows both on a phone', () => {
    render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    press(button('Byrja'));
    scrollBy.mockClear();
    answerLevel2('999');
    expectVerdictFocused();
    expect(focused()?.textContent).toContain('Rangt');
    expect(focused()?.contains(button('Næsta'))).toBe(false);
    expect(scrollBy).toHaveBeenCalled();
  });

  it('ignores Næsta for 400 ms, then opens the next problem with focus on its prompt', () => {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    press(button('Byrja'));
    answerLevel2('999');

    clock += 150;
    press(button('Næsta'));
    expect(container.textContent).toContain(`1/${level2Problems.length}`);

    later();
    press(button('Næsta'));
    expect(container.textContent).toContain(`2/${level2Problems.length}`);
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
    expect(focused()?.textContent).toMatch(/Verkefni:/);
  });

  it('returns focus to the value after Reyna aftur when the chain was right, and Enter there waits 400 ms', () => {
    render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    press(button('Byrja'));
    answerLevel2('999');
    later();
    press(button('Reyna aftur'));
    expect(focused()).toBe(screen.getByPlaceholderText('Sláðu inn svar'));
    // The second Enter of a double press lands in the field, on the same wrong value.
    fireEvent.keyDown(screen.getByPlaceholderText('Sláðu inn svar'), { key: 'Enter' });
    expect(document.querySelector('.feedback-panel')).toBeNull();
    // And the second try is read: the right value now counts.
    const first = level2Problems[0];
    fireEvent.change(screen.getByPlaceholderText('Sláðu inn svar'), {
      target: { value: String(applyFactorPath(first.startValue, first.correctPath)) },
    });
    later();
    press(button('Athuga'));
    expectVerdictFocused();
    expect(focused()?.textContent).toContain('Rétt!');
  });
});

describe('the other levels', () => {
  it('part 1 opens the first challenge at the top, with focus on the heading', () => {
    render(<Level1Conceptual onComplete={vi.fn()} onBack={vi.fn()} />);
    frame();
    scrollTo.mockClear();
    press(button('Byrja'));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(screen.getByText('Jafngildi eininga')).toBeTruthy();
  });

  it('part 1 moves focus to the verdict when a challenge is solved', () => {
    render(<Level1Conceptual onComplete={vi.fn()} onBack={vi.fn()} />);
    press(button('Byrja'));
    press(button('Bæta við 1 lítra'));
    expectVerdictFocused();
    expect(focused()?.textContent).toContain('Rétt!');
  });

  it("part 1 C2 brings a wrong pair's explanation into view on a phone only", () => {
    const wrongPair = () => {
      render(<Level1Conceptual onComplete={vi.fn()} onBack={vi.fn()} />);
      press(button('Byrja'));
      press(button('Bæta við 1 lítra'));
      later();
      press(button('Næsta'));
      scrollBy.mockClear();
      // The panel comes after the block tray on a phone, below the fold.
      press(button('1000 mL'));
      const second = button('500 mL');
      second.focus();
      press(second);
      expect(screen.getByText('Sama einingin bæði uppi og niðri')).toBeTruthy();
    };

    wrongPair();
    expect(scrollBy).toHaveBeenCalledTimes(1);
    // Focus stays on the block just tapped, so the next tap is where it was.
    expect(focused()?.textContent).toBe('500 mL');

    cleanup();
    phone = false;
    wrongPair();
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('part 3 opens the first challenge at the top, with focus on the heading', () => {
    render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
    frame();
    scrollTo.mockClear();
    press(button('Byrja'));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('3. Lengri dæmi og villuleit');
  });

  it('Markverðir stafir moves focus to the verdict, and a quick second tap does not skip it', () => {
    const { container } = render(<Level0SigFigs onComplete={vi.fn()} onBack={vi.fn()} />);
    press(button('Byrja'));
    expect(focused()?.tagName).toBe('H1');
    const position = () => container.textContent?.match(/\d+\/\d+/)?.[0];
    expect(position()).toMatch(/^1\//);

    press(screen.getByRole('radio', { name: '1' }));
    // Choosing commits nothing: there is no verdict until Athuga.
    expect(container.querySelector('.feedback-panel')).toBeNull();
    press(button('Athuga'));
    expectVerdictFocused();

    clock += 100;
    press(button('Næsta'));
    expect(position()).toMatch(/^1\//);
    later();
    press(button('Næsta'));
    expect(position()).toMatch(/^2\//);
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  });
});
