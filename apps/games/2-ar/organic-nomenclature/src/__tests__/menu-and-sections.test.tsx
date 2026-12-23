// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY } from '@shared/utils';

import App from '../App';

/**
 * Where the screen lands, and where focus goes, between the menu and a section.
 *
 * - A section opens at its top with its name focused, on a phone and on a laptop: the menu
 *   is taller than a laptop screen, and Stig 3 opened from the bottom of it used to keep the
 *   menu's scroll and begin with its heading above the screen.
 * - Back on the menu, a level leads to the next level not yet done, and a practice comes
 *   back to its own card, where its result stands. The menu itself is never scrolled on a
 *   laptop.
 *
 * jsdom has no layout: every element's box is faked 100 px tall, above the screen.
 */

let phone = true;
const scrollBy = vi.fn();
const scrollTo = vi.fn();

beforeEach(() => {
  phone = true;
  scrollBy.mockClear();
  scrollTo.mockClear();
  localStorage.clear();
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
  // Frames run at once, so a reveal can be read synchronously.
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    cb(0);
    return 0;
  });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    () =>
      ({
        top: -300,
        bottom: -200,
        left: 0,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: -300,
        toJSON: () => ({}),
      }) as DOMRect
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

const focused = () => document.activeElement as HTMLElement | null;
const SECTIONS = ['level1', 'level2', 'level3', 'build', 'chain'];
const open = (container: HTMLElement, card: string) =>
  fireEvent.click(container.querySelector(`[data-level-card="${card}"]`) as Element);
const back = (container: HTMLElement) =>
  fireEvent.click(within(container).getAllByRole('button', { name: /Til baka/ })[0]);

describe('the menu and its sections', () => {
  it('opens every section at its top with its name focused, and carries no game header there', () => {
    for (const card of SECTIONS) {
      const { container, unmount } = render(<App />);
      expect(container.querySelector('header')).not.toBeNull();
      scrollTo.mockClear();
      open(container, card);
      expect(scrollTo, card).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
      expect(focused()?.tagName, card).toBe('H1');
      expect(container.querySelector('header'), card).toBeNull();
      expect(within(container).getAllByRole('button', { name: '← Til baka' })).toHaveLength(1);
      unmount();
    }
  });

  it('opens every section at its top on a laptop too, and leaves the menu where it is', () => {
    phone = false;
    for (const card of SECTIONS) {
      const { container, unmount } = render(<App />);
      scrollTo.mockClear();
      open(container, card);
      expect(scrollTo, card).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
      scrollTo.mockClear();
      back(container);
      expect(scrollTo, `${card}, back`).not.toHaveBeenCalled();
      unmount();
    }
  });

  it('on the way back focuses the next level to play, or the practice just left', () => {
    const { container } = render(<App />);
    open(container, 'level1');
    back(container);
    expect(focused()?.getAttribute('data-level-card')).toBe('level1');
    open(container, 'level3');
    back(container);
    expect(focused()?.getAttribute('data-level-card')).toBe('level1');
    for (const practice of ['build', 'chain']) {
      open(container, practice);
      back(container);
      expect(focused()?.getAttribute('data-level-card')).toBe(practice);
    }
  });
});
