import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY, revealOnDesktop } from '@shared/utils';

import App from '../App';
import { AEFA_ITEMS } from '../components/aefaItems';
import { AefaScreen } from '../components/AefaScreen';
import { BeitaScreen } from '../components/BeitaScreen';
import { CompoundsPage } from '../components/CompoundsPage';
import { SkiljaScreen } from '../components/SkiljaScreen';
import { fillColumn, playCrucible } from './play';

/**
 * Where the page lands, and where focus goes, after the student acts.
 *
 * Several taps in this game change something away from the finger: `Áfram`
 * in part 1 adds a column to a table above the button — and from the third
 * column on, off the right-hand edge of a 360 px screen — `Athuga` opens a
 * verdict under the fields, and `Næsta` swaps in a new compound at the top of
 * a card the student has scrolled past.
 *
 * The game used to carry its own reveal helper (`src/utils/reveal.ts`). It now
 * scrolls through the shared helpers in `@shared/utils`, and these tests hold:
 *
 * - on a desktop window, exactly what the old helper did, at any width
 *   (`revealOnDesktop`): the same trigger and the same landing, and nothing
 *   moves when the change is already on screen;
 * - on a phone, the loops the vertical-scroll pass fitted to one screen;
 * - focus, at every width: never on `<body>` after a tap, on the feedback after
 *   a commit and never on the button that follows it, on the new step or
 *   problem after a Næsta, on the field to change after `Reyna aftur`, on the
 *   next phase not yet done back on the menu;
 * - the button that follows a commit ignores a press within 400 ms of
 *   appearing, so a double tap cannot skip the feedback, and one on
 *   `Reyna aftur` cannot check the same wrong numbers again.
 *
 * parts 2 and 3 share one frame (`PracticeFrame`): prompt, control, verdict,
 * action row. What holds for one holds for the other; each is tested on what
 * is its own.
 */

const HEADER = 56;
const VIEW = 740;

const box = (top: number, bottom: number) =>
  ({
    top,
    bottom,
    left: 0,
    right: 100,
    width: 100,
    height: bottom - top,
    x: 0,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

/** Rects by element; anything not listed sits on screen at 200–300. */
let rects = new Map<Element, DOMRect>();
let phone = false;
let clock = 1000;
const scrollBy = vi.fn();
const scrollTo = vi.fn();

beforeEach(() => {
  rects = new Map();
  phone = false;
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
  Object.defineProperty(window, 'innerHeight', { value: VIEW, configurable: true });
  Object.defineProperty(window, 'visualViewport', { value: undefined, configurable: true });
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  // Frames run at once, so a commit reveal can be read synchronously.
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    cb(0);
    return 0;
  });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return rects.get(this) ?? box(200, 300);
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const focused = () => document.activeElement as HTMLElement | null;
/** Half a second on, past the 400 ms guard on the button that follows a commit. */
const later = () => {
  clock += 500;
};

/** A sticky site header covering the top 56 px, as the shared Header is. */
function stickyHeader(position = 'sticky') {
  const header = document.createElement('header');
  header.style.position = position;
  document.body.appendChild(header);
  rects.set(header, box(0, HEADER));
}

/** The parts of the practice frame on screen. */
const promptBox = () => document.querySelector<HTMLElement>('[data-item-start]')!;
const frameBox = () => promptBox().parentElement!.parentElement!;
const actionsBox = () => frameBox().lastElementChild!.lastElementChild!;
const verdictGroup = () => screen.queryByRole('group', { name: 'Niðurstaða' });
const button = (name: string) => screen.getByRole('button', { name });

/**
 * Rects for elements that do not exist until the tap: the verdict, and the
 * prompt of the item or step that follows.
 */
function place(where: { verdict?: DOMRect; actions?: DOMRect; prompt?: DOMRect }) {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (where.verdict && this.getAttribute('aria-label') === 'Niðurstaða') return where.verdict;
    if (where.actions && this === actionsBox()) return where.actions;
    if (where.prompt && this.hasAttribute('data-item-start')) return where.prompt;
    return rects.get(this) ?? box(200, 300);
  });
}

describe('revealOnDesktop: what the old helper did, on a desktop window', () => {
  function el(top: number, bottom: number) {
    const e = document.createElement('div');
    document.body.appendChild(e);
    rects.set(e, box(top, bottom));
    return e;
  }

  beforeEach(() => stickyHeader());

  it('does not move a box that is already on screen', () => {
    revealOnDesktop(el(100, 300));
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('brings a box below the fold up by the least distance, plus a margin', () => {
    revealOnDesktop(el(900, 1000));
    expect(scrollBy).toHaveBeenCalledWith({ top: 1000 - VIEW + 12, behavior: 'smooth' });
  });

  it('counts a box under the sticky header as hidden and brings it down below it', () => {
    revealOnDesktop(el(20, 120));
    expect(scrollBy).toHaveBeenCalledWith({ top: 20 - HEADER - 12, behavior: 'smooth' });
  });

  it('shows the start of a box taller than the screen', () => {
    revealOnDesktop(el(900, 2000));
    expect(scrollBy).toHaveBeenCalledWith({ top: 900 - HEADER - 12, behavior: 'smooth' });
  });

  it('leaves a box taller than the screen alone while its start is in the upper half', () => {
    revealOnDesktop(el(120, 2000));
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('reveals from the top of one element through the bottom of another', () => {
    revealOnDesktop(el(300, 400), el(700, 800));
    expect(scrollBy).toHaveBeenCalledWith({ top: 800 - VIEW + 12, behavior: 'smooth' });
  });

  it('ignores a header that scrolls away with the page, as on a landscape phone', () => {
    document.body.innerHTML = '';
    stickyHeader('static');
    revealOnDesktop(el(10, 90));
    expect(scrollBy).not.toHaveBeenCalled();
  });
});

describe('the menu and the phases', () => {
  it('opens a phase at the top of the page, at any width, with its heading focused', () => {
    render(<App />);
    fireEvent.click(document.querySelector('[data-phase-card="beita"]')!);

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()).toBe(
      screen.getByRole('heading', { level: 1, name: '3. Sameindaformúla og bruni' })
    );
  });

  it('back on the menu, focuses the next phase not yet done', () => {
    render(<App />);
    fireEvent.click(document.querySelector('[data-phase-card="kanna"]')!);
    // Time passes between the presses, so no Áfram counts as the second tap of a double tap.
    vi.spyOn(performance, 'now').mockImplementation(() => (clock += 500));
    playCrucible(document.body);
    fireEvent.click(button('Áfram'));
    fireEvent.click(button('← Til baka'));

    expect(focused()?.getAttribute('data-phase-card')).toBe('skilja');
  });
});

describe('Kanna: the compounds', () => {
  const note = () => screen.getByText(/hlutann af massanum/).closest('[data-compound-note]')!;

  it('on a desktop window, brings the table and its sentence into view when they are below', () => {
    stickyHeader();
    render(<CompoundsPage onDone={() => {}} />);
    rects.set(screen.getByRole('table').parentElement!, box(900, 1100));
    rects.set(note(), box(1124, 1230));
    fireEvent.click(button('Etanól'));

    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy).toHaveBeenCalledWith({ top: 1230 - VIEW + 12, behavior: 'smooth' });
  });

  it('nothing moves when the table is already on screen, and focus goes to the sentence', () => {
    render(<CompoundsPage onDone={() => {}} />);
    fireEvent.click(button('Etanól'));

    expect(scrollBy).not.toHaveBeenCalled();
    expect(focused()).toBe(note());
    expect(focused()?.textContent).toMatch(/á flest atómin/);
  });

  it('on a phone, shows the list through the sentence, so the next compound needs no scroll', () => {
    phone = true;
    stickyHeader();
    render(<CompoundsPage onDone={() => {}} />);
    const chips = button('Etanól').parentElement!;
    const reading = screen.getByRole('table').parentElement!.parentElement!;
    rects.set(chips, box(300, 500));
    rects.set(reading, box(512, 800));
    fireEvent.click(button('Etanól'));

    // The list's top to the sentence's foot is 500 px; it fits the 684 px band.
    expect(scrollBy).toHaveBeenCalledWith({ top: 800 - (VIEW - 8), behavior: 'smooth' });
  });

  it('on a phone, falls back to the table and the sentence when the list does not fit too', () => {
    phone = true;
    stickyHeader();
    render(<CompoundsPage onDone={() => {}} />);
    const chips = button('Etanól').parentElement!;
    const table = screen.getByRole('table').parentElement!;
    rects.set(chips, box(100, 600));
    rects.set(table, box(612, 800));
    rects.set(table.parentElement!, box(612, 1000));
    fireEvent.click(button('Etanól'));

    expect(scrollBy).toHaveBeenCalledWith({ top: 1000 - (VIEW - 8), behavior: 'smooth' });
  });
});

describe('1. Frá massa að formúlu', () => {
  const next = () => button('Áfram');

  function sideways() {
    const scroller = screen.getByRole('table').parentElement!;
    scroller.style.overflowX = 'auto';
    let width = 294;
    Object.defineProperty(scroller, 'clientWidth', { value: 294, configurable: true });
    Object.defineProperty(scroller, 'scrollWidth', { get: () => width, configurable: true });
    const to = vi.fn();
    scroller.scrollTo = to as unknown as typeof scroller.scrollTo;
    rects.set(scroller, { ...box(200, 300), left: 0, right: 294 } as DOMRect);
    return {
      to,
      widen(w: number) {
        width = w;
        // The new last column ends at the table's right-hand edge.
        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
          this: Element
        ) {
          if (this === scroller.querySelector('thead th:last-child')) {
            return { ...box(200, 230), left: w - 80, right: w } as DOMRect;
          }
          return rects.get(this) ?? box(200, 300);
        });
      },
    };
  }

  it('`Áfram` scrolls a table wider than its box to the column just added', () => {
    render(<SkiljaScreen onComplete={() => {}} onBack={() => {}} />);
    const { to, widen } = sideways();

    later();
    fireEvent.click(next());
    expect(to, 'two columns fit, so nothing scrolls sideways').not.toHaveBeenCalled();

    widen(363);
    later();
    fireEvent.click(next());
    expect(to).toHaveBeenCalledWith({ left: 363 - 294, behavior: 'smooth' });
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
      'Frumefni',
      'Massi',
      'Mól',
      'Hlutfall',
    ]);
  });

  it('on a desktop window, the table is brought back when it has scrolled off the top', () => {
    stickyHeader();
    render(<SkiljaScreen onComplete={() => {}} onBack={() => {}} />);
    rects.set(screen.getByRole('table').parentElement!, box(-400, -300));
    later();
    fireEvent.click(next());

    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy.mock.calls[0][0].top).toBeLessThan(0);
  });

  it('on a phone, shows the new column down to the button', () => {
    phone = true;
    stickyHeader();
    render(<SkiljaScreen onComplete={() => {}} onBack={() => {}} />);
    rects.set(screen.getByRole('table').parentElement!, box(300, 420));
    rects.set(next().parentElement!, box(700, 750));
    later();
    fireEvent.click(next());

    expect(scrollBy).toHaveBeenCalledWith({ top: 750 - (VIEW - 8), behavior: 'smooth' });
  });

  it('moves focus to the line about the column just added, and keeps the lines before it', () => {
    render(<SkiljaScreen onComplete={() => {}} onBack={() => {}} />);
    later();
    fireEvent.click(next());
    expect(focused()?.textContent).toMatch(/^Mól: Deildu massanum með mólmassa/);
    expect(screen.getAllByRole('listitem').map((li) => li.textContent?.split(':')[0])).toEqual([
      'Massi',
      'Mól',
    ]);
  });

  it('ignores a second press within 400 ms, so a double tap opens one column', () => {
    render(<SkiljaScreen onComplete={() => {}} onBack={() => {}} />);
    later();
    fireEvent.click(next());
    fireEvent.click(next());
    expect(screen.getAllByRole('columnheader')).toHaveLength(3);
  });

  it('`Byrja` is a new button, which a double tap on the last `Áfram` cannot press', () => {
    const onComplete = vi.fn();
    render(<SkiljaScreen onComplete={onComplete} onBack={() => {}} />);
    for (let i = 0; i < 2; i++) {
      later();
      fireEvent.click(next());
    }
    later();
    const pressed = next();
    fireEvent.click(pressed);
    const onward = button('Byrja');
    expect(onward).not.toBe(pressed);
    fireEvent.click(onward);
    expect(onComplete).not.toHaveBeenCalled();
    later();
    fireEvent.click(onward);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('2. Reikna reynsluformúlu', () => {
  // The first compound: a table of two columns, the first of which must be
  // right before the second opens.
  const item = AEFA_ITEMS[0];
  const [first, second] = item.rows;
  const field = (element: string, column = 0) =>
    screen.getByLabelText(`${item.columns[column].label} fyrir ${element}`);
  const fill = (column: number, value?: string) => fillColumn(document.body, item, column, value);
  /** The first column right in every field but the second, and checked. */
  function oneWrong() {
    fill(0);
    fireEvent.change(field(second), { target: { value: '0' } });
    later();
    fireEvent.click(button('Athuga'));
  }

  it('on a desktop window, `Athuga` brings a verdict that lands below the fold into view', () => {
    stickyHeader();
    render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    fill(0, '0');
    // The verdict opens between the fields and the buttons, below the fold.
    place({ verdict: box(900, 1000), actions: box(1016, 1066) });
    later();
    fireEvent.click(button('Athuga'));

    expect(verdictGroup()).toBeTruthy();
    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy.mock.calls[0][0].top).toBeGreaterThan(0);
  });

  it('moves focus to the verdict after a wrong column, and `Reyna aftur` to the wrong field', () => {
    render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    oneWrong();

    expect(focused()).toBe(verdictGroup());
    expect(focused()?.textContent).toContain('Rangt');
    // A column that must be right has no Næsta to be focused, or pressed.
    expect(screen.queryByRole('button', { name: 'Næsta' })).toBeNull();

    later();
    fireEvent.click(button('Reyna aftur'));
    expect(verdictGroup()).toBeNull();
    expect(focused()).toBe(field(second));
  });

  it('a right column opens the next: nothing moves, and focus goes to the new step', () => {
    render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    fill(0);
    later();
    fireEvent.click(button('Athuga'));

    expect(scrollBy).not.toHaveBeenCalled();
    expect(focused()).toBe(promptBox());
    expect(focused()?.textContent).toContain('dálkur 2 af 2');
    expect(focused()?.textContent).toContain('Dálkurinn Massi í 1 móli er réttur.');
    expect(field(first, 1)).toBeTruthy();
  });

  it('on a desktop window, the new step is brought back when it has scrolled off the top', () => {
    stickyHeader();
    render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    fill(0);
    place({ prompt: box(-400, -300) });
    later();
    fireEvent.click(button('Athuga'));

    expect(screen.getByText(/dálkur 2 af 2/)).toBeTruthy();
    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy.mock.calls[0][0].top).toBeLessThan(0);
  });

  it('ignores `Reyna aftur` within 400 ms of it taking the place of `Athuga`', () => {
    render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    oneWrong();
    fireEvent.click(button('Reyna aftur'));
    expect(verdictGroup()).toBeTruthy();

    later();
    fireEvent.click(button('Reyna aftur'));
    expect(verdictGroup()).toBeNull();
  });

  it('a double tap on `Reyna aftur` does not check the same wrong numbers again', () => {
    render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    oneWrong();
    later();
    fireEvent.click(button('Reyna aftur'));
    // The second tap lands on Athuga, which is where `Reyna aftur` was.
    fireEvent.click(button('Athuga'));

    expect(verdictGroup()).toBeNull();
    expect(screen.queryByText(/^rétt:/)).toBeNull();
  });

  it('on the last column, ignores `Næsta` within 400 ms of it appearing', () => {
    render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    fill(0);
    later();
    fireEvent.click(button('Athuga'));
    fill(1);
    later();
    const athuga = button('Athuga');
    fireEvent.click(athuga);
    expect(focused()).toBe(verdictGroup());
    expect(focused()?.textContent).toContain('Rétt!');

    // Næsta is a new button, not Athuga relabelled.
    expect(button('Næsta')).not.toBe(athuga);
    fireEvent.click(button('Næsta'));
    expect(screen.getByLabelText('1 af 13')).toBeTruthy();

    later();
    fireEvent.click(button('Næsta'));
    expect(screen.getByLabelText('2 af 13')).toBeTruthy();
    expect(focused()).toBe(promptBox());
  });

  it('on a phone, `Athuga` shows the compound through the buttons when it fits', () => {
    phone = true;
    stickyHeader();
    render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    fill(0, '0');
    rects.set(promptBox(), box(120, 260));
    rects.set(actionsBox(), box(700, 750));
    later();
    fireEvent.click(button('Athuga'));

    expect(scrollBy).toHaveBeenCalledWith({ top: 750 - (VIEW - 8), behavior: 'smooth' });
  });

  it('on a phone, `Athuga` falls back to the verdict when the compound does not fit above it', () => {
    phone = true;
    stickyHeader();
    render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    fill(0, '0');
    rects.set(promptBox(), box(-200, -40));
    rects.set(promptBox().nextElementSibling ?? promptBox(), box(-200, -40));
    place({ verdict: box(420, 760), actions: box(772, 820) });
    later();
    fireEvent.click(button('Athuga'));

    // Verdict and action row: 400 px, on screen whole.
    expect(scrollBy).toHaveBeenCalledWith({ top: 820 - (VIEW - 8), behavior: 'smooth' });
  });

  it('Enter moves to the next field, and in the last one checks the column', () => {
    render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    fill(0, '0');
    const a = field(first);
    const b = field(second);
    expect(a.getAttribute('enterkeyhint')).toBe('next');
    expect(b.getAttribute('enterkeyhint')).toBe('done');

    fireEvent.keyDown(a, { key: 'Enter' });
    expect(focused()).toBe(b);
    expect(verdictGroup()).toBeNull();

    fireEvent.keyDown(b, { key: 'Enter' });
    expect(verdictGroup()).toBeTruthy();
  });

  it('Enter in the wrong field within 400 ms of `Reyna aftur` checks nothing', () => {
    render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    oneWrong();
    later();
    fireEvent.click(button('Reyna aftur'));
    expect(focused()).toBe(field(second));

    // The second Enter of a double press lands in the last field, on the same wrong number.
    fireEvent.keyDown(field(second), { key: 'Enter' });
    expect(verdictGroup()).toBeNull();

    later();
    fireEvent.keyDown(field(second), { key: 'Enter' });
    expect(verdictGroup()?.textContent).toContain('Rangt');
  });

  it('Enter does not check while a field is empty', () => {
    render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    fireEvent.change(field(first), { target: { value: '0' } });
    fireEvent.keyDown(field(second), { key: 'Enter' });
    expect(verdictGroup()).toBeNull();
  });
});

describe('3. Sameindaformúla og bruni', () => {
  /** Past the teaching page, onto the first problem. */
  function open() {
    render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
    later();
    fireEvent.click(button('Byrja'));
  }
  const answer = (value: string) => {
    fireEvent.change(screen.getByLabelText('n ='), { target: { value } });
    later();
    fireEvent.click(button('Athuga'));
  };

  it('opens on a teaching page; `Byrja` opens the first problem at the top, its heading focused', () => {
    render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
    expect(screen.queryByLabelText('n =')).toBeNull();
    // The second tap of a double tap on the menu card lands here: nothing happens.
    fireEvent.click(button('Byrja'));
    expect(screen.queryByLabelText('n =')).toBeNull();

    later();
    fireEvent.click(button('Byrja'));
    expect(screen.getByLabelText('n =')).toBeTruthy();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()).toBe(
      screen.getByRole('heading', { level: 1, name: '3. Sameindaformúla og bruni' })
    );
  });

  it('on a desktop window, `Athuga` brings the verdict into view, and `Næsta` the next problem', () => {
    stickyHeader();
    open();
    scrollBy.mockClear();
    fireEvent.change(screen.getByLabelText('n ='), { target: { value: '3' } });
    // The verdict opens under the field, below the fold.
    place({ verdict: box(900, 1000), actions: box(1016, 1064) });
    later();
    fireEvent.click(button('Athuga'));

    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy.mock.calls[0][0].top).toBeGreaterThan(0);

    // The next problem starts above the top once the student has scrolled down.
    place({ prompt: box(-400, -300) });
    later();
    fireEvent.click(button('Næsta'));

    expect(screen.getByLabelText('2 af 7')).toBeTruthy();
    expect(scrollBy).toHaveBeenCalledTimes(2);
    expect(scrollBy.mock.calls[1][0].top).toBeLessThan(0);
  });

  it('nothing moves when the verdict is already on screen', () => {
    open();
    scrollBy.mockClear();
    answer('2');
    later();
    fireEvent.click(button('Næsta'));

    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('focus goes to the feedback after `Athuga`, and to the new problem after `Næsta`', () => {
    open();
    answer('3');
    expect(focused()).toBe(verdictGroup());
    expect(focused()?.contains(button('Næsta'))).toBe(false);
    expect(focused()?.contains(button('Reyna aftur'))).toBe(false);

    later();
    fireEvent.click(button('Næsta'));
    expect(focused()).toBe(promptBox());
    expect(focused()?.textContent).toMatch(/Reynsluformúla efnisins er CH₂O/);
  });

  it('`Reyna aftur` returns focus to the field, and a double tap on it checks nothing', () => {
    open();
    answer('3');
    later();
    fireEvent.click(button('Reyna aftur'));
    expect(focused()).toBe(screen.getByLabelText('n ='));

    // The second tap lands on Athuga, with the wrong answer still in the field.
    fireEvent.click(button('Athuga'));
    expect(verdictGroup()).toBeNull();

    later();
    fireEvent.click(button('Athuga'));
    expect(verdictGroup()?.textContent).toContain('Sameindaformúlan er');
  });

  it('Enter in the field within 400 ms of `Reyna aftur` checks nothing', () => {
    open();
    answer('3');
    later();
    fireEvent.click(button('Reyna aftur'));
    const input = screen.getByLabelText('n =');

    // The second Enter of a double press lands in the field, on the same wrong answer.
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(verdictGroup()).toBeNull();

    later();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(verdictGroup()?.textContent).toContain('Sameindaformúlan er');
  });

  it('ignores `Næsta` within 400 ms of it appearing', () => {
    open();
    answer('3');
    fireEvent.click(button('Næsta'));
    expect(screen.getByLabelText('1 af 7')).toBeTruthy();
  });

  it('Enter in the field answers, as `Athuga` does', () => {
    open();
    const input = screen.getByLabelText('n =');
    expect(input.getAttribute('enterkeyhint')).toBe('done');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(verdictGroup()).toBeNull();

    fireEvent.change(input, { target: { value: '3' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(verdictGroup()?.textContent).toContain('Rangt');
  });

  it('on a phone, `Athuga` shows the most that fits, from the problem down to the buttons', () => {
    phone = true;
    stickyHeader();
    open();
    scrollBy.mockClear();
    fireEvent.change(screen.getByLabelText('n ='), { target: { value: '3' } });
    place({ prompt: box(170, 340), actions: box(760, 810) });
    later();
    fireEvent.click(button('Athuga'));

    expect(scrollBy).toHaveBeenCalledWith({ top: 810 - (VIEW - 8), behavior: 'smooth' });
  });
});
