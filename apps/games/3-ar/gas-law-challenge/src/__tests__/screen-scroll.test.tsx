import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import App from '../App';
import { getQuestionsForLevel } from '../data';
import { GAS_LAW_INFO } from '../types';

/**
 * Where the page and the focus are after each step of a level.
 *
 * On a phone "Athuga" and "Næsta" sit far down a long page. A level, and each new
 * question, opens at its top, at every width as before, and a page that was never
 * scrolled is left alone. The verdict opens in place, under the answer
 * (docs/game-ux-standard.md); what it brings on screen is held by the Playwright loops,
 * which have a real layout. Focus follows every swap (design P3): the button that caused
 * it has gone, and focus would otherwise fall to <body>.
 *
 * Math.random is pinned to 0, so a round plays its level in the level's own order.
 */
describe('each screen opens at its top', () => {
  let scrollY = 0;
  let scrollBy: MockInstance;
  let now: MockInstance<() => number>;

  const position = (n: number) =>
    screen.getByLabelText(`${n} af ${getQuestionsForLevel(1).length}`);
  const checkWrong = () => {
    fireEvent.change(screen.getByLabelText(/Svar fyrir/), { target: { value: '999999' } });
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
  };

  beforeEach(() => {
    localStorage.clear();
    scrollY = 0;
    vi.spyOn(Math, 'random').mockReturnValue(0);
    // Every top edge sits scrollY above the viewport: jsdom lays nothing out.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      () => ({ top: -scrollY, bottom: -scrollY, left: 0, right: 0, width: 0, height: 0 }) as DOMRect
    );
    scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    // jsdom has no canvas; the particle simulation copes with a missing context.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    // Næsta drops a press within 400 ms of appearing (the double-tap guard); every
    // read of the clock here is half a second after the last.
    let t = 0;
    now = vi.spyOn(performance, 'now').mockImplementation(() => (t += 500));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** Lets a fading screen leave the page, as it has long before a student's next press. */
  const fakeFade = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const settle = () =>
    act(() => {
      vi.advanceTimersByTime(300);
    });

  it('scrolls to the top when a level opens and on the next question', () => {
    render(<App />);

    scrollY = 900;
    fireEvent.click(screen.getByRole('button', { name: /Stig 1: Kjörgaslögmálið/ }));
    expect(scrollBy).toHaveBeenLastCalledWith({ top: -900, behavior: 'auto' });

    scrollY = 0;
    checkWrong();
    scrollBy.mockClear();
    scrollY = 1300;
    fireEvent.click(screen.getByRole('button', { name: 'Næsta' }));
    expect(position(2)).toBeTruthy();
    expect(scrollBy).toHaveBeenLastCalledWith({ top: -1300, behavior: 'auto' });
  });

  it('does not scroll a page that is already at the top', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Stig 1: Kjörgaslögmálið/ }));
    act(() => {});
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('moves focus to the question, the verdict, the answer card, the next question and back to the level', () => {
    render(<App />);
    expect(document.activeElement).toBe(document.body);

    fireEvent.click(screen.getByRole('button', { name: /Stig 1: Kjörgaslögmálið/ }));
    const question = document.querySelector('[data-item-start]');
    expect(question).not.toBeNull();
    expect(document.activeElement).toBe(question);

    // Athuga: to the verdict, never to Næsta.
    checkWrong();
    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Niðurstaða' }));

    // Reyna aftur takes the verdict away: to the answer card's heading, not the field.
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: /^Finndu/ }));

    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Niðurstaða' }));

    fireEvent.click(screen.getByRole('button', { name: 'Næsta' }));
    expect(position(2)).toBeTruthy();
    expect(document.activeElement).toBe(document.querySelector('[data-item-start]'));

    fireEvent.click(screen.getByRole('button', { name: '← Til baka' }));
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: /Stig 1: Kjörgaslögmálið/ })
    );
  });

  it('returns focus to the card that opened Nærmynd and Gasblöndur', () => {
    fakeFade();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Nærmynd/ }));
    settle();
    fireEvent.click(screen.getByRole('button', { name: '← Til baka' }));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /^Nærmynd/ }));
    settle();

    fireEvent.click(screen.getByRole('button', { name: /Gasblöndur og efnahvörf/ }));
    settle();
    fireEvent.click(screen.getByRole('button', { name: '← Til baka' }));
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: /Gasblöndur og efnahvörf/ })
    );
  });

  it('opens the result at its heading, and a new round at the section bar', () => {
    fakeFade();
    render(<App />);
    const total = getQuestionsForLevel(3).length;
    fireEvent.click(screen.getByRole('button', { name: /Stig 3: Samanburður/ }));
    settle();
    for (let i = 0; i < total; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Sleppa' }));
      checkWrong();
      fireEvent.click(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
    }
    expect(screen.getByText(`0 af ${total} rétt`)).toBeTruthy();
    // The result's own heading: the level's name above `N af M rétt`.
    expect(document.activeElement?.tagName).toBe('H1');
    expect(document.activeElement?.nextElementSibling?.textContent).toBe(`0 af ${total} rétt`);

    fireEvent.click(screen.getByRole('button', { name: 'Æfa aftur' }));
    expect(screen.getByLabelText(`1 af ${total}`)).toBeTruthy();
    expect(document.activeElement?.tagName).toBe('H1');
    expect(document.activeElement?.textContent).toBe('Stig 3: Samanburður');
  });

  it('in the law step, moves focus to the law verdict, back to the laws, then to the answer card', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Stig 2: Sérstök tilvik/ }));
    const question = document.querySelector('[data-item-start]');
    expect(question?.tagName).toBe('H3');
    expect(document.activeElement).toBe(question);
    const right = GAS_LAW_INFO[getQuestionsForLevel(2)[0].gasLaw];

    // Nothing to check until a law is picked.
    expect((screen.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement).disabled).toBe(
      true
    );

    // Stig 2 has no ideal-gas question, so this choice is always wrong.
    fireEvent.click(screen.getByRole('button', { name: /^Kjörgaslögmálið/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    const verdict = screen.getByRole('group', { name: 'Niðurstaða' });
    expect(document.activeElement).toBe(verdict);
    // The first wrong pick is not told the law.
    expect(verdict.textContent).toContain('Rangt');
    expect(verdict.textContent).not.toContain(right.nameIs);
    expect(screen.queryByRole('button', { name: 'Sleppa' })).toBeNull();

    // Reyna aftur clears the pick and returns to the laws.
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Lögmálin' }));
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();

    // A second wrong pick is told the law, and goes on.
    fireEvent.click(screen.getByRole('button', { name: /^Kjörgaslögmálið/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
    expect(screen.getByRole('group', { name: 'Niðurstaða' }).textContent).toContain(
      `Þetta verkefni notar ${right.nameIs}: ${right.formula}.`
    );
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();

    // Leaving the law step: focus goes to the answer card's heading, not the field.
    fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('heading', { name: /^Finndu/ }))
    );
    expect((screen.getByLabelText(/Svar fyrir/) as HTMLInputElement).disabled).toBe(false);
  });

  it('in the law step, a right pick opens the answer card at once', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Stig 2: Sérstök tilvik/ }));
    const right = GAS_LAW_INFO[getQuestionsForLevel(2)[0].gasLaw];

    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${right.nameIs}`) }));
    fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));

    expect(screen.getByText('Rétt lögmál. Reiknaðu nú svarið.')).toBeTruthy();
    expect((screen.getByLabelText(/Svar fyrir/) as HTMLInputElement).disabled).toBe(false);
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('heading', { name: /^Finndu/ }))
    );
  });

  it('drops a press on Næsta or Reyna aftur within 400 ms of the verdict appearing', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Stig 1: Kjörgaslögmálið/ }));
    checkWrong();

    // The clock stands still: the press arrives at the instant the row appeared.
    now.mockImplementation(() => 0);
    fireEvent.click(screen.getByRole('button', { name: 'Næsta' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
    expect(position(1)).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Niðurstaða' })).toBeTruthy();
  });
});
