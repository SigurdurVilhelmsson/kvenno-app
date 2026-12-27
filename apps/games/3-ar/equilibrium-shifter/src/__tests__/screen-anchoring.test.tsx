import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { calculateShift, getStressDescriptionIs } from '../utils/le-chatelier';
import { LABEL, LAST_HINT, onScreen, seedProblems } from './play';

/**
 * Where the page and focus go when the game moves on.
 *
 * On a phone every screen of this game is taller than the screen, and the
 * buttons that move on sit at the bottom of what they replace. The browser
 * kept the scroll position, so the next equilibrium opened with its equation,
 * its ΔH and, in Keppnishamur, the running clock already scrolled past. The
 * game has always brought the top of a new screen or a new equilibrium back
 * when it had gone above the viewport, at every width; that is kept, through
 * the shared `@shared/utils` helpers. jsdom has no `matchMedia`, so these
 * tests see the desktop layout: the phone-only reveals (the card after a
 * stress, Athuga after a hint) do not scroll here, while focus moves at every
 * width.
 *
 * Focus after a commit goes to the verdict group, never to `Næsta`, so a
 * second Enter does nothing. Where the control pressed goes away (a stress
 * chosen, `Reyna aftur`, `Prófa annað álag`, the last hint), focus moves to
 * what replaced it and never falls to `<body>`.
 */

function rectWithTop(top: number): DOMRect {
  return {
    top,
    bottom: top + 100,
    left: 0,
    right: 100,
    width: 100,
    height: 100,
    x: 0,
    y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

let now = 0;

describe('the game keeps its place and its focus', () => {
  // Where everything measures as standing: on screen, clear of the top edge.
  const ON_SCREEN = 50;
  let top = ON_SCREEN;
  let scrollBy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    top = ON_SCREEN;
    now = 0;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => rectWithTop(top));
    // jsdom implements neither scrollBy nor scrollTo, nor a canvas.
    scrollBy = vi.fn();
    window.scrollBy = scrollBy as unknown as typeof window.scrollBy;
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.spyOn(Math, 'random').mockReturnValue(0);
    // The double-tap guards read this clock; each read is half a second later.
    vi.spyOn(performance, 'now').mockImplementation(() => (now += 500));
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  const equation = () => document.querySelector<HTMLElement>('[data-item-start]');
  const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
  const settle = () => new Promise((r) => setTimeout(r, 300));

  async function openLearning() {
    render(<App />);
    press(/Æfingahamur/);
    await screen.findByText('Hvaða álag viltu setja á kerfið?');
    // Let the menu finish fading, so the screen swap has run.
    await settle();
  }

  /** Put the first stress on and pick an answer, right or the first wrong one. */
  function pickFirstStress(right: boolean) {
    const eq = onScreen();
    const stress = eq.possibleStresses[0];
    if (screen.queryByText('Hvaða álag viltu setja á kerfið?'))
      press(getStressDescriptionIs(stress));
    const answer = calculateShift(eq, stress).direction;
    const choice = right
      ? answer
      : (['left', 'none', 'right'] as const).filter((d) => d !== answer)[0];
    fireEvent.click(screen.getByRole('radio', { name: LABEL[choice] }));
  }

  it('opening Æfingahamur focuses the equation and leaves a page that fits alone', async () => {
    await openLearning();
    expect(scrollBy).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(equation());
  });

  it('choosing a stress focuses the question, and Athuga focuses the verdict', async () => {
    await openLearning();
    press(getStressDescriptionIs(onScreen().possibleStresses[0]));
    await waitFor(() =>
      expect(document.activeElement?.textContent).toBe('Hvert mun jafnvægið hliðrast?')
    );

    pickFirstStress(true);
    press('Athuga');
    const feedback = screen.getByRole('group', { name: 'Niðurstaða' });
    await waitFor(() => expect(document.activeElement).toBe(feedback));
    // Not on Næsta: a second Enter lands on nothing.
    expect(document.activeElement?.tagName).not.toBe('BUTTON');
    // A page that fits is left alone.
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('Reyna aftur takes the verdict away and focuses the answers', async () => {
    await openLearning();
    pickFirstStress(false);
    press('Athuga');
    press('Reyna aftur');
    const answers = screen.getByRole('radiogroup', { name: 'Hvert mun jafnvægið hliðrast?' });
    await waitFor(() => expect(document.activeElement).toBe(answers));
  });

  it('the last hint takes its button away and focuses the hints', async () => {
    await openLearning();
    press(getStressDescriptionIs(onScreen().possibleStresses[0]));
    for (let n = 0; n < 3; n++) {
      press('Vísbending');
      // The button is still there and keeps focus where the student put it.
      expect(document.activeElement?.textContent).not.toMatch(/^Vísbendingar:/);
    }
    press(LAST_HINT);
    await waitFor(() => expect(document.activeElement?.textContent).toMatch(/^Vísbendingar:/));
  });

  it('Næsta brings the new equation back into view and focuses it', async () => {
    await openLearning();
    pickFirstStress(true);
    press('Athuga');
    const first = equation()?.textContent;
    expect(scrollBy).not.toHaveBeenCalled();

    // The student has read down to the button; the top of the game is gone.
    top = -900;
    press('Næsta');

    await waitFor(() => expect(scrollBy).toHaveBeenCalledTimes(1));
    expect(scrollBy.mock.calls[0][0].top).toBeLessThan(0);
    expect(equation()?.textContent).not.toBe(first);
    expect(document.activeElement).toBe(equation());
  });

  it('Prófa annað álag keeps the same equilibrium where it is, and focuses the stress list', async () => {
    await openLearning();
    pickFirstStress(true);
    press('Athuga');
    const first = equation()?.textContent;

    top = -900;
    press('Prófa annað álag');
    await screen.findByText('Hvaða álag viltu setja á kerfið?');
    await settle();
    expect(scrollBy).not.toHaveBeenCalled();
    expect(equation()?.textContent).toBe(first);
    expect(document.activeElement?.textContent).toBe('Hvaða álag viltu setja á kerfið?');
  });

  it('a press on Næsta or Prófa annað álag within 400 ms of the verdict is dropped', async () => {
    await openLearning();
    pickFirstStress(true);
    // A frozen clock: the second tap of a double tap arrives at once.
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    press('Athuga');
    const eq = equation()?.textContent;
    press('Næsta');
    press('Prófa annað álag');
    expect(screen.getByRole('group', { name: 'Niðurstaða' })).toBeTruthy();
    expect(equation()?.textContent).toBe(eq);

    now += 450;
    press('Prófa annað álag');
    await screen.findByText('Hvaða álag viltu setja á kerfið?');
  });

  it('a stress cannot be chosen by the second tap of the press that brought the list', async () => {
    await openLearning();
    pickFirstStress(true);
    press('Athuga');
    // A frozen clock from here: the list appears and is pressed in the same moment.
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    press('Prófa annað álag');
    await screen.findByText('Hvaða álag viltu setja á kerfið?');
    const second = getStressDescriptionIs(onScreen().possibleStresses[1]);
    press(second);
    expect(screen.getByText('Hvaða álag viltu setja á kerfið?')).toBeTruthy();
    now += 450;
    press(second);
    expect(screen.queryByText('Hvaða álag viltu setja á kerfið?')).toBeNull();
  });

  it('Keppnishamur: Næsta brings the clock and the next equation into view', async () => {
    seedProblems();
    render(<App />);
    press(/Keppnishamur/);
    await settle();
    scrollBy.mockClear();
    pickFirstStress(true);
    press('Athuga');
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Niðurstaða' }))
    );

    top = -700;
    press('Næsta');

    await waitFor(() => expect(scrollBy).toHaveBeenCalledTimes(1));
    expect(screen.getByLabelText('2 af 10').textContent).toBe('2/10');
    expect(document.activeElement).toBe(equation());
  });

  it('opening a mode from a scrolled-down menu starts the game at its top', async () => {
    render(<App />);
    // On a phone the mode cards are below the fold of the menu.
    top = -600;
    press(/Æfingahamur/);

    // It waits for the menu to fade out before it measures.
    expect(scrollBy).not.toHaveBeenCalled();
    await waitFor(() => expect(scrollBy).toHaveBeenCalledTimes(1));
    expect(scrollBy.mock.calls[0][0].top).toBeLessThan(0);
  });

  it('back on the menu, the control that opened the run is focused', async () => {
    await openLearning();
    press(/Til baka/);
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: /Æfingahamur/ }))
    );
    cleanup();

    seedProblems();
    render(<App />);
    press(/Keppnishamur/);
    await settle();
    press(/Til baka/);
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: /Keppnishamur/ }))
    );
  });
});
