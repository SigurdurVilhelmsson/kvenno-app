import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY, PIN_QUERY, revealOnDesktop } from '@shared/utils';

import App from '../App';
import { ChainBuilder } from '../components/ChainBuilder';
import { ExploreScreen } from '../components/ExploreScreen';
import { UnderstandScreen } from '../components/UnderstandScreen';
import { problemsForSet } from '../data/problems';

/**
 * Where the page lands, and where focus goes, after the student acts.
 *
 * On a phone every tap in this game changes something away from the finger: a
 * pool card lands in the chain above the pool, the worked solution grows below
 * the fold, `Næsta` swaps the statement in at the top.
 *
 * The game scrolls through the shared helpers in `@shared/utils`, and these
 * tests hold:
 *
 * - on a desktop window, exactly what the game's old helper did, at any width
 *   (`revealOnDesktop`): the same trigger and the same landing, and nothing
 *   moves when the change is already on screen;
 * - on a phone, the loops the vertical-scroll pass fitted to one screen: the
 *   chain pinned under the bar while the student picks from the pool, so a
 *   new card no longer jumps the page up to it, the prediction's question
 *   with `Sjá hvað gerist`, and the step that broke the chain shown together
 *   with the repairs and their `Athuga`;
 * - focus, at every width: never on `<body>` after a tap, on the verdict after
 *   a commit and never on the button that follows it, on the new problem after
 *   `Næsta`, on the section's name when a section opens, on the next card not
 *   yet done back on the menu;
 * - a button that appears where the last one was ignores a press within
 *   400 ms, so a double tap cannot skip the feedback or answer unread.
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

/** Rects by a test on the element, first match wins; anything else sits on screen at 200–300. */
let rules: [(el: Element) => boolean, DOMRect][] = [];
let phone = false;
let portrait = false;
let clock = 1000;
const scrollBy = vi.fn();
const scrollTo = vi.fn();

beforeEach(() => {
  rules = [];
  phone = false;
  portrait = false;
  clock = 1000;
  scrollBy.mockClear();
  scrollTo.mockClear();
  localStorage.clear();
  window.scrollBy = scrollBy as unknown as typeof window.scrollBy;
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
  window.matchMedia = vi.fn((query: string) => ({
    matches: (query === PHONE_QUERY && phone) || (query === PIN_QUERY && portrait),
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
  // Frames run at once, so a reveal or a focus move can be read synchronously.
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    cb(0);
    return 0;
  });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    for (const [test, r] of rules) if (test(this)) return r;
    return box(200, 300);
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const focused = () => document.activeElement as HTMLElement | null;
/** Half a second on, past the 400 ms guard on a button that has just appeared. */
const later = () => {
  clock += 500;
};
/** Only the timers: `performance.now` stays the test's own clock, for the guard. */
const fakeTimers = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const openCard = (id: string) =>
  fireEvent.click(document.querySelector<HTMLElement>(`[data-phase-card="${id}"]`)!);
const tapCard = (labelPart: string) =>
  fireEvent.click(
    screen.getAllByRole('button').find((b) => b.getAttribute('aria-label')?.includes(labelPart))!
  );

/** A sticky site header covering the top 56 px, as the shared Header is. */
function stickyHeader(position = 'sticky') {
  const header = document.createElement('header');
  header.style.position = position;
  document.body.appendChild(header);
  rules.push([(el) => el === header, box(0, HEADER)]);
}

function renderSet(set: 'aefa' | 'beita', predict = set === 'aefa') {
  return render(
    <ChainBuilder
      title={set === 'aefa' ? '2. Keðjur í tveimur skrefum' : '3. Lengri keðjur með efnajöfnum'}
      problems={problemsForSet(set)}
      predictBeforeSolving={predict}
      onComplete={() => {}}
      onBack={() => {}}
    />
  );
}

const pick = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));
const checked = (name: string) =>
  screen.getByRole('radio', { name }).getAttribute('aria-checked') === 'true';
/** The verdict panels on screen: the chain's, or the repair's once it is checked. */
const verdicts = () => screen.getAllByRole('group', { name: 'Niðurstaða' });

/** The first card of A1 and B1, turned so grams cancel: 5,00 g Mg → mól Mg. */
function gramsToMoles() {
  tapCard(': 24,31 g Mg');
  press('Snúa við hlutfalli númer 1');
}

/** Skip to the end of the worked solution and let it settle into its outcome. */
function toOutcome() {
  later();
  press('Sýna öll skrefin strax');
  act(() => {
    vi.advanceTimersByTime(700);
  });
}

/** A1 solved and settled, its verdict on screen. */
function solveA1() {
  gramsToMoles();
  tapCard('atóm Mg');
  press('Athuga');
  toOutcome();
}

/** B1 with its first card upside down, run through to the repair question. */
function correctionOnB1() {
  tapCard(': 24,31 g Mg');
  press('Athuga');
  toOutcome();
}

/** Kanna's three suggestions, each done once. */
function tryAllThree() {
  tapCard(': 24,31 g Mg');
  press('Snúa við hlutfalli númer 1');
  press('Hreinsa keðjuna');
  tapCard(': 40,30 g MgO');
  tapCard(': 24,31 g Mg');
}

describe('revealOnDesktop: what the old helper did, on a desktop window', () => {
  function el(top: number, bottom: number) {
    const e = document.createElement('div');
    document.body.appendChild(e);
    rules.unshift([(x) => x === e, box(top, bottom)]);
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

  it('leaves a tall box alone while its start is in the upper half of the screen', () => {
    revealOnDesktop(el(150, 1500));
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('reveals through to a second element', () => {
    revealOnDesktop(el(600, 700), el(710, 800));
    expect(scrollBy).toHaveBeenCalledWith({ top: 800 - VIEW + 12, behavior: 'smooth' });
  });

  it('ignores a header that has scrolled away with the page', () => {
    document.body.innerHTML = '';
    rules = [];
    stickyHeader('static');
    revealOnDesktop(el(10, 90));
    expect(scrollBy).not.toHaveBeenCalled();
  });
});

describe('a desktop window keeps what the game did before', () => {
  it('scrolls a new chain card into view when it lands above the screen', () => {
    rules.push([(el) => el.hasAttribute('data-slot'), box(-400, -300)]);
    renderSet('aefa');
    tapCard(': 24,31 g Mg');

    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy.mock.calls[0][0].top).toBeLessThan(0);
  });

  it('does not scroll when the new card is on screen, or when a card is flipped or removed', () => {
    renderSet('aefa');
    tapCard(': 24,31 g Mg');
    press('Snúa við hlutfalli númer 1');
    press('Fjarlægja hlutfall númer 1');

    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('follows the worked solution down as each step appears, then its outcome', () => {
    fakeTimers();
    renderSet('beita');
    tapCard(': 24,31 g Mg');
    rules.push([(el) => el.tagName === 'LI' || el.hasAttribute('data-outcome'), box(1200, 1300)]);

    press('Athuga');
    scrollBy.mockClear();
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    // Step 1 was revealed.
    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy.mock.calls[0][0].top).toBeGreaterThan(0);

    act(() => {
      vi.advanceTimersByTime(700);
    });
    // One step, which cancels nothing: the verdict and the repair question
    // appear and are revealed.
    expect(screen.getByText('Hvað þarf að laga?')).toBeTruthy();
    expect(scrollBy).toHaveBeenCalledTimes(2);
  });

  it('scrolls the hint into view when it opens below the screen, and leaves it open', () => {
    rules.push([(el) => el.hasAttribute('data-chain-hint'), box(760, 840)]);
    renderSet('aefa');
    press('Vísbending');

    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy.mock.calls[0][0].top).toBe(840 - VIEW + 12);
    // An open hint has no button: it stays for the rest of the problem, and
    // focus is on it, since the button pressed has gone.
    expect(screen.queryByRole('button', { name: 'Vísbending' })).toBeNull();
    expect(focused()?.hasAttribute('data-chain-hint')).toBe(true);

    tapCard(': 24,31 g Mg');
    press('Hreinsa keðjuna');
    expect(document.querySelector('[data-chain-hint]')).not.toBeNull();
  });

  it('reveals the new card and the unit it produced together in Kanna', () => {
    rules.push([(el) => el.hasAttribute('data-slot'), box(-400, -300)]);
    render(<ExploreScreen onComplete={() => {}} onBack={() => {}} />);
    tapCard(': 40,30 g MgO');

    expect(scrollBy).toHaveBeenCalledTimes(1);
  });
});

describe('a new problem and a new screen', () => {
  it('starts the next problem at the top of the page, with focus on the problem', () => {
    fakeTimers();
    renderSet('aefa', false);
    solveA1();
    later();

    Object.defineProperty(window, 'scrollY', { value: 900, configurable: true });
    scrollBy.mockClear();
    press('Næsta');

    expect(screen.getByText('2/4')).toBeTruthy();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    // …and the return to the board does not then scroll away from the statement.
    expect(scrollBy).not.toHaveBeenCalled();
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
    expect(focused()?.textContent).toContain('25,0 mL af etanóli');
  });

  it('opens each section at the top of the page, with focus on its name', () => {
    render(<App />);
    openCard('kanna');

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('Kanna');
  });

  it('opens part 2 with focus on its name, the first problem under it', () => {
    render(<App />);
    openCard('aefa');

    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('2. Keðjur í tveimur skrefum');
    expect(document.querySelector('[data-item-start]')?.textContent).toContain('magnesíumborða');
  });

  it('goes from Kanna to part 1 on Áfram, and from part 1 to Flæðiritið', () => {
    render(<App />);
    openCard('kanna');
    tryAllThree();
    later();
    scrollTo.mockClear();
    press('Áfram');

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()?.textContent).toBe('1. Hlutfall sem brot');

    press('Áfram');
    expect(focused()?.textContent).toBe('Flæðiritið');
  });

  it('back on the menu, focuses the next card not yet done', () => {
    render(<App />);
    openCard('kanna');
    press('← Til baka');
    // Kanna was left unfinished, so it is still the next one.
    expect(focused()?.getAttribute('data-phase-card')).toBe('kanna');

    openCard('kanna');
    tryAllThree();
    later();
    press('Áfram');
    press('← Til baka');
    expect(focused()?.getAttribute('data-phase-card')).toBe('skilja');
  });

  it('opens the result alone, with focus on its heading, and runs the set again from its top', () => {
    fakeTimers();
    const onComplete = vi.fn();
    render(
      <ChainBuilder
        title="2. Keðjur í tveimur skrefum"
        problems={problemsForSet('aefa').slice(0, 1)}
        predictBeforeSolving={false}
        onComplete={onComplete}
        onBack={() => {}}
      />
    );
    solveA1();
    later();
    press('Sjá niðurstöður');

    // The set is recorded as the result opens; there is no button to finish it.
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[data-result]')?.textContent).toBe('Lokið');
    expect(screen.queryByRole('button', { name: '← Til baka' })).toBeNull();
    expect(focused()?.tagName).toBe('H1');
    expect(focused()?.textContent).toBe('2. Keðjur í tveimur skrefum');

    // A double tap on "Sjá niðurstöður" must not leave the result.
    press('Æfa aftur');
    expect(document.querySelector('[data-result]')).not.toBeNull();
    later();
    press('Æfa aftur');
    expect(screen.getByText('1/1')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Fjarlægja hlutfall númer 1' })).toBeNull();
    expect(focused()?.hasAttribute('data-item-start')).toBe(true);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('focus after each tap, at every width', () => {
  it('moves to the prediction after "Athuga", then to the worked solution, never to a button', () => {
    renderSet('aefa');
    gramsToMoles();
    press('Athuga');
    expect(focused()?.getAttribute('role')).toBe('group');
    expect(focused()?.textContent).toContain('Hvaða eining stendur eftir');

    later();
    pick('mól Mg');
    // A pick is not a commit: nothing moves until "Sjá hvað gerist".
    expect(focused()?.getAttribute('role')).toBe('group');
    press('Sjá hvað gerist');
    expect(focused()?.tagName).toBe('OL');
  });

  it('ignores a prediction tapped within 400 ms of "Athuga", the second tap of a double tap', () => {
    renderSet('aefa');
    gramsToMoles();
    press('Athuga');
    pick('mól Mg');
    expect(checked('mól Mg')).toBe(false);

    later();
    pick('mól Mg');
    expect(checked('mól Mg')).toBe(true);
  });

  it('moves to the worked solution, the verdict, the repair’s verdict, then back to the chain', () => {
    fakeTimers();
    renderSet('beita');
    tapCard(': 24,31 g Mg');
    press('Athuga');
    expect(focused()?.tagName).toBe('OL');
    later();
    press('Sýna öll skrefin strax');
    expect(focused()?.tagName).toBe('OL');
    act(() => {
      vi.advanceTimersByTime(700);
    });
    expect(focused()).toBe(verdicts()[0]);
    expect(focused()?.textContent).toContain('Rangt');

    later();
    pick('Snúa hlutfallinu við');
    press('Athuga');
    expect(verdicts()).toHaveLength(1);
    expect(focused()).toBe(verdicts()[0]);
    expect(focused()?.textContent).toContain('Rétt!');

    // "Áfram" stands where "Athuga" did and ignores the second tap of a double tap.
    press('Áfram');
    expect(screen.queryByText('Keðjan þín')).toBeNull();
    later();
    press('Áfram');
    expect(focused()?.textContent).toBe('Keðjan þín');
  });

  it('ignores the board for 400 ms after "Áfram", so a double tap cannot run the repaired chain unread', () => {
    // On a portrait phone "Athuga" is pinned at the foot of the screen, under
    // where the repair's "Áfram" was.
    phone = true;
    portrait = true;
    fakeTimers();
    renderSet('beita');
    correctionOnB1();
    later();
    pick('Snúa hlutfallinu við');
    press('Athuga');
    later();
    press('Áfram');

    press('Athuga');
    press('Hreinsa keðjuna');
    expect(screen.getByText('Keðjan þín')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Fjarlægja hlutfall númer 1' })).toBeTruthy();

    later();
    press('Hreinsa keðjuna');
    expect(screen.queryByRole('button', { name: 'Fjarlægja hlutfall númer 1' })).toBeNull();
  });

  it('does not guard the board a set opens on', () => {
    renderSet('beita');
    tapCard(': 24,31 g Mg');
    expect(screen.getByRole('button', { name: 'Fjarlægja hlutfall númer 1' })).toBeTruthy();
  });

  it('returns to the question after "Reyna aftur", and guards it against a double tap', () => {
    fakeTimers();
    renderSet('beita');
    correctionOnB1();
    later();
    pick('Fjarlægja hlutfallið');
    press('Athuga');
    expect(focused()?.textContent).toContain('Rangt');

    // "Reyna aftur" stands where "Athuga" did.
    press('Reyna aftur');
    expect(checked('Fjarlægja hlutfallið')).toBe(true);
    later();
    press('Reyna aftur');

    expect(checked('Fjarlægja hlutfallið')).toBe(false);
    expect(focused()?.textContent).toBe('Hvað þarf að laga?');
  });

  it('moves to the verdict when the chain works, and guards "Næsta"', () => {
    fakeTimers();
    renderSet('aefa', false);
    solveA1();
    expect(focused()).toBe(verdicts()[0]);
    expect(focused()?.textContent).toContain('Rétt!');
    expect(focused()?.textContent).toContain('Keðjan gengur upp');

    press('Næsta');
    expect(screen.getByText('1/4')).toBeTruthy();
  });

  it('keeps focus in the chain when the pressed button goes', () => {
    renderSet('aefa');
    tapCard(': 24,31 g Mg');
    screen.getByRole('button', { name: 'Fjarlægja hlutfall númer 1' }).focus();
    press('Fjarlægja hlutfall númer 1');
    expect(focused()?.textContent).toBe('Keðjan þín');

    tapCard(': 24,31 g Mg');
    screen.getByRole('button', { name: 'Hreinsa keðjuna' }).focus();
    press('Hreinsa keðjuna');
    expect(focused()?.textContent).toBe('Keðjan þín');
  });

  it('keeps focus in Kanna’s chain when a card is taken out', () => {
    render(<ExploreScreen onComplete={() => {}} onBack={() => {}} />);
    tapCard(': 24,31 g Mg');
    screen.getByRole('button', { name: 'Fjarlægja hlutfall númer 1' }).focus();
    press('Fjarlægja hlutfall númer 1');
    expect(focused()?.textContent).toBe('Keðjan');
  });

  it('ignores Kanna’s "Áfram" within 400 ms of appearing, under the card that earned it', () => {
    const onComplete = vi.fn();
    render(<ExploreScreen onComplete={onComplete} onBack={() => {}} />);
    tryAllThree();
    press('Áfram');
    expect(onComplete).not.toHaveBeenCalled();

    later();
    press('Áfram');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('makes each part 1 lesson a group, so turning its ratio keeps focus inside it', () => {
    render(<UnderstandScreen onComplete={() => {}} onBack={() => {}} />);
    const group = screen.getByRole('group', { name: 'Mólmassi' });
    expect(group.querySelector('button')?.textContent).toContain('Snúa hlutfallinu við');
  });
});

describe('on a phone', () => {
  beforeEach(() => {
    phone = true;
    stickyHeader();
  });

  /** The row of buttons under the repair question, by the one button it holds. */
  const repairRow = (label: string) => (el: Element) =>
    el.parentElement?.hasAttribute('data-outcome') === true &&
    el.tagName === 'DIV' &&
    el.textContent === label;
  const failedStep = (el: Element) =>
    el.tagName === 'LI' && (el.textContent ?? '').startsWith('Skref 1');

  it('does not jump the page to a new card while the chain is pinned under the header', () => {
    portrait = true;
    renderSet('beita');
    expect(document.querySelector('[data-pinned-top]'), 'the chain did not pin').not.toBeNull();
    rules.unshift([(el) => el.hasAttribute('data-slot'), box(-400, -300)]);
    tapCard(': 24,31 g Mg');

    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('puts the actions after the pool on a portrait phone, where they pin', () => {
    portrait = true;
    renderSet('beita');
    const pool = screen.getByText('Hlutföll í boði');
    const check = screen.getByRole('button', { name: 'Athuga' });
    expect(pool.compareDocumentPosition(check) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(check.closest('[data-pinned-bottom]')).not.toBeNull();
  });

  it('keeps the actions with the chain on a phone on its side, where nothing pins', () => {
    renderSet('beita');
    const pool = screen.getByText('Hlutföll í boði');
    const check = screen.getByRole('button', { name: 'Athuga' });
    expect(pool.compareDocumentPosition(check) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    expect(document.querySelector('[data-pinned-top],[data-pinned-bottom]')).toBeNull();
  });

  it('brings the chain in with the least move where it is not pinned', () => {
    renderSet('beita');
    rules.unshift([(el) => el.className.includes('phone:overflow-x-auto'), box(-400, -300)]);
    tapCard(': 24,31 g Mg');

    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy.mock.calls[0][0].top).toBe(-400 - HEADER - 8);
  });

  it('shows the prediction’s question together with "Sjá hvað gerist"', () => {
    renderSet('aefa');
    gramsToMoles();
    // The panel and the button at its foot, below the screen.
    rules.unshift(
      [
        (el) => el.getAttribute('role') === 'group' && el.textContent?.startsWith('Spá') === true,
        box(800, 1100),
      ],
      [(el) => el.tagName === 'DIV' && el.textContent === 'Sjá hvað gerist', box(1040, 1090)]
    );
    scrollBy.mockClear();
    press('Athuga');

    expect(scrollBy).toHaveBeenCalledWith({ top: 1090 - (VIEW - 8), behavior: 'smooth' });
  });

  it('shows the step that broke the chain together with the repairs and their "Athuga"', () => {
    fakeTimers();
    renderSet('beita');
    tapCard(': 24,31 g Mg');
    // The failed step (after "Byrjun") and the row under the repairs, below the screen.
    rules.unshift([failedStep, box(900, 1000)], [repairRow('Athuga'), box(1150, 1200)]);
    press('Athuga');
    later();
    press('Sýna öll skrefin strax');
    scrollBy.mockClear();
    act(() => {
      vi.advanceTimersByTime(700);
    });

    // The whole span, failed step through the row, lands on screen, the row's
    // foot 8 px above the bottom edge.
    expect(scrollBy).toHaveBeenCalledWith({ top: 1200 - (VIEW - 8), behavior: 'smooth' });
  });

  it('shows the repair’s verdict together with the button that follows it', () => {
    fakeTimers();
    renderSet('beita');
    correctionOnB1();
    later();
    pick('Snúa hlutfallinu við');
    // Once checked: the failed step, and the row with "Áfram" below the screen.
    rules.unshift([failedStep, box(700, 800)], [repairRow('Áfram'), box(1250, 1300)]);
    scrollBy.mockClear();
    press('Athuga');

    expect(scrollBy).toHaveBeenCalledWith({ top: 1300 - (VIEW - 8), behavior: 'smooth' });
  });
});
