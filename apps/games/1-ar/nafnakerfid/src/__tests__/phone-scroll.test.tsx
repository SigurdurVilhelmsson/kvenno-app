// @vitest-environment jsdom
/**
 * Where the screen lands, and where focus goes, as the student moves through the game.
 *
 * The sections are built on the shared frame (`PracticeFrame`, `PracticeActions`), which has
 * its own tests. These hold what this game adds around it:
 *
 * - A screen swap starts the new screen at the top of the page, at every width, and focuses
 *   its heading; back on the menu, the first level not yet done is focused.
 * - `Áfram` on a rule page brings the new rule back when its top went above the viewport and
 *   focuses it. A rule chip keeps focus on itself.
 * - After `Athuga`, focus moves to the verdict, not to Næsta, so a second Enter lands on
 *   nothing; and Næsta ignores a press within 400 ms of appearing, so a second tap cannot
 *   skip the verdict either.
 * - A tap on the verdict in its first 400 ms (the second half of a double tap on `Athuga`,
 *   once the page has moved to show the verdict) is dropped, so 'Af hverju?' stays open.
 * - Part 2: a wrong type keeps the step, and `Reyna aftur` returns focus to the types; the
 *   name field does not take focus by itself; an opened hint takes focus and stays; Enter
 *   in the field is dropped within 400 ms of `Reyna aftur`.
 * - Part 3: a part pressed moves, and focus goes to the part that took its place; the spent
 *   tray is hidden on a phone, and `Reyna aftur` brings it back with the name as it was built.
 *
 * jsdom has no layout, so every box is stubbed: each element's top is `top`.
 */
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY } from '@shared/utils';

import App from '../App';
import { Level1, quizQuestions, shortOptions } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { warmupQuestions } from '../data/rules';

/** Animation frames wait in a queue until `frame()` runs the ones already asked for. */
let frames = new Map<number, FrameRequestCallback>();
let lastFrame = 0;
function frame() {
  const due = [...frames.values()];
  frames = new Map();
  act(() => due.forEach((cb) => cb(0)));
}

/** A click, then the frame in which the game reveals and focuses what it opened. */
function press(el: Element) {
  fireEvent.click(el);
  frame();
}

let top = -300;
let phone = true;
let clock = 1000;
const scrollBy = vi.fn();
const scrollTo = vi.fn();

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
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const focused = () => document.activeElement as HTMLElement | null;

/** Past the 400 ms Næsta guard. */
function later() {
  clock += 500;
}

describe('screen swaps', () => {
  it.each([
    ['a phone', true],
    ['a desktop', false],
  ])('on %s a level opens at the top of the page, with focus on its heading', (_, isPhone) => {
    phone = isPhone;
    const view = within(render(<App />).container);
    press(view.getByRole('button', { name: /Grunnreglur/ }));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.textContent).toBe('1. Grunnreglur');
  });

  it('back on the menu with nothing done, the opening is focused', () => {
    const view = within(render(<App />).container);
    press(view.getByRole('button', { name: /Byggja nöfn/ }));
    press(view.getByRole('button', { name: /Til baka/ }));
    expect(focused()?.getAttribute('data-level-card')).toBe('pusl');
  });

  it.each([
    ['the opening', { puslCompleted: true, level1Completed: false }, 'level1'],
    ['part 1 without the opening', { level1Completed: true }, 'level2'],
  ])('back on the menu after %s, the first level not yet done is focused', (_, done, card) => {
    localStorage.setItem('nafnakerfidProgress', JSON.stringify(done));
    const view = within(render(<App />).container);
    press(view.getByRole('button', { name: /Byggja nöfn/ }));
    press(view.getByRole('button', { name: /Til baka/ }));
    expect(focused()?.getAttribute('data-level-card')).toBe(card);
  });

  it('back on the menu with every level done, focus lands on the first level, not on the page', () => {
    localStorage.setItem(
      'nafnakerfidProgress',
      JSON.stringify({
        level1Completed: true,
        level1Score: 100,
        level2Completed: true,
        level2Score: 120,
        level3Completed: true,
        level3Score: 80,
        totalGamesPlayed: 3,
      })
    );
    const view = within(render(<App />).container);
    press(view.getByRole('button', { name: /Byggja nöfn/ }));
    press(view.getByRole('button', { name: /Til baka/ }));
    expect(focused()?.getAttribute('data-level-card')).toBe('level1');
  });

  it('the questions open at the top after the rules, with the heading focused', () => {
    const view = within(render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />).container);
    fireEvent.click(view.getByRole('button', { name: /^4\./ }));
    scrollTo.mockClear();
    press(view.getByRole('button', { name: 'Byrja' }));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.textContent).toBe('1. Grunnreglur');
  });
});

describe('1. Grunnreglur', () => {
  it.each([
    ['a phone', true],
    ['a desktop', false],
  ])('on %s, "Áfram" brings the new rule back where it went above the screen', (_, isPhone) => {
    phone = isPhone;
    const view = within(render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />).container);
    press(view.getByRole('button', { name: 'Áfram' }));
    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy.mock.calls[0][0].top).toBeLessThan(0);
    expect(focused()?.textContent).toBe('Málmar með breytilega hleðslu');
  });

  it('nothing moves when the new rule is already in view', () => {
    top = 40;
    const view = within(render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />).container);
    press(view.getByRole('button', { name: 'Áfram' }));
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('a rule chip keeps focus on itself', () => {
    const view = within(render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />).container);
    const chip = view.getByRole('button', { name: /^3\./ });
    chip.focus();
    press(chip);
    expect(focused()).toBe(chip);
    expect(chip.getAttribute('aria-current')).toBe('step');
    expect(view.getByRole('heading', { level: 2 }).textContent).toBe('Fjölatóma jónir');
  });

  function toQuestions() {
    const view = within(render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />).container);
    fireEvent.click(view.getByRole('button', { name: /^4\./ }));
    press(view.getByRole('button', { name: 'Byrja' }));
    later();
    return view;
  }

  it('an element: Athuga moves focus to the verdict, there is no second try, and Næsta ignores an early press', () => {
    const view = toQuestions();
    const [first, second] = warmupQuestions;
    expect(view.getByText(first.symbol)).toBeTruthy();
    // The wrong one of the two.
    press(view.getByRole('radio', { name: first.isMetal ? /^Málmleysingi/ : /^Málmur/ }));
    press(view.getByRole('button', { name: 'Athuga' }));
    const verdict = view.getByRole('group', { name: 'Niðurstaða' });
    expect(focused()).toBe(verdict);
    expect(verdict.textContent).toContain('Rangt');
    expect(view.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();

    press(view.getByRole('button', { name: 'Næsta' }));
    expect(view.getByText(first.symbol)).toBeTruthy();
    later();
    press(view.getByRole('button', { name: 'Næsta' }));
    expect(view.getByText(second.symbol)).toBeTruthy();
    // The new element is the item start, and focus goes there.
    expect(focused()?.textContent).toContain(second.name);
  });

  function toRules() {
    const view = toQuestions();
    for (const element of warmupQuestions) {
      press(view.getByRole('radio', { name: element.isMetal ? /^Málmur/ : /^Málmleysingi/ }));
      press(view.getByRole('button', { name: 'Athuga' }));
      later();
      press(view.getByRole('button', { name: 'Næsta' }));
      later();
    }
    return view;
  }

  /** A wrong option of the first rule question. */
  const wrongOption = () => {
    const { options, correctIndex } = quizQuestions[0];
    return options[(correctIndex + 1) % options.length];
  };

  it.each([
    ['a phone', true],
    ['a desktop', false],
  ])('a rule question on %s: Athuga moves focus to the verdict group', (_, isPhone) => {
    phone = isPhone;
    const view = toRules();
    press(view.getByRole('radio', { name: wrongOption() }));
    press(view.getByRole('button', { name: 'Athuga' }));
    const group = focused();
    expect(group?.getAttribute('role')).toBe('group');
    expect(group?.querySelector('.feedback-panel')).not.toBeNull();
  });

  it('"Reyna aftur" clears the pick and returns focus to the options', () => {
    const view = toRules();
    press(view.getByRole('radio', { name: wrongOption() }));
    press(view.getByRole('button', { name: 'Athuga' }));
    later();
    press(view.getByRole('button', { name: 'Reyna aftur' }));
    expect(view.queryAllByRole('radio', { checked: true })).toHaveLength(0);
    expect(focused()?.getAttribute('role')).toBe('radiogroup');
  });

  it('Næsta ignores an early press and then brings the next question', () => {
    const view = toRules();
    const { options, correctIndex } = quizQuestions[0];
    press(view.getByRole('radio', { name: options[correctIndex] }));
    press(view.getByRole('button', { name: 'Athuga' }));
    press(view.getByRole('button', { name: 'Næsta' }));
    expect(view.getByText(quizQuestions[0].question)).toBeTruthy();
    later();
    press(view.getByRole('button', { name: 'Næsta' }));
    expect(view.getByText(quizQuestions[1].question)).toBeTruthy();
    expect(focused()?.textContent).toContain(quizQuestions[1].question);
  });

  it("a tap on 'Af hverju?' in the verdict's first 400 ms is dropped, not folded shut", () => {
    const view = toRules();
    press(view.getByRole('radio', { name: wrongOption() }));
    press(view.getByRole('button', { name: 'Athuga' }));
    const why = view.getByRole('button', { name: /Af hverju/ });
    press(why);
    expect(why.getAttribute('aria-expanded')).toBe('true');
    later();
    press(why);
    expect(why.getAttribute('aria-expanded')).toBe('false');
  });

  it('only short options sit two to a row on a phone', () => {
    expect(shortOptions(['-íð (klóríð)', '-at (klórat)'])).toBe(true);
    expect(shortOptions(['Magnesíumoxíð', 'Magnesíum(II)oxíð'])).toBe(false);
    expect(quizQuestions.filter((q) => shortOptions(q.options)).map((q) => q.id)).toEqual([
      1, 5, 6,
    ]);
  });
});

describe('2. Frá formúlu til nafns', () => {
  const render2 = () => within(render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />).container);

  /** KBr: the right type, then the worked step, to the name field. */
  function toName(view: ReturnType<typeof render2>) {
    press(view.getByRole('radio', { name: /^Einfalt jónaefni/ }));
    press(view.getByRole('button', { name: 'Athuga' }));
    later();
    press(view.getByRole('button', { name: 'Áfram' }));
    later();
  }

  it('a wrong type keeps the step: focus on the verdict, then back on the types', () => {
    const view = render2();
    press(view.getByRole('radio', { name: /^Sameindaefni/ }));
    press(view.getByRole('button', { name: 'Athuga' }));
    expect(focused()).toBe(view.getByRole('group', { name: 'Niðurstaða' }));
    // The step must be right before the next opens: no way past it.
    expect(view.queryByRole('button', { name: 'Næsta' })).toBeNull();
    expect(view.queryByRole('button', { name: 'Áfram' })).toBeNull();

    // An early press of what stands where Athuga was is dropped.
    press(view.getByRole('button', { name: 'Reyna aftur' }));
    expect(view.queryByRole('group', { name: 'Niðurstaða' })).not.toBeNull();
    later();
    press(view.getByRole('button', { name: 'Reyna aftur' }));
    expect(view.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(view.queryAllByRole('radio', { checked: true })).toHaveLength(0);
    expect(focused()?.getAttribute('role')).toBe('radiogroup');
  });

  it('each step opens with focus on its formula, and the name field does not take it', () => {
    const view = render2();
    press(view.getByRole('radio', { name: /^Einfalt jónaefni/ }));
    press(view.getByRole('button', { name: 'Athuga' }));
    expect(focused()?.textContent).toContain('Skref 2 af 3');
    expect(focused()?.textContent).toContain('KBr');
    later();
    press(view.getByRole('button', { name: 'Áfram' }));
    expect(focused()?.textContent).toContain('Skref 3 af 3');
    expect(focused()).not.toBe(view.getByRole('textbox'));
  });

  it('after a wrong type and a second try, the name step still opens on its formula', () => {
    const view = render2();
    press(view.getByRole('radio', { name: /^Sameindaefni/ }));
    press(view.getByRole('button', { name: 'Athuga' }));
    later();
    press(view.getByRole('button', { name: 'Reyna aftur' }));
    later();
    toName(view);
    // Not the field: on a phone that would bring the keyboard up over the formula.
    expect(focused()).not.toBe(view.getByRole('textbox'));
    expect(focused()?.textContent).toContain('Skref 3 af 3');
  });

  it('the check moves focus to the verdict group, and Næsta ignores an early press', () => {
    const view = render2();
    toName(view);
    fireEvent.change(view.getByRole('textbox'), { target: { value: 'Kalíumbrómíð' } });
    press(view.getByRole('button', { name: 'Athuga' }));
    expect(focused()).toBe(view.getByRole('group', { name: 'Niðurstaða' }));
    press(view.getByRole('button', { name: 'Næsta' }));
    expect(view.getByText('KBr')).toBeTruthy();
    later();
    press(view.getByRole('button', { name: 'Næsta' }));
    expect(view.getByText('CaO')).toBeTruthy();
    expect(focused()?.textContent).toContain('Skref 1 af 3');
  });

  it('an opened hint takes focus, and stays through the verdict', () => {
    const view = render2();
    toName(view);
    press(view.getByRole('button', { name: 'Vísbending' }));
    const hint = view.getByRole('note');
    expect(hint.textContent).toMatch(/^Vísbending: K er kalíum/);
    expect(focused()).toBe(hint);
    expect(view.queryByRole('button', { name: 'Vísbending' })).toBeNull();

    fireEvent.change(view.getByRole('textbox'), { target: { value: 'Kalíumklóríð' } });
    press(view.getByRole('button', { name: 'Athuga' }));
    expect(view.getByRole('note')).toBe(hint);
    later();
    press(view.getByRole('button', { name: 'Reyna aftur' }));
    // Back in the field, not on the hint again.
    expect(view.getByRole('note')).toBe(hint);
    expect(focused()).toBe(view.getByRole('textbox'));
  });

  it('Enter in the field within 400 ms of "Reyna aftur" does not spend the second try', () => {
    const view = render2();
    toName(view);
    const field = () => view.getByRole('textbox');
    fireEvent.change(field(), { target: { value: 'Kalíumklóríð' } });
    press(view.getByRole('button', { name: 'Athuga' }));
    later();
    press(view.getByRole('button', { name: 'Reyna aftur' }));
    // The second Enter of a double press lands in the field, which has focus.
    fireEvent.keyDown(field(), { key: 'Enter' });
    frame();
    expect(view.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    later();
    fireEvent.keyDown(field(), { key: 'Enter' });
    frame();
    expect(view.getByRole('group', { name: 'Niðurstaða' }).textContent).toContain('Rétt nafn:');
  });
});

describe('3. Byggja nöfn', () => {
  const render3 = () => within(render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />).container);
  const tray = (view: ReturnType<typeof render3>) =>
    view.getByRole('group', { name: 'Tiltækir partar:' });
  const formula = (view: ReturnType<typeof render3>) =>
    view.getByText('Hvað heitir efnið?').nextElementSibling?.textContent;

  it('"Athuga" never turns into "Næsta" in place, and focus moves to the verdict', () => {
    const view = render3();
    press(within(tray(view)).getAllByRole('button')[0]);
    const check = view.getByRole('button', { name: 'Athuga' });
    press(check);
    expect(check.isConnected).toBe(false);
    expect(view.getByRole('button', { name: 'Næsta' })).not.toBe(check);
    const group = focused();
    expect(group).toBe(view.getByRole('group', { name: 'Niðurstaða' }));
    expect(group?.querySelector('.feedback-panel')).not.toBeNull();
    // On a phone the spent tray gives its place to the verdict.
    expect(tray(view).parentElement?.className).toContain('phone:hidden');
  });

  it('"Næsta" ignores an early press, then brings the next formula and focuses it', () => {
    phone = false;
    const view = render3();
    press(within(tray(view)).getAllByRole('button')[0]);
    press(view.getByRole('button', { name: 'Athuga' }));
    const first = formula(view);
    press(view.getByRole('button', { name: 'Næsta' }));
    expect(formula(view)).toBe(first);
    later();
    press(view.getByRole('button', { name: 'Næsta' }));
    expect(formula(view)).not.toBe(first);
    expect(focused()?.textContent).toContain('Hvað heitir efnið?');
  });

  it("a tap on 'Af hverju?' in the verdict's first 400 ms is dropped, not folded shut", () => {
    const view = render3();
    press(within(tray(view)).getAllByRole('button')[0]);
    press(view.getByRole('button', { name: 'Athuga' }));
    const why = view.getByRole('button', { name: /Af hverju/ });
    press(why);
    expect(why.getAttribute('aria-expanded')).toBe('true');
    later();
    press(why);
    expect(why.getAttribute('aria-expanded')).toBe('false');
  });

  it('a part pressed hands focus to the part that took its place, never to the page', () => {
    const view = render3();
    const parts = () => within(tray(view)).getAllByRole('button');
    const dealt = parts().map((b) => b.textContent);
    parts()[1].focus();
    press(parts()[1]);
    // The tray closes up, and the part now in second place has focus.
    expect(parts().map((b) => b.textContent)).toEqual(dealt.filter((_, i) => i !== 1));
    expect(focused()).toBe(parts()[1]);

    // Taken back, it returns to its own place; with the name empty, focus is on the name.
    const build = view.getByRole('group', { name: 'Nafnið þitt:' });
    press(within(build).getByRole('button'));
    expect(parts().map((b) => b.textContent)).toEqual(dealt);
    expect(focused()).toBe(build);

    // Hreinsa returns the same parts in the same order, not a new deal.
    press(parts()[0]);
    press(parts()[0]);
    press(view.getByRole('button', { name: 'Hreinsa' }));
    expect(parts().map((b) => b.textContent)).toEqual(dealt);
    expect(focused()).toBe(parts()[0]);
  });

  it('"Reyna aftur" brings the tray back and focuses the name, kept as it was built', () => {
    const view = render3();
    // One part is never a whole name, so this answer is wrong.
    const part = within(tray(view)).getAllByRole('button')[0];
    const text = part.textContent;
    press(part);
    press(view.getByRole('button', { name: 'Athuga' }));
    later();
    press(view.getByRole('button', { name: 'Reyna aftur' }));
    expect(tray(view).parentElement?.className ?? '').not.toContain('phone:hidden');
    const build = view.getByRole('group', { name: 'Nafnið þitt:' });
    expect(focused()).toBe(build);
    expect(within(build).getByRole('button').textContent).toContain(text);
  });
});
