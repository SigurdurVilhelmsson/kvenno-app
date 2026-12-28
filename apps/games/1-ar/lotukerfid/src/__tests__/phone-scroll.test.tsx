// @vitest-environment jsdom
/**
 * Where the screen lands, where focus goes, and what the table shows, as a
 * student plays on a phone.
 *
 * The game's own helper (`utils/phoneScroll.ts`) is gone: it scrolls through
 * the shared helpers in `@shared/utils` now (`reveal.ts`, `armed.ts`), and these
 * tests hold it to them.
 *
 * - The table: whatever it points at — the highlighted cells, the correct one,
 *   the one just tapped — is brought into its sideways-scrolling box, their
 *   joint extent centred when it fits, else the primary cell. That was the old
 *   `revealScrollLeft`, and is now `revealInline(…, { inline: 'center' })`.
 * - On a phone the swipe hint goes once the student has swiped the table, the
 *   empty seventh period is a thin placeholder strip, and the legend starts
 *   closed behind a button.
 * - A screen swap focuses the screen's heading, a new question focuses the
 *   question (the answer field, on a typed one), and `Athuga` focuses the
 *   verdict, never "Næsta", which ignores a press within 400 ms of appearing.
 * - A new question is brought on screen from its question down to `Athuga`,
 *   and a verdict with its buttons, at every width: on a laptop the table
 *   stands beside them and a long verdict can end under the window.
 * - In one column the table stands between the question and the options; a
 *   typed question keeps its field and `Athuga` above the table. On a laptop
 *   and on a phone on its side the table has a column of its own.
 *
 * jsdom has no layout, so boxes are stubbed.
 */
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY, WIDE_QUERY } from '@shared/utils';

import App from '../App';
import { Level1 } from '../components/Level1';
import { Level2, generateQuestions as level2Questions, optionsTwoUp } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { PeriodicTable } from '../components/PeriodicTable';
import { ELEMENTS } from '../data/elements';
import { PHONE_ON_SIDE_QUERY } from '../utils/tableLayout';

/** `side` is a phone on its side; `tablet` is anything between a phone and a laptop. */
type Layout = 'phone' | 'side' | 'tablet' | 'laptop';
let layout: Layout = 'phone';
let clock = 1000;
/** Where every box outside the table is, as far as the game can tell. */
let top = -300;
const scrollBy = vi.fn();
const scrollTo = vi.fn();

let frames = new Map<number, FrameRequestCallback>();
let lastFrame = 0;
/** Runs the animation frames asked for so far: where the game reveals and focuses after a commit. */
function frame() {
  const due = [...frames.values()];
  frames = new Map();
  act(() => due.forEach((cb) => cb(0)));
}

function press(el: Element) {
  fireEvent.click(el);
  frame();
}

const focused = () => document.activeElement as HTMLElement | null;

/** A cell's box: 46 px wide, 48 px apart, 6 px in from the box, less the box's scroll. */
function cellLeft(el: Element): number | null {
  const symbol = el.getAttribute('aria-label')?.match(/\(([A-Z][a-z]?)\)/)?.[1];
  const element = ELEMENTS.find((e) => e.symbol === symbol);
  const box = el.closest<HTMLElement>('.overflow-x-auto');
  if (!element || !box) return null;
  return 6 + (element.group - 1) * 48 - box.scrollLeft;
}

beforeEach(() => {
  localStorage.clear();
  layout = 'phone';
  clock = 1000;
  top = -300;
  scrollBy.mockClear();
  scrollTo.mockClear();
  window.scrollBy = scrollBy as unknown as typeof window.scrollBy;
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
  window.matchMedia = vi.fn((query: string) => ({
    matches:
      (query === PHONE_QUERY && (layout === 'phone' || layout === 'side')) ||
      (query === PHONE_ON_SIDE_QUERY && layout === 'side') ||
      (query === WIDE_QUERY && layout === 'laptop'),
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
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const left = this.classList.contains('element-cell') ? cellLeft(this) : null;
    const box = this.classList.contains('overflow-x-auto');
    const r =
      left !== null
        ? { top: 300, height: 46, left, width: 46 }
        : box
          ? { top: 300, height: 330, left: 0, width: 316 }
          : { top, height: 100, left: 0, width: 100 };
    return {
      ...r,
      bottom: r.top + r.height,
      right: r.left + r.width,
      x: r.left,
      y: r.top,
      toJSON: () => ({}),
    } as DOMRect;
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('the table', () => {
  /**
   * A table whose box scrolls sideways, as it does below md: 316 px of view
   * over 18 columns. Rendered first with nothing highlighted, so the box can be
   * given its size before the table points at anything.
   */
  function table(Table: typeof PeriodicTable = PeriodicTable) {
    const view = render(<Table interactive={false} />);
    const box = view.container.querySelector<HTMLElement>('.overflow-x-auto')!;
    box.style.overflowX = 'auto';
    let left = 0;
    Object.defineProperty(box, 'scrollLeft', {
      get: () => left,
      set: (v: number) => (left = v),
      configurable: true,
    });
    Object.defineProperty(box, 'scrollWidth', { value: 6 + 18 * 48 + 4, configurable: true });
    Object.defineProperty(box, 'clientWidth', { value: 316, configurable: true });
    const boxScroll = vi.fn(({ left: to }: ScrollToOptions) => (left = to ?? left));
    box.scrollTo = boxScroll as unknown as typeof box.scrollTo;
    const point = (symbols: string[], extra: Partial<Parameters<typeof PeriodicTable>[0]> = {}) =>
      view.rerender(
        <Table interactive={false} highlightedElements={new Set(symbols)} {...extra} />
      );
    return { view, box, boxScroll, point };
  }

  it('centres an off-screen cell it points at', () => {
    const { boxScroll, point } = table();
    point(['Kr']);
    // Kr is group 18: 6 + 17·48 = 822..868. Centred in 316 px it would be 845 - 158 = 687,
    // past the box's end, so the box stops at its end, 874 - 316 = 558.
    expect(boxScroll).toHaveBeenCalledWith({ left: 558, behavior: 'smooth' });
  });

  it('shows cells in one period together when they fit', () => {
    const { box, boxScroll, point } = table();
    point(['N', 'S', 'Ge']);
    expect(boxScroll).toHaveBeenCalledTimes(1);
    // Groups 14–16: 630..772, centred → 701 - 158 = 543.
    expect(box.scrollLeft).toBe(543);
  });

  it('keeps the answer cell in view when the one picked is too far from it', () => {
    const { box, point } = table();
    point([], { answerElement: 'Ni', selectedElement: 'H' });
    // Ni (group 10) and H (group 1) do not fit together: Ni is centred.
    expect(box.scrollLeft).toBe(6 + 9 * 48 + 23 - 158);
  });

  it('leaves the box alone when everything is in view, and starts a new question at the left', () => {
    const { box, boxScroll, point } = table();
    point(['H', 'Li']);
    expect(boxScroll).not.toHaveBeenCalled();
    box.scrollLeft = 200;
    point([]);
    expect(box.scrollLeft).toBe(0);
  });

  it('never scrolls a box that does not overflow (md and up)', () => {
    const { box, boxScroll, point } = table();
    Object.defineProperty(box, 'scrollWidth', { value: 316, configurable: true });
    point(['Kr']);
    expect(boxScroll).not.toHaveBeenCalled();
  });

  it('drops the swipe hint on a phone once the student has swiped, from the next question on', async () => {
    // The flag is page-wide, so this test gets a table module of its own.
    vi.resetModules();
    const { PeriodicTable: Fresh } = await import('../components/PeriodicTable');
    const { view, box, point } = table(Fresh);
    const hint = () => view.getByText(/Strjúktu til hliðar/);
    expect(hint().classList.contains('phone:hidden')).toBe(false);
    // The table's own reveal is not a swipe.
    fireEvent.scroll(box);
    point(['Kr']);
    expect(hint().classList.contains('phone:hidden')).toBe(false);
    // A scroll under the student's finger is — but the hint stays until the
    // table points at something new, so nothing moves under the finger.
    fireEvent.touchStart(box);
    fireEvent.scroll(box);
    fireEvent.touchEnd(box);
    expect(hint().classList.contains('phone:hidden')).toBe(false);
    point(['He']);
    expect(hint().classList.contains('phone:hidden')).toBe(true);
    // Later tables on the page start without it.
    cleanup();
    render(<Fresh />);
    expect(
      within(document.body)
        .getByText(/Strjúktu/)
        .classList.contains('phone:hidden')
    ).toBe(true);
  });

  it('keeps the empty seventh period as a placeholder strip on a phone', () => {
    const { view } = table();
    const strips = view.container.querySelectorAll('.phone\\:h-3');
    expect(strips).toHaveLength(18);
    // 7 periods × 18 cells plus the group numbers, as before.
    expect(view.getByRole('group', { name: 'Lotukerfið' }).children).toHaveLength(18 + 7 * 18);
  });

  it('puts the legend behind a closed button on a phone, and shows it everywhere else', () => {
    const { view } = table();
    const button = view.getByRole('button', { name: 'Tegundir frumefna' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(view.getByText('Alkalímálmar').closest('[hidden]')).not.toBeNull();
    fireEvent.click(button);
    expect(view.getByText('Alkalímálmar').closest('[hidden]')).toBeNull();

    cleanup();
    layout = 'laptop';
    const desk = render(<PeriodicTable />);
    expect(desk.queryByRole('button', { name: 'Tegundir frumefna' })).toBeNull();
    expect(desk.getByText('Alkalímálmar').closest('[hidden]')).toBeNull();
  });
});

/** `b` comes after `a` in the document. */
function follows(a: Node, b: Node) {
  expect(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
}

describe('2. Þekkja frumefni', () => {
  function toPlay() {
    const view = render(<Level1 onBack={vi.fn()} onComplete={vi.fn()} />);
    fireEvent.click(view.getByRole('button', { name: 'Byrja' }));
    return view;
  }
  type View = ReturnType<typeof toPlay>;

  /** Picks the first thing the question offers: an option, or the cell for vetni. */
  function pick(view: View) {
    const option = view.queryAllByRole('radio')[0];
    fireEvent.click(option ?? view.getAllByRole('button', { name: /\(H\), sætistala 1,/ })[0]);
  }

  /** Reads the question for half a second, picks, and presses Athuga. */
  function answer(view: View) {
    clock += 500;
    pick(view);
    press(view.getByRole('button', { name: 'Athuga' }));
  }

  /** Half a second later, on to the next question or to the result. */
  function next(view: View) {
    clock += 500;
    press(view.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
  }

  it('opens the questions at the top, with the level heading focused', () => {
    toPlay();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('2. Þekkja frumefni');
  });

  it.each(['phone', 'tablet', 'laptop'] as const)(
    'on a %s the first question comes on screen down to Athuga, and focus stays on the heading',
    (width) => {
      layout = width;
      // Every box ends at 700, under a window 640 tall: a bar and a question on two lines.
      top = 600;
      toPlay();
      frame();
      expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
      expect(scrollBy).toHaveBeenCalledTimes(1);
      expect(scrollBy).toHaveBeenCalledWith({ top: 68, behavior: 'smooth' });
      expect(focused()?.tagName).toBe('H1');
    }
  );

  it('Athuga focuses the verdict, and Næsta drops a press within 400 ms', () => {
    const view = toPlay();
    const question = view.container.querySelector('[data-item-start]')!.textContent;
    answer(view);
    const feedback = focused();
    expect(feedback?.getAttribute('role')).toBe('group');
    expect(feedback?.getAttribute('aria-label')).toBe('Niðurstaða');
    expect(feedback?.querySelector('.feedback-panel')).not.toBeNull();
    // Athuga is gone, not relabelled, and Næsta is outside the verdict.
    expect(view.queryByRole('button', { name: 'Athuga' })).toBeNull();
    const nextButton = view.getByRole('button', { name: 'Næsta' });
    expect(feedback?.contains(nextButton)).toBe(false);

    clock += 150;
    fireEvent.click(nextButton);
    expect(view.getByText('1/10')).toBeTruthy();

    clock += 400;
    scrollBy.mockClear();
    press(view.getByRole('button', { name: 'Næsta' }));
    expect(view.getByText('2/10')).toBeTruthy();
    // The new question's card was above the screen: it comes back under its top.
    expect(scrollBy).toHaveBeenCalledWith({ top: -308, behavior: 'smooth' });
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
    expect(focused()?.textContent).not.toBe(question);
  });

  it('ignores Athuga within 400 ms of Næsta', () => {
    // The second tap of a double tap on Næsta lands where Athuga now stands.
    const view = toPlay();
    answer(view);
    next(view);
    pick(view);
    fireEvent.click(view.getByRole('button', { name: 'Athuga' }));
    expect(view.container.querySelector('.feedback-panel')).toBeNull();
    clock += 400;
    press(view.getByRole('button', { name: 'Athuga' }));
    expect(view.container.querySelector('.feedback-panel')).not.toBeNull();
    expect(view.getByText('2/10')).toBeTruthy();
  });

  /** Picks an option that is not the answer, or the cell for vetni, wrong for every element but one. */
  function pickWrong(view: View) {
    const radios = view.queryAllByRole('radio');
    if (radios.length === 0) return pick(view);
    const question = view.container.querySelector('#lotukerfid-question')!.textContent!;
    const symbol = question.match(/táknið (\S+)\?/)![1];
    const name = ELEMENTS.find((e) => e.symbol === symbol)!.name;
    fireEvent.click(radios.find((radio) => radio.textContent !== name)!);
  }

  it('Reyna aftur returns focus to what was answered on, and Athuga waits 400 ms', () => {
    const view = toPlay();
    // A run has both kinds of question: seven answered on the table, three from options. The
    // whole run is played, so neither kind is left to the order the questions happen to come in.
    const seen = { table: 0, options: 0 };
    for (let i = 0; i < 10; i++) {
      const onTable = view.queryAllByRole('radio').length === 0;
      clock += 500;
      pickWrong(view);
      press(view.getByRole('button', { name: 'Athuga' }));
      const retry = view.queryByRole('button', { name: 'Reyna aftur' });
      if (retry) {
        seen[onTable ? 'table' : 'options'] += 1;
        clock += 500;
        press(retry);
        expect(view.container.querySelector('.feedback-panel')).toBeNull();
        // The table's card, or the group of options itself, which the question names.
        if (onTable) expect(focused()?.hasAttribute('data-table-card')).toBe(true);
        else expect(focused()?.getAttribute('role')).toBe('radiogroup');
        // A double tap on Reyna aftur would check the same answer and spend the second try.
        pickWrong(view);
        fireEvent.click(view.getByRole('button', { name: 'Athuga' }));
        expect(view.container.querySelector('.feedback-panel')).toBeNull();
        clock += 400;
        press(view.getByRole('button', { name: 'Athuga' }));
        expect(view.container.querySelector('.feedback-panel')).not.toBeNull();
      }
      next(view);
    }
    // Vetni is the one element its own cell is right for.
    expect(seen.table).toBeGreaterThanOrEqual(6);
    expect(seen.options).toBe(3);
  });

  it('opening the hint focuses the hint, not <body>', () => {
    const view = toPlay();
    press(view.getByRole('button', { name: 'Vísbending' }));
    expect(focused()?.textContent?.startsWith('Vísbending:')).toBe(true);
    expect(view.queryByRole('button', { name: 'Vísbending' })).toBeNull();
    expect(view.getByRole('button', { name: 'Athuga' })).toBeTruthy();
  });

  it('keeps an opened hint through the verdict and a second try, and nothing in the question changes at Athuga', () => {
    const view = toPlay();
    const prompt = () => view.container.querySelector('[data-item-start]')!;
    for (let i = 0; i < 10; i++) {
      press(view.getByRole('button', { name: 'Vísbending' }));
      const before = prompt().textContent;
      expect(before).toContain('Vísbending:');
      answer(view);
      // What disappears at Athuga moves everything under it, on a phone under a thumb.
      expect(prompt().textContent).toBe(before);
      const retry = view.queryByRole('button', { name: 'Reyna aftur' });
      if (!retry) {
        next(view);
        continue;
      }
      const onTable = view.queryAllByRole('radio').length === 0;
      clock += 500;
      press(retry);
      expect(prompt().textContent).toBe(before);
      // The hint did not open anew: focus is on what is answered on, not on the hint.
      if (onTable) expect(focused()?.hasAttribute('data-table-card')).toBe(true);
      else expect(focused()?.getAttribute('role')).toBe('radiogroup');
      // Opened once, the button does not come back for this question.
      expect(view.queryByRole('button', { name: 'Vísbending' })).toBeNull();
      return;
    }
    throw new Error('ten first tries and none wrong');
  });

  it('the result opens at its heading and is recorded as it opens', () => {
    const onComplete = vi.fn();
    const view = render(<Level1 onBack={vi.fn()} onComplete={onComplete} />);
    fireEvent.click(view.getByRole('button', { name: 'Byrja' }));
    for (let i = 0; i < 10; i++) {
      answer(view);
      expect(onComplete).not.toHaveBeenCalled();
      next(view);
    }
    // No button finishes the level: the count is reported with the screen.
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][1]).toBe(10);
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('2. Þekkja frumefni');
    expect(view.container.querySelector('[data-result]')?.textContent).toMatch(/^\d+ af 10 rétt$/);
  });

  it.each(['tablet', 'laptop'] as const)(
    'on a %s too, a verdict that ends under the window is brought up with its buttons',
    (width) => {
      layout = width;
      const view = toPlay();
      // The first question's own reveal, a frame after it arrives.
      frame();
      expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
      scrollBy.mockClear();
      // Every box ends at 700, under a window 640 tall: up by 60 and the 8 px margin.
      top = 600;
      answer(view);
      expect(scrollBy).toHaveBeenCalledTimes(1);
      expect(scrollBy).toHaveBeenCalledWith({ top: 68, behavior: 'smooth' });
      expect(focused()?.getAttribute('role')).toBe('group');
    }
  );

  it('on a phone a pick brings Athuga on screen where it was below the fold, and moves nothing else', () => {
    for (const [width, moves] of [
      ['phone', true],
      ['tablet', false],
      ['laptop', false],
    ] as const) {
      layout = width;
      const view = toPlay();
      frame();
      scrollBy.mockClear();
      // Every box ends at 700, under a window 640 tall.
      top = 600;
      pick(view);
      frame();
      if (moves) expect(scrollBy).toHaveBeenCalledWith({ top: 68, behavior: 'smooth' });
      else expect(scrollBy).not.toHaveBeenCalled();
      // Where the button shows, a pick moves nothing.
      scrollBy.mockClear();
      top = 100;
      cleanup();
      const again = toPlay();
      frame();
      scrollBy.mockClear();
      pick(again);
      frame();
      expect(scrollBy, width).not.toHaveBeenCalled();
      cleanup();
    }
  });

  it('prints the element card under the verdict in one column, and not beside the table', () => {
    for (const [width, shown] of [
      ['phone', true],
      ['tablet', true],
      ['laptop', false],
      ['side', false],
    ] as const) {
      layout = width;
      const view = toPlay();
      answer(view);
      const retry = view.queryByRole('button', { name: 'Reyna aftur' });
      if (retry) {
        clock += 500;
        press(retry);
        answer(view);
      }
      // The answer is out, whichever way it went.
      expect(!!view.queryByText(/^Meðalatómmassi:/), width).toBe(shown);
      cleanup();
    }
  });

  it('shows a name-by-symbol question no table in one column, and a nameless one beside it', () => {
    for (const width of ['phone', 'laptop'] as const) {
      layout = width;
      const view = toPlay();
      for (let i = 0; i < 10 && view.queryAllByRole('radio').length === 0; i++) {
        answer(view);
        next(view);
      }
      expect(view.queryAllByRole('radio')).toHaveLength(4);
      const grid = view.queryByRole('group', { name: 'Lotukerfið' });
      if (width === 'phone') {
        expect(grid).toBeNull();
      } else {
        // The element's name is the question, so no cell says it.
        const names = within(grid!)
          .getAllByRole('button')
          .map((b) => b.getAttribute('aria-label')!);
        expect(names).toHaveLength(ELEMENTS.length);
        expect(names.every((n) => /^[A-Z][a-z]?, sætistala \d+/.test(n))).toBe(true);
      }
      cleanup();
    }
  });
});

describe('3. Flokkar og lotubundnir eiginleikar', () => {
  function toPlay() {
    const view = render(<Level2 onBack={vi.fn()} onComplete={vi.fn()} />);
    fireEvent.click(view.getByRole('button', { name: 'Byrja' }));
    return view;
  }
  type View = ReturnType<typeof toPlay>;
  const options = (view: View) => view.getByRole('radiogroup');
  const actions = (view: View) => view.container.querySelector('[data-practice-actions]')!;

  it('in one column puts the table between the question and the options', () => {
    const view = toPlay();
    const grid = view.getByRole('group', { name: 'Lotukerfið' });
    follows(view.container.querySelector('[data-item-start]')!, grid);
    follows(grid, options(view));
    follows(options(view), actions(view));
  });

  it.each(['laptop', 'side'] as const)(
    'on a %s gives the table a column of its own, beside the question and the action row',
    (width) => {
      layout = width;
      const view = toPlay();
      const card = view.container.querySelector<HTMLElement>('[data-table-card]')!;
      follows(view.container.querySelector('[data-item-start]')!, options(view));
      follows(options(view), actions(view));
      follows(actions(view), card);
      expect(card.parentElement!.className).toContain('grid-cols-');
      // On a laptop the table stays on screen while a long verdict moves the page.
      expect(card.className.includes('sticky')).toBe(width === 'laptop');
    }
  );

  it('after Athuga focuses the verdict; Næsta focuses the next question', () => {
    const view = toPlay();
    clock += 500;
    fireEvent.click(view.getAllByRole('radio')[0]);
    press(view.getByRole('button', { name: 'Athuga' }));
    expect(focused()?.getAttribute('role')).toBe('group');
    clock += 500;
    press(view.getByRole('button', { name: 'Næsta' }));
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
  });

  it('sets only short options two to a row on a phone', () => {
    const twoUp = new Set<string>();
    for (let run = 0; run < 100; run++) {
      for (const q of level2Questions()) {
        if (optionsTwoUp(q.options)) twoUp.add(q.type);
        // A group sentence is never squeezed into half a 320 px card.
        if (q.type === 'group-property') expect(optionsTwoUp(q.options)).toBe(false);
      }
    }
    expect([...twoUp].sort()).toEqual(['classify', 'order-by-mass', 'trend']);
    expect(optionsTwoUp(['Brennisteinn (S)', 'Súrefni (O)'])).toBe(true);
    expect(optionsTwoUp(['Þau eru öll jarðalkalímálmar'])).toBe(false);
  });
});

describe('1. Atómbygging', () => {
  function toPlay() {
    const view = render(<Level3 onBack={vi.fn()} onComplete={vi.fn()} />);
    fireEvent.click(view.getByRole('button', { name: 'Byrja' }));
    return view;
  }
  const field = (view: ReturnType<typeof toPlay>) =>
    view.container.querySelector<HTMLInputElement>('#lotukerfid-answer');

  it('keeps focus in the answer field on a typed question, and on the question otherwise', () => {
    const view = toPlay();
    let typed = 0;
    let table = 0;
    for (let i = 0; i < 12; i++) {
      clock += 500;
      const input = field(view);
      if (input) {
        typed++;
        expect(focused()).toBe(input);
        fireEvent.change(input, { target: { value: '1' } });
      } else {
        table++;
        if (i > 0) expect(focused()?.textContent).toMatch(/^Hvaða frumefni hefur/);
        fireEvent.click(view.getAllByRole('button', { name: /\(H\), sætistala 1,/ })[0]);
      }
      press(view.getByRole('button', { name: 'Athuga' }));
      // Athuga is gone, not relabelled; focus is on the verdict.
      expect(view.queryByRole('button', { name: 'Athuga' })).toBeNull();
      expect(focused()?.getAttribute('role')).toBe('group');
      clock += 500;
      press(view.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
    }
    expect(typed).toBe(10);
    expect(table).toBe(2);
    expect(focused()?.textContent).toBe('1. Atómbygging');
  });

  it('in one column keeps the field and Athuga above the table on a typed question', () => {
    const view = toPlay();
    for (let i = 0; i < 12; i++) {
      clock += 500;
      const input = field(view);
      const grid = view.getByRole('group', { name: 'Lotukerfið' });
      const row = view.container.querySelector('[data-practice-actions]')!;
      if (input) {
        follows(input, row);
        follows(row, grid);
        fireEvent.change(input, { target: { value: '1' } });
      } else {
        // The table is what is answered on: it stands above the action row.
        follows(grid, row);
        fireEvent.click(view.getAllByRole('button', { name: /\(H\), sætistala 1,/ })[0]);
      }
      press(view.getByRole('button', { name: 'Athuga' }));
      clock += 500;
      press(view.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
    }
  });

  it('Reyna aftur opens the field again, returns focus to it, and Enter waits 400 ms', () => {
    const view = toPlay();
    for (let i = 0; i < 12; i++) {
      clock += 500;
      const input = field(view);
      if (input) fireEvent.change(input, { target: { value: '1' } });
      else fireEvent.click(view.getAllByRole('button', { name: /\(H\), sætistala 1,/ })[0]);
      press(view.getByRole('button', { name: 'Athuga' }));
      const retry = view.queryByRole('button', { name: 'Reyna aftur' });
      if (input && retry) {
        expect(input.readOnly).toBe(true);
        clock += 500;
        press(retry);
        expect(focused()).toBe(field(view));
        expect(field(view)!.readOnly).toBe(false);
        expect(field(view)!.value).toBe('1');
        // A second Enter on Reyna aftur lands in the field, with the same answer
        // in it: it is dropped, or it would spend the second try.
        fireEvent.keyDown(field(view)!, { key: 'Enter' });
        expect(view.container.querySelector('.feedback-panel')).toBeNull();
        clock += 400;
        fireEvent.keyDown(field(view)!, { key: 'Enter' });
        expect(view.container.querySelector('.feedback-panel')).not.toBeNull();
        return;
      }
      clock += 500;
      press(view.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
    }
    throw new Error('no typed question answered wrong');
  });
});

describe('the menu', () => {
  it('opens a level at its top, and on return focuses the first level not yet done', () => {
    localStorage.setItem(
      'lotukerfidProgress',
      JSON.stringify({ level1Completed: true, level2Completed: false, level3Completed: true })
    );
    const view = render(<App />);
    fireEvent.click(view.getByRole('button', { name: /1\. Atómbygging/ }));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.textContent).toBe('1. Atómbygging');
    fireEvent.click(view.getByRole('button', { name: /Til baka/ }));
    expect(focused()?.getAttribute('data-level-card')).toBe('2');
  });

  it('goes to the parts in the order they are taught, not in the order of the code', () => {
    // The screen of part 1, Atómbygging, is `level3` in the code and in saved progress.
    localStorage.setItem('lotukerfidProgress', JSON.stringify({ atomCompleted: true }));
    const view = render(<App />);
    fireEvent.click(view.getByRole('button', { name: /2\. Þekkja frumefni/ }));
    fireEvent.click(view.getByRole('button', { name: /Til baka/ }));
    expect(focused()?.getAttribute('data-level-card')).toBe('3');
  });

  it('opens a level at its top on a laptop too', () => {
    // The menu is taller than a laptop window: a level opened from its last
    // card would otherwise start with its bar above the window.
    layout = 'laptop';
    const view = render(<App />);
    fireEvent.click(view.getByRole('button', { name: /1\. Atómbygging/ }));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
  });

  it('focuses part 1 once all are done', () => {
    localStorage.setItem(
      'lotukerfidProgress',
      JSON.stringify({ level1Completed: true, level2Completed: true, level3Completed: true })
    );
    const view = render(<App />);
    fireEvent.click(view.getByRole('button', { name: /3\. Flokkar/ }));
    fireEvent.click(view.getByRole('button', { name: /Til baka/ }));
    expect(focused()?.getAttribute('data-level-card')).toBe('3');
  });
});
