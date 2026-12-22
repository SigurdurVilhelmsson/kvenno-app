import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import { PHONE_QUERY } from '@shared/utils';

import App from '../App';

/**
 * On a small phone a question opens with Athuga on screen.
 *
 * Stig 1 opens straight on the answer: the bar, the question, its data, the field and
 * Athuga. On a 375 by 548 phone that is a few pixels more than the screen, so Athuga
 * opened cut off at the bottom edge. The screen now brings Athuga up with as much above
 * it as fits: the whole screen where that fits (nothing moves), else from the question's
 * card. A question too long even for that stays as it opened, from its first line.
 *
 * jsdom lays nothing out, so the boxes are given here: the bar at the top of the page,
 * the question's card under it, and Athuga wherever a test puts it. The Playwright loops
 * hold the same on a real layout, at the size and in the font of the machine they run on.
 */
describe('a question opens with Athuga on screen on a small phone', () => {
  const SCREEN = 548;
  const CARD_TOP = 99;
  const QUESTION_TOP = 111;
  const down = (top: number | undefined) => top !== undefined && top > 0;
  let athugaBottom = 0;
  let scrollBy: MockInstance;

  const box = (top: number, bottom: number) =>
    ({ top, bottom, left: 0, right: 0, width: 0, height: bottom - top }) as DOMRect;

  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === PHONE_QUERY,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    vi.stubGlobal('innerHeight', SCREEN);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element
    ) {
      if (this.tagName === 'BUTTON' && this.textContent?.trim() === 'Athuga') {
        return box(athugaBottom - 48, athugaBottom);
      }
      if (this.matches('[data-item-start]')) return box(QUESTION_TOP, QUESTION_TOP + 72);
      if (this.querySelector(':scope > [data-item-start]')) return box(CARD_TOP, CARD_TOP + 96);
      // Everything else, the screen's frame among them, starts at the top of the page.
      return box(0, 0);
    });
    scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    // Næsta drops a press within 400 ms of appearing: every read of the clock here is half
    // a second after the last.
    let t = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (t += 500));
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const openStig1 = () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Stig 1: Kjörgaslögmálið/ }));
  };
  /** The menu fades out for 200 ms and is in the page above the question until then. */
  const menuGone = () =>
    act(() => {
      vi.advanceTimersByTime(300);
    });
  const moves = () => scrollBy.mock.calls.map(([to]) => (to as ScrollToOptions).top);

  it('leaves a screen that shows everything where it is', () => {
    athugaBottom = 500;
    openStig1();
    menuGone();
    expect(moves().filter(down)).toEqual([]);
  });

  it('brings Athuga up to the bottom edge when the question still fits above it', () => {
    athugaBottom = 580;
    openStig1();
    // Not while the menu is still in the page: every box is off by its height until then.
    expect(moves().filter(down)).toEqual([]);
    menuGone();
    // 8 px clear of the bottom edge, which leaves the question's card on screen.
    expect(moves().at(-1)).toBe(athugaBottom - (SCREEN - 8));
    expect(CARD_TOP - (moves().at(-1) ?? 0)).toBeGreaterThanOrEqual(8);
  });

  it('leaves a question too long for the screen where it opened, at its first line', () => {
    athugaBottom = 760;
    openStig1();
    menuGone();
    expect(moves().filter(down)).toEqual([]);
  });

  it('does the same for the next question, with no wait', () => {
    athugaBottom = 500;
    openStig1();
    menuGone();
    fireEvent.change(screen.getByLabelText(/Svar fyrir/), { target: { value: '999999' } });
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    athugaBottom = 580;
    scrollBy.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Næsta' }));
    expect(screen.getByLabelText(/^2 af /)).toBeTruthy();
    expect(moves().at(-1)).toBe(athugaBottom - (SCREEN - 8));
  });
});
