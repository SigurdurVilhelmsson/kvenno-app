// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  answerField,
  button,
  chooseIndicator,
  indicatorCard,
  openLevel2,
  openLevel3,
  press,
  recordEndpoint,
  stubBrowser,
  type3,
  verdict,
} from './play';
import { LEVEL3_CHALLENGES } from '../data/level3-challenges';

// The mobile pass changed how Level 2 is driven by touch: the hold-to-pour
// button moved from mouse + touch handlers (with no touchcancel, so a hold the
// browser cancelled poured on to 60 mL) to pointer events. These drive the
// real component.

beforeAll(stubBrowser);

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const volume = () =>
  Number(document.querySelector('[data-burette-ml]')!.getAttribute('data-burette-ml'));

/** Stig 2 with a litvísir in the flask, so the pour controls are out. */
function openAtBurette() {
  openLevel2();
  chooseIndicator('phenolphthalein');
}

describe('ph-titration level 2 hold-to-pour', () => {
  it('pours while the pointer is down and stops when it is released', () => {
    openAtBurette();
    const hold = screen.getByRole('button', { name: /Halda inni/ });

    fireEvent.pointerDown(hold);
    act(() => vi.advanceTimersByTime(1000));
    const poured = volume();
    expect(poured).toBeGreaterThan(1);

    fireEvent.pointerUp(hold);
    act(() => vi.advanceTimersByTime(1000));
    expect(volume()).toBe(poured);
  });

  it('stops pouring when the browser cancels the touch', () => {
    openAtBurette();
    const hold = screen.getByRole('button', { name: /Halda inni/ });

    fireEvent.pointerDown(hold);
    act(() => vi.advanceTimersByTime(500));
    fireEvent.pointerCancel(hold);
    const poured = volume();
    act(() => vi.advanceTimersByTime(2000));
    expect(volume()).toBe(poured);
    expect(poured).toBeLessThan(60);
  });

  it('stops pouring when the endpoint is recorded with the button still held', () => {
    openAtBurette();
    const hold = screen.getByRole('button', { name: /Halda inni/ });
    fireEvent.pointerDown(hold);
    act(() => vi.advanceTimersByTime(500));
    recordEndpoint();
    const poured = volume();
    act(() => vi.advanceTimersByTime(2000));
    expect(volume()).toBe(poured);
  });

  it('pours nothing before the litvísir is in', () => {
    openLevel2();
    expect(screen.queryByRole('button', { name: /Halda inni/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Bæta við/ })).toBeNull();
    expect((button('Setja litvísinn í flöskuna') as HTMLButtonElement).disabled).toBe(true);
    // And nothing is checked there: the bench has no Athuga until the calculation.
    expect(button('Athuga')).toBeNull();
  });

  it('records no endpoint before anything is poured', () => {
    openAtBurette();
    expect((button('Skrá endapunkt') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Bæta við 0,05 mL títrants' }));
    expect((button('Skrá endapunkt') as HTMLButtonElement).disabled).toBe(false);
  });
});

describe('ph-titration level 2 pour buttons', () => {
  it('are named for what they add, and the bench buttons are marked as bench actions', () => {
    openAtBurette();
    for (const name of [
      'Bæta við 0,05 mL títrants',
      'Bæta við 1 mL títrants',
      'Bæta við 5 mL títrants',
      'Halda inni til að hella títranti samfellt',
    ]) {
      expect(button(name), name).toBeTruthy();
    }
    expect(button('Skrá endapunkt')!.hasAttribute('data-lab-action')).toBe(true);
  });

  it('ignore a second tap that lands on "Skrá endapunkt" as it comes in', () => {
    openLevel2();
    fireEvent.click(indicatorCard('phenolphthalein'));
    // The tap that puts the litvísir in, and its double, which lands where the
    // pour controls open.
    fireEvent.click(button('Setja litvísinn í flöskuna')!);
    fireEvent.click(screen.getByRole('button', { name: 'Bæta við 5 mL títrants' }));
    fireEvent.click(button('Skrá endapunkt')!);
    expect(button('Skrá endapunkt')).toBeTruthy();
    expect(screen.queryByLabelText(/^Styrkur/)).toBeNull();
  });
});

describe('ph-titration level 2 indicator step on a phone', () => {
  // At 320 px and in landscape the list of litvísar is taller than the
  // screen, so the button under it is brought up once one is picked. The
  // scroll goes through the shared helper (`@shared/utils`), which moves the
  // page with window.scrollBy.
  const realRect = HTMLElement.prototype.getBoundingClientRect;
  const realScrollBy = window.scrollBy;
  let scrolled: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // A phone: every query matches except reduced motion.
    window.matchMedia = ((media: string) => ({
      matches: !media.includes('reduce'),
      media,
      addEventListener() {},
      removeEventListener() {},
    })) as never;
    scrolled = vi.fn();
    window.scrollBy = scrolled as never;
  });

  afterEach(() => {
    delete (window as { matchMedia?: unknown }).matchMedia;
    HTMLElement.prototype.getBoundingClientRect = realRect;
    window.scrollBy = realScrollBy;
  });

  it('brings the button under the list up when it is below the screen', () => {
    openLevel2();
    scrolled.mockClear();

    HTMLElement.prototype.getBoundingClientRect = () => ({ top: 1950, bottom: 2000 }) as DOMRect;
    fireEvent.click(indicatorCard('phenolphthalein'));
    act(() => vi.advanceTimersByTime(100));

    expect(scrolled).toHaveBeenCalled();
  });
});

describe('ph-titration level 3 answer field', () => {
  it('opens the decimal keypad and reads the Icelandic decimal comma', () => {
    openLevel3();
    const field = answerField();
    expect(field.type).toBe('text');
    expect(field.inputMode).toBe('decimal');

    // Problem 1's answer is 0,13 M.
    expect(LEVEL3_CHALLENGES[0].correctAnswer).toBe(0.13);
    type3('0,13');
    press('Athuga');
    expect(verdict()).toBe(true);
  });

  it('labels the field with the unit asked for', () => {
    openLevel3();
    const [first] = LEVEL3_CHALLENGES;
    expect(screen.getByLabelText(`Svar (${first.unit}):`)).toBe(answerField());
  });
});
