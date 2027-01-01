/**
 * Where the screen lands, and where focus goes, after the student acts.
 *
 * Every scroll goes through `@shared/utils`, and since the game moved onto the
 * shared design (`docs/game-ux-standard.md`) parts 2 and 3 are laid out by
 * `PracticeFrame`. These tests hold the game to:
 *
 * - A section opens at the top of the page at every width, with its name
 *   focused. After `Athuga` the action row comes in with as much above it as
 *   fits, and a new problem whose top has scrolled away comes back, also at
 *   every width.
 * - On a phone only: a picked salt comes on screen with the list; letting go
 *   of the slider brings in the bars through "Áfram"; a new part 1 rung comes
 *   in down to its button.
 * - Focus never falls to `<body>`: after a check it goes to the verdict group,
 *   never to the next button; after "Reyna aftur", to the control; after a
 *   problem change, to the new problem; after a part 1 step, to the new rung;
 *   back on the menu, to the next phase not yet done.
 * - "Næsta" ignores a press within 400 ms of appearing, so a double tap on
 *   "Athuga" cannot skip the verdict, and "Athuga" ignores one within 400 ms
 *   of "Reyna aftur", which would spend the second try.
 *
 * jsdom lays nothing out, so every element reports the same box: `top` to
 * `top + 100`, in a 640 px tall window with no sticky header.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY } from '@shared/utils';

import App from '../App';
import { AefaScreen } from '../components/AefaScreen';
import { BeitaScreen } from '../components/BeitaScreen';
import { KannaScreen } from '../components/KannaScreen';
import { SkiljaScreen } from '../components/SkiljaScreen';
import { FRACTIONAL_PROBLEMS, MIXING_PROBLEMS } from '../data/problems';

let top = 100;
let phone = true;
let clock = 1000;
const scrollBy = vi.fn();
const scrollTo = vi.fn();

beforeEach(() => {
  top = 100;
  phone = true;
  clock = 1000;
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
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  // Frames run at once, so the reveals can be read synchronously.
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    cb(0);
    return 0;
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
  localStorage.clear();
  vi.restoreAllMocks();
});

const focused = () => document.activeElement as HTMLElement | null;
const later = () => {
  clock += 500;
};
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => fireEvent.click(button(name));
/** Where the section's bar says the run is: `1 af 10`. */
const position = () =>
  document.querySelector('[aria-label$=" rétt"], [aria-label*=" af "]')?.getAttribute('aria-label');
const panel = () => document.querySelector('.feedback-panel')?.textContent ?? null;

/** A readable answer that is wrong for every problem. */
function answerAefa() {
  fireEvent.change(screen.getByLabelText('Tala'), { target: { value: '9,9' } });
  fireEvent.change(screen.getByLabelText('Veldisvísir'), { target: { value: '-30' } });
  press('Athuga');
}

/** The heading that names a focused group, through its aria-labelledby. */
const groupName = (el: HTMLElement | null) =>
  document.getElementById(el?.getAttribute('aria-labelledby') ?? '')?.textContent;

/** Focus is on the verdict group, which holds the panel and not the buttons. */
function expectVerdictFocused() {
  const group = focused();
  expect(group?.getAttribute('role')).toBe('group');
  expect(group?.getAttribute('aria-label')).toBe('Niðurstaða');
  expect(group?.querySelector('.feedback-panel')).toBeTruthy();
  expect(group?.querySelector('button[class*="kvenno-orange"]')).toBeNull();
}

describe('2. Reikna mólarleysni og Ksp', () => {
  it('moves focus to the verdict after Athuga, not to Næsta', () => {
    render(<AefaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    const check = button('Athuga');
    answerAefa();
    expectVerdictFocused();
    expect(panel()).toMatch(/Hvorki tölustafirnir né veldisvísirinn stemma\./);
    // Næsta is a new element, outside the group, where Athuga was.
    expect(check.isConnected).toBe(false);
    expect(focused()?.contains(button('Næsta'))).toBe(false);
  });

  it('brings the verdict in through Næsta, at any width, where it ran past the edge', () => {
    for (const width of ['phone', 'desktop'] as const) {
      phone = width === 'phone';
      top = 100;
      render(<AefaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
      scrollBy.mockClear();
      answerAefa();
      expect(scrollBy, width).not.toHaveBeenCalled();
      cleanup();
      localStorage.clear();

      top = 600;
      render(<AefaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
      scrollBy.mockClear();
      answerAefa();
      // Everything is 100 px tall at 600: its bottom (700) goes to 640 − 8.
      expect(scrollBy, width).toHaveBeenCalledTimes(1);
      expect(scrollBy, width).toHaveBeenLastCalledWith({ top: 68, behavior: 'smooth' });
      cleanup();
      localStorage.clear();
    }
  });

  it('on a phone, opens with the first problem down to Athuga on screen', () => {
    top = 600;
    render(<AefaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 68, behavior: 'smooth' });
    cleanup();
    localStorage.clear();

    // A laptop opens at the top of the page and is left there.
    phone = false;
    scrollBy.mockClear();
    render(<AefaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('ignores Næsta within 400 ms of it appearing', () => {
    render(<AefaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    answerAefa();
    press('Næsta');
    expect(position()).toBe('1 af 10');

    later();
    press('Næsta');
    expect(position()).toBe('2 af 10');
  });

  it('ignores Athuga within 400 ms of Reyna aftur, which would spend the second try', () => {
    render(<AefaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    answerAefa();
    later();
    press('Reyna aftur');
    expect(panel()).toBeNull();
    press('Athuga');
    expect(panel()).toBeNull();

    later();
    press('Athuga');
    expect(panel()).toMatch(/Rétt svar/);
  });

  it('focuses the first field after Reyna aftur', () => {
    render(<AefaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    answerAefa();
    later();
    press('Reyna aftur');
    expect(focused()).toBe(screen.getByLabelText('Tala'));
  });

  it('brings the next problem back at any width, and focuses it', () => {
    for (const width of ['phone', 'desktop'] as const) {
      phone = width === 'phone';
      render(<AefaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
      answerAefa();
      top = -300;
      scrollBy.mockClear();
      later();
      press('Næsta');
      // No sticky header in jsdom: the problem's top goes to 8 px.
      expect(scrollBy, width).toHaveBeenLastCalledWith({ top: -308, behavior: 'smooth' });
      expect(focused()?.hasAttribute('data-item-start'), width).toBe(true);
      expect(focused()?.textContent, width).toMatch(/^Hver er mólarleysni FeCO₃/);
      cleanup();
      localStorage.clear();
      top = 100;
    }
  });

  it('an empty check keeps focus in the fields, with the message on screen on a phone', () => {
    top = 600;
    render(<AefaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    screen.getByLabelText('Veldisvísir').focus();
    scrollBy.mockClear();
    press('Athuga');
    expect(screen.getByRole('alert').textContent).toMatch(/^Fylltu í báða reitina/);
    expect(focused()).toBe(screen.getByLabelText('Veldisvísir'));
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 68, behavior: 'smooth' });
  });

  it('moves from the number to the power of ten on Enter, and checks on Enter there', () => {
    render(<AefaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Tala'), { target: { value: '9,9' } });
    fireEvent.keyDown(screen.getByLabelText('Tala'), { key: 'Enter' });
    expect(focused()).toBe(screen.getByLabelText('Veldisvísir'));
    fireEvent.change(screen.getByLabelText('Veldisvísir'), { target: { value: '-30' } });
    fireEvent.keyDown(screen.getByLabelText('Veldisvísir'), { key: 'Enter' });
    expect(panel()).toMatch(/Hvorki tölustafirnir né veldisvísirinn stemma\./);
    expect(screen.getByLabelText('Tala').getAttribute('enterkeyhint')).toBe('next');
    expect(screen.getByLabelText('Veldisvísir').getAttribute('enterkeyhint')).toBe('done');
  });
});

describe('3. Botnfall þegar lausnum er blandað', () => {
  const answerNo = () => {
    fireEvent.click(screen.getByRole('radio', { name: /^Nei, Q/ }));
    press('Athuga');
  };

  it('moves focus to the verdict after Athuga, not to Næsta', () => {
    render(<BeitaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    const check = button('Athuga');
    answerNo();
    expectVerdictFocused();
    expect(panel()).toMatch(/Rétt!|Rangt/);
    expect(check.isConnected).toBe(false);
    expect(focused()?.contains(button('Næsta'))).toBe(false);
  });

  it('ignores Næsta within 400 ms, then focuses the next problem', () => {
    render(<BeitaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    answerNo();
    press('Næsta');
    expect(position()).toBe('1 af 6');

    later();
    press('Næsta');
    expect(position()).toBe('2 af 6');
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
    expect(focused()?.textContent).toMatch(/blandað saman\. Fellur AgCl út\?/);
  });

  it('brings the working in through Næsta, at any width, where it ran past the edge', () => {
    for (const width of ['phone', 'desktop'] as const) {
      phone = width === 'phone';
      top = 100;
      render(<BeitaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
      scrollBy.mockClear();
      answerNo();
      expect(scrollBy, width).not.toHaveBeenCalled();
      cleanup();
      localStorage.clear();

      top = 600;
      render(<BeitaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
      scrollBy.mockClear();
      answerNo();
      expect(scrollBy, width).toHaveBeenCalledTimes(1);
      expect(scrollBy, width).toHaveBeenLastCalledWith({ top: 68, behavior: 'smooth' });
      cleanup();
      localStorage.clear();
    }
  });

  it('focuses the first salt again after Reyna aftur on an order of three', () => {
    render(<BeitaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    // Through the six mixing items to the result, then into the Ítarefni items and
    // through the order of two. Each of these has its one try.
    for (let i = 0; i < MIXING_PROBLEMS.length; i++) {
      later();
      answerNo();
      later();
      press(/^(Næsta|Sjá niðurstöður)$/);
    }
    later();
    press('Opna ítarefni');
    const group = () => screen.getByRole('group', { name: 'Röðin sem efnin falla út í' });
    const tapAll = () => {
      for (const chip of within(group()).getAllByRole('button')) fireEvent.click(chip);
    };
    later();
    tapAll();
    press('Athuga');
    later();
    press('Næsta');

    const three = FRACTIONAL_PROBLEMS.find((p) => p.candidates.length === 3)!;
    // The candidates in the reverse of the right order: wrong, with a second try.
    const wrong = [...three.order].reverse().map((o) => o.formula);
    for (const formula of wrong) {
      fireEvent.click(
        within(group())
          .getAllByRole('button')
          .find((b) => b.textContent === formula)!
      );
    }
    later();
    press('Athuga');
    expectVerdictFocused();
    later();
    press('Reyna aftur');
    expect(focused()).toBe(within(group()).getAllByRole('button')[0]);
  });
});

describe('1. Frá Ksp til mólarleysni', () => {
  it('focuses each new rung, and brings it in with its button on a phone only', () => {
    for (const width of ['phone', 'desktop'] as const) {
      phone = width === 'phone';
      top = 600;
      scrollBy.mockClear();
      render(<SkiljaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
      later();
      press('Áfram');
      expect(focused()?.getAttribute('role'), width).toBe('group');
      expect(groupName(focused()), width).toBe('2. Skrifaðu leysnimargfeldið');
      if (phone) expect(scrollBy).toHaveBeenLastCalledWith({ top: 68, behavior: 'smooth' });
      else expect(scrollBy).not.toHaveBeenCalled();
      cleanup();
      localStorage.clear();
    }
  });

  it('ignores a second press within 400 ms, on Áfram and on Byrja', () => {
    const onComplete = vi.fn();
    render(<SkiljaScreen onComplete={onComplete} onBack={vi.fn()} />);
    later();
    press('Áfram');
    press('Áfram');
    expect(groupName(focused())).toBe('2. Skrifaðu leysnimargfeldið');
    later();
    press('Áfram');
    later();
    press('Áfram');
    // The last rung: the button is now a different one, and not yet live.
    press('Byrja');
    expect(onComplete).not.toHaveBeenCalled();
    later();
    press('Byrja');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('counts its rungs in the bar', () => {
    render(<SkiljaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    expect(position()).toBe('1 af 4');
    later();
    press('Áfram');
    expect(position()).toBe('2 af 4');
  });
});

describe('Kanna', () => {
  it('on a phone, brings a picked salt on screen with the list; not on a desktop', () => {
    top = 600;
    render(<KannaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    press('AgBr');
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 68, behavior: 'smooth' });
    cleanup();
    localStorage.clear();

    phone = false;
    scrollBy.mockClear();
    render(<KannaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    press('AgBr');
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('says what is left to try until the slider has moved, and then shows Áfram', () => {
    const onComplete = vi.fn();
    render(<KannaScreen onComplete={onComplete} onBack={vi.fn()} />);
    expect(screen.getByRole('status').textContent).toBe('Dragðu sleðann til að halda áfram.');
    expect(screen.queryByRole('button', { name: 'Áfram' })).toBeNull();

    fireEvent.change(screen.getByRole('slider'), { target: { value: '3' } });
    expect(screen.queryByRole('status')).toBeNull();
    // The slider brought the button in: a press that lands on it at once is dropped.
    press('Áfram');
    expect(onComplete).not.toHaveBeenCalled();
    later();
    press('Áfram');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('letting go of the slider brings in the bars through Áfram, on a laptop too', () => {
    // The first move brings the button, under the box: at any width it is
    // shown, since nothing else on the page says it has come.
    for (const width of ['phone', 'desktop'] as const) {
      phone = width === 'phone';
      top = 600;
      scrollBy.mockClear();
      render(<KannaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
      const slider = screen.getByRole('slider');
      // Dragging fires `input`, which moves nothing; the release fires `change`.
      fireEvent.input(slider, { target: { value: '3' } });
      expect(button('Áfram'), width).toBeTruthy();
      expect(scrollBy, width).not.toHaveBeenCalled();
      fireEvent.change(slider, { target: { value: '3' } });
      expect(scrollBy, width).toHaveBeenLastCalledWith({ top: 68, behavior: 'smooth' });
      cleanup();
      localStorage.clear();
    }
  });
});

describe('the menu', () => {
  it('opens each phase at the top with its name focused, and focuses the next phase on the way back', () => {
    for (const width of ['phone', 'desktop'] as const) {
      phone = width === 'phone';
      localStorage.clear();
      scrollTo.mockClear();
      render(<App />);
      press(/Hve mikið leysist/);
      // At every width: a menu is taller than a laptop screen.
      expect(scrollTo, width).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
      expect(focused()?.tagName, width).toBe('H1');
      expect(focused()?.textContent, width).toBe('Hve mikið leysist?');

      press(/Til baka/);
      expect(focused()?.getAttribute('data-phase-card'), width).toBe('kanna');

      press(/Hve mikið leysist/);
      fireEvent.change(screen.getByRole('slider'), { target: { value: '3' } });
      later();
      // "Áfram" opens part 1; back on the menu, part 1 is next.
      press('Áfram');
      expect(focused()?.textContent, width).toBe('1. Frá Ksp til mólarleysni');
      press(/Til baka/);
      expect(focused()?.getAttribute('data-phase-card'), width).toBe('skilja');
      cleanup();
      localStorage.clear();
    }
  });

  it('shows the game’s header on the menu only: a section has its own bar', () => {
    render(<App />);
    expect(document.querySelector('header')).toBeTruthy();
    for (const phase of [
      /Hvenær myndast botnfall/,
      /Nærmynd/,
      /Hve mikið leysist/,
      /1\. Frá Ksp til mólarleysni/,
      /2\. Reikna mólarleysni og Ksp/,
      /3\. Botnfall þegar lausnum er blandað/,
    ]) {
      press(phase);
      expect(document.querySelector('header'), String(phase)).toBeNull();
      expect(screen.getAllByRole('heading', { level: 1 }), String(phase)).toHaveLength(1);
      later();
      press(/Til baka/);
      expect(document.querySelector('header'), String(phase)).toBeTruthy();
    }
  });

  it('focuses the name of the phase on its result, and the first problem’s bar again on Æfa aftur', () => {
    render(<App />);
    press(/3\. Botnfall þegar lausnum er blandað/);
    const playPart = (items: number) => {
      for (let i = 0; i < items; i++) {
        later();
        const radio = screen.queryByRole('radio', { name: /^Nei, Q/ });
        if (radio) fireEvent.click(radio);
        else {
          const group = screen.getByRole('group', { name: 'Röðin sem efnin falla út í' });
          for (const chip of within(group).getAllByRole('button')) fireEvent.click(chip);
        }
        press('Athuga');
        later();
        // A wrong order of three has a second try: `Næsta` goes on without it.
        press(/^(Næsta|Sjá niðurstöður)$/);
      }
    };
    playPart(6);
    expect(document.querySelector('[data-result]')).toBeTruthy();
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('3. Botnfall þegar lausnum er blandað');

    // The Ítarefni problems open at the top with the bar focused, and come back to the
    // result the same way.
    later();
    press('Opna ítarefni');
    expect(document.querySelector('[data-result]')).toBeNull();
    expect(focused()?.tagName).toBe('H1');
    expect(position()).toBe('1 af 2');
    playPart(2);
    expect(document.querySelector('[data-result]')).toBeTruthy();
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('3. Botnfall þegar lausnum er blandað');

    later();
    press('Æfa aftur');
    expect(focused()?.tagName).toBe('H1');
    expect(position()).toBe('1 af 6');
  });
});
