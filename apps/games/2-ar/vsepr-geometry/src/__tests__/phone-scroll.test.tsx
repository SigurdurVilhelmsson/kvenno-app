// @vitest-environment jsdom
/**
 * Where the screen lands, and where focus goes, as the student moves through the game.
 *
 * Every screen swaps its content in place and the browser keeps the offset, so the game uses
 * the shared helpers in `@shared/utils` (`reveal.ts`, `armed.ts`), and these tests hold it to
 * them:
 *
 * - A level, its questions and its result open at the top of the page, at any width, with
 *   the section's name focused; back on the menu, the first level not yet done is focused.
 * - After Athuga, focus moves to the verdict (the group named `Niðurstaða`), not to Næsta,
 *   and Næsta ignores a press within 400 ms of appearing, so neither a second Enter nor a
 *   second tap skips it.
 * - Næsta brings the new item's top back when it has scrolled off and focuses its first
 *   line. "Reyna aftur" returns focus to the control.
 * - The page moves only when what opened is off the screen: a laptop with everything in
 *   view stays put, and only focus moves.
 * - Stig 1's explore widgets are tabs on a phone, under a radio-group shape picker.
 *
 * jsdom has no layout, so every box is stubbed. Queries are scoped to the rendered container
 * (vitest `retry: 2`).
 */
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY } from '@shared/utils';

import App from '../App';
import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';

type Width = 'phone' | 'tablet' | 'desktop';
let width: Width = 'phone';
let clock = 1000;
/** Where every box's top is, unless it is Stig 2's revealed molecule. -300 is scrolled past. */
let boxTop = -300;
const scrollBy = vi.fn();
const scrollTo = vi.fn();
/** A test's own boxes, by element. The rest follow `topOf` and are 100 px high. */
let boxOf: ((el: Element) => { top: number; bottom: number } | undefined) | undefined;

/** Every box's top is `boxTop`, except Stig 2's revealed molecule, 200 px above it. */
function topOf(el: Element): number {
  return el.hasAttribute('data-revealed') ? boxTop - 200 : boxTop;
}

beforeEach(() => {
  localStorage.clear();
  width = 'phone';
  clock = 1000;
  boxTop = -300;
  boxOf = undefined;
  scrollBy.mockClear();
  scrollTo.mockClear();
  window.scrollBy = scrollBy as unknown as typeof window.scrollBy;
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
  window.matchMedia = vi.fn((query: string) => ({
    matches:
      (query === PHONE_QUERY && width === 'phone') ||
      (query === '(max-width: 47.99rem)' && width !== 'desktop'),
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
  // Frames run at once, so the commit reveal can be read synchronously.
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    cb(0);
    return 0;
  });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const own = boxOf?.(this);
    const top = own?.top ?? topOf(this);
    const bottom = own?.bottom ?? top + 100;
    return {
      top,
      bottom,
      left: 0,
      right: 100,
      width: 100,
      height: bottom - top,
      x: 0,
      y: top,
      toJSON: () => ({}),
    } as DOMRect;
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const focused = () => document.activeElement as HTMLElement | null;
const isVerdict = (el: HTMLElement | null) =>
  el?.getAttribute('role') === 'group' && el.getAttribute('aria-label') === 'Niðurstaða';
/** The section bar's place in the run, which it gives as an accessible name. */
const position = (container: HTMLElement) =>
  container
    .querySelector('[aria-label$=" af 8"], [aria-label$=" af 16"], [aria-label$=" af 30"]')
    ?.getAttribute('aria-label');

describe('the menu', () => {
  it('opens each level at the top, with its name focused', () => {
    const { container } = render(<App />);
    const view = within(container);
    expect(scrollTo).not.toHaveBeenCalled();

    for (const title of [
      'Stig 1: VSEPR Kenning',
      'Stig 2: Spá fyrir um lögun',
      'Stig 3: Svigrúmablöndun og skautun',
    ]) {
      scrollTo.mockClear();
      fireEvent.click(view.getByRole('button', { name: new RegExp(title) }));
      expect(scrollTo, title).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
      // Every section screen opens with the bar that names it (docs/game-ux-standard.md).
      expect(focused()?.tagName, title).toBe('H1');
      expect(focused()?.textContent, title).toBe(title);
      fireEvent.click(view.getByRole('button', { name: /Til baka/ }));
    }
  });

  it('on return, focuses the first level not yet done', () => {
    localStorage.setItem(
      'vsepr-geometry-progress',
      JSON.stringify({
        level1Completed: true,
        level1Score: 90,
        level2Completed: false,
        level2Score: 0,
        level3Completed: false,
        level3Score: 0,
        totalGamesPlayed: 1,
      })
    );
    const { container } = render(<App />);
    const view = within(container);
    fireEvent.click(view.getByRole('button', { name: /Stig 3: Svigrúmablöndun og skautun/ }));
    fireEvent.click(view.getByRole('button', { name: /Til baka/ }));
    expect(focused()?.getAttribute('data-level-card')).toBe('2');
  });

  for (const at of ['tablet', 'desktop'] as const) {
    it(`opens a level at the top on a ${at} too`, () => {
      // The menu is longer than a laptop screen, and the level would open at its offset.
      width = at;
      const { container } = render(<App />);
      fireEvent.click(within(container).getByRole('button', { name: /Stig 3: Svigrúmablöndun/ }));
      expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
      expect(focused()?.textContent).toBe('Stig 3: Svigrúmablöndun og skautun');
    });
  }
});

describe('Stig 1, explore', () => {
  // The shape-transition animation loops on animation frames, which the stub above runs at
  // once; nothing on this screen waits for a frame, so frames never run here.
  beforeEach(() => {
    vi.mocked(window.requestAnimationFrame).mockImplementation(() => 0);
  });

  it('on a phone: the shape picker is a radio group, and the widgets are tabs under it', () => {
    const { container } = render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    const view = within(container);

    const picker = view.getByRole('radiogroup');
    const radios = within(picker).getAllByRole('radio');
    expect(radios).toHaveLength(8);
    expect(radios[0].getAttribute('tabindex')).toBe('0');

    const tabs = view.getAllByRole('tab').map((t) => t.textContent);
    expect(tabs).toEqual(['Fráhrinding', 'Lögunarbreyting', 'Tengihorn', 'Lýsing']);
    // One panel shows at a time, and every widget stays mounted.
    expect(container.querySelectorAll('[role=tabpanel]')).toHaveLength(4);
    expect(container.querySelectorAll('[role=tabpanel]:not([hidden])')).toHaveLength(1);
    expect(view.getByRole('tabpanel').textContent).toContain('Fráhrinding');

    // Arrow keys move along the tabs, and the tab they land on opens.
    fireEvent.keyDown(view.getByRole('tab', { name: 'Fráhrinding' }), { key: 'ArrowLeft' });
    expect(focused()?.textContent).toBe('Lýsing');
    expect(view.getByRole('tab', { name: 'Lýsing' }).getAttribute('aria-selected')).toBe('true');
    expect(view.getByRole('tabpanel').textContent).toContain('Smelltu á lögun');

    // A pick is shown in the open tab, and the tabs and that tab are brought into view.
    fireEvent.click(view.getByRole('radio', { name: /^Áttflötungur/ }));
    expect(view.getByRole('radio', { name: /Áttflötungur/ }).getAttribute('aria-checked')).toBe(
      'true'
    );
    expect(view.getByRole('tabpanel').textContent).toContain('Sex svæði rafeindaþéttleika');
    expect(scrollBy).toHaveBeenCalledWith({ top: -308, behavior: 'smooth' });

    // Arrow keys move the pick along the shapes, and focus with it.
    fireEvent.keyDown(focused()!, { key: 'ArrowRight' });
    fireEvent.keyDown(view.getByRole('radio', { name: /Áttflötungur/ }), { key: 'ArrowRight' });
    expect(focused()?.textContent).toContain('Línuleg');
    expect(focused()?.getAttribute('aria-checked')).toBe('true');
  });

  it('elsewhere keeps the widgets stacked and the grid of buttons', () => {
    width = 'desktop';
    const { container } = render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    const view = within(container);
    expect(view.queryByRole('tablist')).toBeNull();
    expect(view.queryByRole('radiogroup')).toBeNull();
    fireEvent.click(view.getByRole('button', { name: /^Línuleg/ }));
    expect(view.getByText('Rafeindalögun')).toBeTruthy();
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('between a phone and md, brings the details into view as the old helper did', () => {
    width = 'tablet';
    const { container } = render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(within(container).getByRole('button', { name: /^Línuleg/ }));
    expect(scrollBy).toHaveBeenCalledWith({ top: -300, behavior: 'smooth' });
  });
});

describe('Stig 1, questions', () => {
  function toQuiz() {
    const { container } = render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    const view = within(container);
    fireEvent.click(view.getByRole('button', { name: 'Byrja' }));
    return { view, container };
  }
  const athuga = (view: ReturnType<typeof within>) =>
    fireEvent.click(view.getByRole('button', { name: 'Athuga' }));

  it('opens at the top, with the section named and focused', () => {
    toQuiz();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('Stig 1: VSEPR Kenning');
  });

  it('after Athuga focuses the verdict, and drops a Næsta press within 400 ms', () => {
    const { view, container } = toQuiz();
    fireEvent.click(view.getByRole('radio', { name: 'Beygð' }));
    athuga(view);

    expect(isVerdict(focused())).toBe(true);
    expect(focused()?.textContent).toContain('Rangt');

    clock += 150;
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(position(container)).toBe('1 af 8');

    clock += 400;
    scrollBy.mockClear();
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(position(container)).toBe('2 af 8');
    // The card's top was above the screen: it comes back to the top edge, on a phone in one
    // jump so the reveal of Athuga measures the page at rest, and the question is focused.
    expect(scrollBy).toHaveBeenCalledWith({ top: -300, behavior: 'auto' });
    expect(focused()?.textContent).toMatch(/^Hversu mörg svæði rafeindaþéttleika/);
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  });

  it('brings Athuga on screen with the question when the card is taller than the phone', () => {
    const { view, container } = toQuiz();
    fireEvent.click(view.getByRole('radio', { name: 'Línuleg' }));
    athuga(view);
    clock += 500;
    // The next card starts at the top of the screen and its Athuga ends under the fold.
    boxTop = 0;
    boxOf = (el) => {
      if (el.hasAttribute('data-item-start')) return { top: 300, bottom: 348 };
      if (el.tagName === 'BUTTON' && el.textContent === 'Athuga') return { top: 652, bottom: 700 };
      return undefined;
    };
    scrollBy.mockClear();
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(position(container)).toBe('2 af 8');
    // 640 px high with 8 px of margin: the whole card down to Athuga does not fit, the
    // question down to Athuga does, so the page moves by the 68 px Athuga is short of.
    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy).toHaveBeenCalledWith({ top: 68, behavior: 'smooth' });
  });

  it('"Reyna aftur" returns focus to the options, with the wrong pick cleared', () => {
    const { view } = toQuiz();
    fireEvent.click(view.getByRole('radio', { name: 'Beygð' }));
    athuga(view);
    clock += 500;
    fireEvent.click(view.getByRole('button', { name: 'Reyna aftur' }));
    expect(focused()?.closest('[role="radiogroup"]')).not.toBeNull();
    expect(view.getByRole('radio', { name: 'Beygð' }).getAttribute('aria-checked')).toBe('false');
  });

  it('opening the hint moves focus to it', () => {
    const { view } = toQuiz();
    fireEvent.click(view.getByRole('button', { name: 'Vísbending' }));
    expect(focused()?.textContent).toMatch(/^Vísbending:/);
  });

  it('on a laptop moves the page only when what opened is off the screen', () => {
    width = 'desktop';
    boxTop = 200;
    const { view } = toQuiz();
    scrollBy.mockClear();
    fireEvent.click(view.getByRole('radio', { name: 'Beygð' }));
    athuga(view);
    expect(isVerdict(focused())).toBe(true);
    clock += 500;
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(focused()?.textContent).toMatch(/^Hversu mörg svæði rafeindaþéttleika/);
    expect(scrollBy).not.toHaveBeenCalled();

    // Scrolled past: the next question's top comes back.
    boxTop = -300;
    fireEvent.click(view.getByRole('radio', { name: '2 svæði rafeindaþéttleika' }));
    athuga(view);
    clock += 500;
    scrollBy.mockClear();
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(scrollBy).toHaveBeenCalledWith({ top: -300, behavior: 'smooth' });
  });
});

describe('Stig 2', () => {
  function start() {
    const { container } = render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    const view = within(container);
    const check = () => fireEvent.click(view.getByRole('button', { name: 'Athuga' }));
    const next = () => {
      clock += 500;
      fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    };
    const count = (bonding: string, lone: string) => {
      const [b, l] = view.getAllByRole('spinbutton');
      fireEvent.change(b, { target: { value: bonding } });
      fireEvent.change(l, { target: { value: lone } });
      check();
    };
    const pick = (name: string) => fireEvent.click(view.getByRole('radio', { name }));
    return { view, container, check, next, count, pick };
  }

  it('after Athuga focuses the verdict, and each step focuses its question', () => {
    const { view, container, count, next } = start();
    count('2', '2');
    expect(isVerdict(focused())).toBe(true);
    expect(scrollBy).toHaveBeenCalledWith({ top: -308, behavior: 'smooth' });

    clock += 150;
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(position(container)).toBe('1 af 30');
    expect(view.queryByText(/hvaða/)).toBeNull();

    next();
    expect(position(container)).toBe('2 af 30');
    expect(focused()?.textContent).toMatch(/^Með 2 stökum pörum, hvaða/);
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  });

  it('"Reyna aftur" returns focus to the field, which keeps what was typed', () => {
    const { view, count } = start();
    count('2', '1');
    clock += 500;
    fireEvent.click(view.getByRole('button', { name: 'Reyna aftur' }));
    expect(focused()).toBe(view.getAllByRole('spinbutton')[0]);
    expect((focused() as HTMLInputElement).value).toBe('2');
  });

  it('Enter within 400 ms of "Reyna aftur" spends no try on the counts just marked wrong', () => {
    const { view, count, check } = start();
    count('2', '1');
    clock += 500;
    fireEvent.click(view.getByRole('button', { name: 'Reyna aftur' }));
    const field = view.getAllByRole('spinbutton')[0];

    // The second Enter of a double press lands in the field, which keeps what was typed.
    clock += 150;
    fireEvent.keyDown(field, { key: 'Enter' });
    check();
    expect(view.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();

    clock += 400;
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(isVerdict(focused())).toBe(true);
    expect(view.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('a count that cannot be read is said to a screen reader, and the fields stay open', () => {
    const { view, count } = start();
    count('2.5', '2');
    expect(view.getByRole('alert').textContent).toBe('Skrifaðu heila tölu í báða reitina.');
    for (const field of view.getAllByRole('spinbutton')) {
      expect((field as HTMLInputElement).disabled).toBe(false);
    }
  });

  it('a settled shape shows the revealed molecule from its top on a phone', () => {
    const { count, next, check, pick, container } = start();
    count('2', '2');
    next();
    pick('Beygð');
    scrollBy.mockClear();
    check();
    // Its box is told apart by the mark it carries, and sits above the step.
    expect(container.querySelector('[data-revealed]')).not.toBeNull();
    expect(scrollBy).toHaveBeenCalledWith({ top: -508, behavior: 'smooth' });
    expect(isVerdict(focused())).toBe(true);
  });

  it('on a phone the repulsion animation follows Næsta, and is behind a button from the angle step', () => {
    const { view, count, next, check, pick } = start();
    count('2', '2');
    next();
    pick('Beygð');
    check();
    const nextButton = view.getByRole('button', { name: 'Næsta' });
    const why = view.getByText('Hvers vegna þessi lögun?');
    expect(nextButton.compareDocumentPosition(why) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    next();
    const disclosure = view.getByRole('button', { name: 'Hvers vegna þessi lögun?' });
    expect(disclosure.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(disclosure);
    expect(disclosure.getAttribute('aria-expanded')).toBe('true');
  });

  it('Enter in the angle field checks it', () => {
    const { view, count, next, check, pick, container } = start();
    count('2', '2');
    next();
    pick('Beygð');
    check();
    next();
    const field = view.getByLabelText(/tengihornið/) as HTMLInputElement;
    fireEvent.change(field, { target: { value: '104,5' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(container.querySelector('.feedback-panel')?.textContent).toContain(
      'Tengihornið er 104,5°.'
    );
  });

  it('the example of an explanation takes focus, and Næsta opens the next molecule', () => {
    const { view, count, next, check, pick, container } = start();
    count('2', '2');
    next();
    pick('Beygð');
    check();
    next();
    fireEvent.change(view.getByLabelText(/tengihornið/), { target: { value: '104,5' } });
    check();
    next();
    // The explanation is not an item of the run: the bar still says 3 of 30.
    expect(position(container)).toBe('3 af 30');
    expect(focused()?.textContent).toMatch(/^Útskýrðu af hverju sameindarlögun H₂O er beygð/);
    fireEvent.change(view.getByRole('textbox'), { target: { value: 'Stöku pörin ýta.' } });
    fireEvent.click(view.getByRole('button', { name: 'Áfram' }));
    expect(focused()?.getAttribute('role')).toBe('group');
    expect(focused()?.textContent).toMatch(/^Dæmi um útskýringu:/);

    next();
    expect(position(container)).toBe('4 af 30');
    expect(focused()?.textContent).toBe('NH₃');
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  });

  it('on a laptop moves the page only when what opened is off the screen', () => {
    width = 'desktop';
    // The revealed molecule, 200 px above the rest, is on screen too.
    boxTop = 300;
    const { view, count, next, check, pick } = start();
    count('2', '2');
    next();
    pick('Beygð');
    check();
    expect(isVerdict(focused())).toBe(true);
    expect(scrollBy).not.toHaveBeenCalled();
    expect(scrollTo).not.toHaveBeenCalled();
    // The repulsion animation is not behind a button.
    expect(view.queryByRole('button', { name: 'Hvers vegna þessi lögun?' })).toBeNull();
    expect(view.getByText('Hvers vegna þessi lögun?')).toBeTruthy();

    boxTop = -300;
    next();
    fireEvent.change(view.getByLabelText(/tengihornið/), { target: { value: '90' } });
    scrollBy.mockClear();
    check();
    expect(scrollBy).toHaveBeenCalledWith({ top: -308, behavior: 'smooth' });
  });
});

describe('Stig 3', () => {
  it('after Athuga focuses the verdict, and Næsta focuses the next question', () => {
    const { container } = render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
    const view = within(container);
    fireEvent.click(view.getAllByRole('radio')[0]);
    fireEvent.click(view.getByRole('button', { name: 'Athuga' }));
    expect(isVerdict(focused())).toBe(true);

    clock += 150;
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(position(container)).toBe('1 af 16');

    clock += 400;
    fireEvent.click(view.getByRole('button', { name: 'Næsta' }));
    expect(position(container)).toBe('2 af 16');
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  });

  it('on a phone the reference tables start closed behind their headings', () => {
    const { container } = render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
    const view = within(container);
    for (const name of [/Tafla um svigrúmablöndun/, /Skautun/]) {
      expect(view.getByRole('button', { name }).getAttribute('aria-expanded')).toBe('false');
    }
  });

  it('the result opens at the top, with the level named and focused', () => {
    const onComplete = vi.fn();
    const { container } = render(<Level3 onComplete={onComplete} onBack={vi.fn()} />);
    const view = within(container);
    for (let q = 0; q < 16; q++) {
      fireEvent.click(view.getAllByRole('radio')[0]);
      fireEvent.click(view.getByRole('button', { name: 'Athuga' }));
      clock += 500;
      scrollTo.mockClear();
      fireEvent.click(view.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
    }
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('Stig 3: Svigrúmablöndun og skautun');
  });
});
