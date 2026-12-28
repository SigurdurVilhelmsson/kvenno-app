import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { PROBLEMS } from '../data';
import { toggleSign } from '../utils/sign';
import { calculateDeltaG } from '../utils/thermo-calculations';
import {
  answer,
  answerRight,
  answerWrong,
  button,
  clockPastGuards,
  field,
  has,
  isRight,
  next,
  openProblem,
  panel,
  pick,
  position,
  press,
  resultCount,
  stubBrowser,
  type,
  verdictGroup,
} from './play';

/**
 * What it takes to play this game on a phone, beyond layout.
 *
 * **The sign button.** The ΔG° field raises the decimal keypad, and on an iPhone that keypad
 * has no minus key, while most ΔG° answers here are negative. The `±` button beside the field
 * (touch screens only) flips the sign, so a negative answer can be typed by touch.
 *
 * **Where the screen lands.** The menu and the solution are long. Every section opens at the
 * top of its page with its heading focused, at every width; after `Athuga` focus is on the
 * verdict, after `Næsta` on the new problem, and back on the menu on the card that was
 * opened. Bringing the verdict and its buttons on screen is the shared frame's work and is
 * tested with it (`packages/shared/components/Practice`); a browser checks the fit
 * (`e2e/mobile-vertical.spec.ts`).
 */

const SIGN = 'Skipta um formerki';

const clock = clockPastGuards();

beforeEach(() => {
  localStorage.clear();
  stubBrowser();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** ΔG° of a problem at its default temperature. */
const deltaGOf = (p: (typeof PROBLEMS.beginner)[number]) =>
  calculateDeltaG(p.deltaH, p.deltaS, p.defaultTemp);

describe('toggleSign', () => {
  it('flips the sign of a typed number both ways', () => {
    expect(toggleSign('33,5')).toBe('-33,5');
    expect(toggleSign('-33,5')).toBe('33,5');
    expect(toggleSign(' 12 ')).toBe('-12');
  });

  it('reads a typographic minus as a minus', () => {
    expect(toggleSign('−8,9')).toBe('8,9');
  });

  it('starts a negative number from an empty field', () => {
    expect(toggleSign('')).toBe('-');
    expect(toggleSign(toggleSign(''))).toBe('');
  });
});

describe('a negative ΔG° can be entered without a minus key', () => {
  const problem = PROBLEMS.beginner.find((p) => deltaGOf(p) < -1)!;
  const digits = Math.abs(deltaGOf(problem)).toFixed(1).replace('.', ',');

  it('has a beginner problem with a negative ΔG°, or this proves nothing', () => {
    expect(problem).toBeDefined();
  });

  it('digits, then the sign button, is marked right', () => {
    const { container } = openProblem(problem.id);
    expect(within(container).getByRole('heading', { name: problem.name })).toBeTruthy();

    // Only what the decimal keypad allows: digits and a comma.
    type(container, digits);
    press(container, SIGN);
    expect(field(container).value).toBe(`-${digits}`);

    pick(container, 'spontaneous');
    press(container, 'Athuga');
    expect(isRight(container)).toBe(true);
  });

  it('the same digits without the sign are marked wrong', () => {
    const { container } = openProblem(problem.id);
    answer(container, digits, 'spontaneous');
    expect(isRight(container)).toBe(false);
  });

  it('shows the sign button on touch screens only', () => {
    const { container } = openProblem(problem.id);
    const sign = button(container, SIGN);
    expect(sign.className).toMatch(/(^|\s)hidden(\s|$)/);
    expect(sign.className).toContain('pointer-coarse:inline-flex');
  });

  it('the field asks for the decimal keypad and is not a number field', () => {
    // A number field eats the decimal comma before the game can read it.
    const { container } = openProblem(problem.id);
    expect(field(container).type).toBe('text');
    expect(field(container).inputMode).toBe('decimal');
  });
});

describe('Athuga needs both answers', () => {
  it('is not offered a press until a ΔG° is typed and a verdict picked', () => {
    const { container } = openProblem(1);
    expect((button(container, 'Athuga') as HTMLButtonElement).disabled).toBe(true);
    type(container, '99999');
    expect((button(container, 'Athuga') as HTMLButtonElement).disabled).toBe(true);
    pick(container, 'equilibrium');
    expect((button(container, 'Athuga') as HTMLButtonElement).disabled).toBe(false);
  });

  it('Enter in the field checks once a verdict is picked, and not before', () => {
    const { container } = openProblem(1);
    type(container, '99999');
    fireEvent.keyDown(field(container), { key: 'Enter' });
    expect(panel(container)).toBeNull();

    pick(container, 'equilibrium');
    fireEvent.keyDown(field(container), { key: 'Enter' });
    expect(isRight(container)).toBe(false);
  });
});

describe('each screen opens at its top', () => {
  const scrollTo = () => vi.mocked(window.scrollTo);

  it('leaves the page alone on load, and goes to the top for a section and for the menu', () => {
    const { container } = render(<App />);
    expect(scrollTo()).not.toHaveBeenCalled();

    press(container, /1\. Reikna ΔG°/);
    expect(scrollTo()).toHaveBeenLastCalledWith({ top: 0, behavior: 'auto' });

    scrollTo().mockClear();
    press(container, '← Til baka');
    expect(scrollTo()).toHaveBeenLastCalledWith({ top: 0, behavior: 'auto' });

    for (const card of [
      /ΔG° breytist með hitastigi/,
      /ΔG° og K/,
      'Byrja keppni: Hvörf úr iðnaði og náttúru',
    ]) {
      scrollTo().mockClear();
      press(container, card);
      expect(scrollTo(), String(card)).toHaveBeenLastCalledWith({ top: 0, behavior: 'auto' });
      press(container, '← Til baka');
    }
  });

  it('shows the game’s header on the menu only', () => {
    const { container } = render(<App />);
    // The header's link and the visible one under the menu's chapter line.
    expect(within(container).getAllByRole('link', { name: /Fleiri viðfangsefni/ })).toHaveLength(2);
    expect(container.querySelector('header')).not.toBeNull();
    for (const card of [
      /1\. Reikna ΔG°/,
      /ΔG° breytist með hitastigi/,
      /ΔG° og K/,
      'Byrja keppni: Hvörf úr iðnaði og náttúru',
    ]) {
      press(container, card);
      expect(container.querySelector('header'), String(card)).toBeNull();
      expect(has(container, '← Til baka'), String(card)).toBe(true);
      press(container, '← Til baka');
      expect(container.querySelector('header'), String(card)).not.toBeNull();
    }
  });

  it('moves focus to the section, the verdict, the next problem and back to the card', async () => {
    const { container } = openProblem(1);
    expect(document.activeElement).toBe(within(container).getByRole('heading', { level: 1 }));

    answerWrong(container);
    await waitFor(() => expect(document.activeElement).toBe(verdictGroup(container)));

    next(container);
    expect(position(container)).toBe('2 af 10');
    await waitFor(() =>
      expect(document.activeElement).toBe(container.querySelector('[data-item-start]'))
    );

    press(container, '← Til baka');
    await waitFor(() => expect(document.activeElement).toBe(button(container, /1\. Reikna ΔG°/)));
  });

  it('after Reyna aftur focus is on the part to correct', async () => {
    // Id 3 is spontaneous at every temperature, with ΔG° = −233,5 at its own.
    const { container } = openProblem(3);
    answer(container, '12345', 'spontaneous');
    press(container, 'Reyna aftur');
    await waitFor(() => expect(document.activeElement).toBe(field(container)));

    cleanup();
    const second = openProblem(3).container;
    answer(second, '-233,5', 'equilibrium');
    press(second, 'Reyna aftur');
    await waitFor(() =>
      expect(document.activeElement).toBe(within(second).getAllByRole('radio')[0])
    );
  });

  it('opens the result at its top with its heading focused', async () => {
    const { container } = openProblem(1);
    for (let i = 0; i < PROBLEMS.beginner.length; i++) {
      answerRight(container);
      vi.mocked(window.scrollTo).mockClear();
      next(container);
    }
    expect(resultCount(container)).toBe('10 af 10 rétt');
    expect(scrollTo()).toHaveBeenLastCalledWith({ top: 0, behavior: 'auto' });
    await waitFor(() =>
      expect(document.activeElement).toBe(within(container).getByRole('heading', { level: 1 }))
    );
  });
});

describe('a double tap', () => {
  it('on Athuga does not skip the verdict: the press that lands on Næsta is dropped', () => {
    clock.now().mockImplementation(() => 1000);
    const { container } = openProblem(1);
    answerWrong(container);
    next(container);
    expect(position(container)).toBe('1 af 10');
    expect(panel(container)).not.toBeNull();

    clock.now().mockImplementation(() => 1500);
    next(container);
    expect(position(container)).toBe('2 af 10');
  });

  it('on Reyna aftur does not spend the second try', () => {
    clock.now().mockImplementation(() => 1000);
    const { container } = openProblem(1);
    answerWrong(container);
    clock.now().mockImplementation(() => 1500);
    press(container, 'Reyna aftur');
    // The second tap lands on the Athuga that came back in the same place.
    press(container, 'Athuga');
    expect(panel(container)).toBeNull();

    clock.now().mockImplementation(() => 2000);
    pick(container, 'equilibrium');
    press(container, 'Athuga');
    expect(panel(container)).not.toBeNull();
  });
});
