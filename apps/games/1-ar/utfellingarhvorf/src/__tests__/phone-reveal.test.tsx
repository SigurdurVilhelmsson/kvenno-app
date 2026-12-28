import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PHONE_QUERY, revealOnDesktop } from '@shared/utils';

import App from '../App';
import { AefaScreen } from '../components/AefaScreen';
import { BeitaScreen } from '../components/BeitaScreen';
import { KannaBench } from '../components/KannaBench';
import { LADDER_STEPS, SkiljaLadder } from '../components/SkiljaLadder';
import { skiljaBar } from '../components/SkiljaScreen';
import { SOLUBILITY_RULES, optionText } from '../data/ions';
import { DRILL_ITEMS, SCENARIOS } from '../data/problems';
import { throughSheet } from './reglublad-play';

/**
 * Where the page lands, and where focus goes, after the student acts.
 *
 * Most taps in this game change something away from the finger: a bottle pair
 * relabels the beakers below the list of pairs, a pour puts the result under
 * the button, `Áfram` opens a rung above the button, `Athuga` opens a verdict
 * and swaps the row under it, and `Næsta` swaps in a new compound or scenario
 * at the top of a card the student has scrolled past.
 *
 * The game used to carry its own reveal helper (`src/utils/reveal.ts`). It now
 * scrolls through the shared helpers in `@shared/utils`, and these tests hold:
 *
 * - in Kanna and part 1 on a desktop window, exactly what the old helper did
 *   (`revealOnDesktop`): the same trigger and the same landing, and nothing
 *   moves when the change is already on screen;
 * - in the practice screens, at any width: after `Athuga` the action row with
 *   as much above it as fits, and after `Næsta` the new item's top;
 * - focus, at every width: never on `<body>` after a tap, on the verdict after
 *   `Athuga` and never on the button that follows it, on the answer to change
 *   after `Reyna aftur`, on the new compound, scenario or step after it opens,
 *   on the next phase not yet done back on the menu;
 * - a button that appears where the last one was ignores a press within
 *   400 ms, so a double tap cannot skip the feedback, answer unread, or spend
 *   the second try.
 *
 * A section screen carries no site header since 2026-12-22 (the `SectionBar`
 * scrolls with the page), so nothing covers the top of the screen there.
 */

const HEADER = 56;
const VIEW = 740;
/** The shared helpers' gap between a revealed span and the edge of the screen. */
const GAP = 8;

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

/**
 * Rects by element, or by a test on the element for one that does not exist
 * until the tap renders it. Anything not matched sits on screen at 200–300.
 */
let rects = new Map<Element, DOMRect>();
let rules: [(el: Element) => boolean, DOMRect][] = [];
let phone = false;
let clock = 1000;
const scrollBy = vi.fn();
const scrollTo = vi.fn();

beforeEach(() => {
  rects = new Map();
  rules = [];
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
    const set = rects.get(this);
    if (set) return set;
    for (const [test, r] of rules) if (test(this)) return r;
    return box(200, 300);
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const focused = () => document.activeElement as HTMLElement | null;
/** Half a second on, past the 400 ms guard on a button that has just appeared. */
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
    revealOnDesktop(el(150, 1500));
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('reveals from the top of one element through the bottom of another', () => {
    revealOnDesktop(el(600, 700), el(710, 800));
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
    fireEvent.click(screen.getByRole('button', { name: /3\. Nettójónajafnan/ }));

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()).toBe(screen.getByRole('heading', { name: '3. Nettójónajafnan' }));
  });

  it('back on the menu, focuses the next phase not yet done', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Kanna/ }));
    fireEvent.click(screen.getByRole('button', { name: /Til baka/ }));
    expect(focused()?.getAttribute('data-phase-card')).toBe('kanna');

    fireEvent.click(screen.getByRole('button', { name: /1\. Leysnireglur og jónajöfnur/ }));
    // The rule sheet, the book's table beside it, then the three equations.
    throughSheet(document.body, later);
    for (let page = 0; page < LADDER_STEPS; page += 1) {
      later();
      fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    }
    later();
    fireEvent.click(screen.getByRole('button', { name: 'Byrja' }));
    fireEvent.click(screen.getByRole('button', { name: /Til baka/ }));
    expect(focused()?.getAttribute('data-phase-card')).toBe('kanna');
  });
});

describe('Kanna', () => {
  const pair = () => screen.getByRole('button', { name: 'NaCl + KNO₃' });
  const beakers = (c: HTMLElement) => c.querySelector('.items-end')!;
  const pourBox = () => screen.getByRole('button', { name: 'Helltu saman' }).parentElement!;
  const pour = () => {
    later();
    fireEvent.click(screen.getByRole('button', { name: 'Helltu saman' }));
  };

  it('on a desktop window, a pick brings the beakers and the pour button into view', () => {
    const { container } = render(<KannaBench onComplete={() => {}} />);
    rects.set(beakers(container), box(900, 988));
    rects.set(pourBox(), box(1000, 1048));
    fireEvent.click(pair());

    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy).toHaveBeenCalledWith({ top: 1048 - VIEW + 12, behavior: 'smooth' });
  });

  it('on a desktop window, a pour brings the result into view, and focus goes to it', () => {
    render(<KannaBench onComplete={() => {}} />);
    rects.set(pourBox(), box(900, 1100));
    pour();

    expect(scrollBy).toHaveBeenCalledWith({ top: 1100 - VIEW + 12, behavior: 'smooth' });
    expect(focused()).toBe(screen.getByRole('group', { name: /^Botnfall myndast: AgCl/ }));
  });

  it('nothing moves when the result is already on screen', () => {
    render(<KannaBench onComplete={() => {}} />);
    fireEvent.click(pair());
    pour();

    expect(scrollBy).not.toHaveBeenCalled();
    expect(focused()?.textContent).toMatch(/^Ekkert botnfall/);
  });

  it('"Helltu saman" takes no press within 400 ms of a new pair, so a double tap cannot pour it', () => {
    render(<KannaBench onComplete={() => {}} />);
    later();
    fireEvent.click(pair());
    fireEvent.click(screen.getByRole('button', { name: 'Helltu saman' }));
    expect(screen.queryByText(/^Ekkert botnfall/)).toBeNull();

    pour();
    expect(screen.getByText(/^Ekkert botnfall/)).toBeTruthy();
  });

  it('on a phone, shows the pairs through the result, so the next pair needs no scroll', () => {
    phone = true;
    const { container } = render(<KannaBench onComplete={() => {}} />);
    rects.set(pair().parentElement!, box(300, 600));
    rects.set(beakers(container), box(612, 700));
    rects.set(pourBox(), box(712, 760));
    fireEvent.click(pair());

    // The list's top to the button's foot is 460 px; it fits the screen.
    expect(scrollBy).toHaveBeenCalledWith({ top: 760 - (VIEW - GAP), behavior: 'smooth' });
  });

  it('on a phone, falls back to the beakers and the result when the list does not fit too', () => {
    phone = true;
    const { container } = render(<KannaBench onComplete={() => {}} />);
    rects.set(pair().parentElement!, box(100, 600));
    rects.set(beakers(container), box(612, 700));
    rects.set(pourBox(), box(712, 1000));
    fireEvent.click(pair());

    expect(scrollBy).toHaveBeenCalledWith({ top: 1000 - (VIEW - GAP), behavior: 'smooth' });
  });
});

describe("Part 1's three equations", () => {
  const next = () => screen.getByRole('button', { name: 'Áfram' });
  const rung = (name: string) => screen.getByRole('group', { name });
  const ladder = (onComplete: () => void = () => {}) =>
    render(<SkiljaLadder bar={skiljaBar(() => {})} first={1} onComplete={onComplete} />);

  it('on a desktop window, brings the rung it opens into view', () => {
    ladder();
    rects.set(rung('2. Heildarjónajafna'), box(900, 1100));
    later();
    fireEvent.click(next());

    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy).toHaveBeenCalledWith({ top: 1100 - VIEW + 12, behavior: 'smooth' });
  });

  it('on a phone, shows the rung just opened down to the button', () => {
    phone = true;
    ladder();
    rects.set(rung('2. Heildarjónajafna'), box(500, 700));
    rects.set(next().parentElement!, box(800, 860));
    later();
    fireEvent.click(next());

    expect(scrollBy).toHaveBeenCalledWith({ top: 860 - (VIEW - GAP), behavior: 'smooth' });
  });

  it('moves focus to the rung just opened', () => {
    ladder();
    later();
    fireEvent.click(next());
    expect(focused()).toBe(rung('2. Heildarjónajafna'));
  });

  it('ignores a second press within 400 ms, so a double tap opens one rung', () => {
    ladder();
    later();
    fireEvent.click(next());
    fireEvent.click(next());
    expect(screen.queryByText(/Þær heita meðjónir/)).toBeNull();
  });

  it('"Byrja" is its own button, and ignores a press as it appears', () => {
    const onComplete = vi.fn();
    ladder(onComplete);
    later();
    fireEvent.click(next());
    later();
    const last = next();
    fireEvent.click(last);
    const byrja = screen.getByRole('button', { name: 'Byrja' });
    expect(byrja).not.toBe(last);
    fireEvent.click(byrja);
    expect(onComplete).not.toHaveBeenCalled();
    later();
    fireEvent.click(byrja);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

/** The row under the verdict: `Næsta`, with `Reyna aftur` before it after a first wrong try. */
const isActionRow = (el: Element) =>
  el.tagName === 'DIV' &&
  /^(Reyna aftur)?(Næsta|Sjá niðurstöður)$/.test((el.textContent ?? '').trim());
const verdictGroup = () => screen.getByRole('group', { name: 'Niðurstaða' });
const radio = (name: string) => screen.getByRole('radio', { name });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const position = () => document.body.textContent ?? '';

describe('2. Auðleyst eða torleyst?', () => {
  // Every shuffle is the identity, so the run opens on the same compound: an
  // exception, insoluble, and not by the hydroxide rule.
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0.999999);
  });

  const HYDROXIDE = 'Hýdroxíð (OH⁻) eru torleyst, með undantekningum.';
  const first = () => {
    const formula = document.querySelector('p.text-3xl')!.textContent!;
    return DRILL_ITEMS.find((d) => d.salt.formula === formula)!;
  };
  /** Right about the solubility, wrong about the rule: a first wrong try. */
  const answer = () => {
    expect(first().verdict.soluble).toBe(false);
    expect(first().verdict.rule.id).not.toBe('hydroxid');
    fireEvent.click(radio('Torleyst'));
    fireEvent.click(radio(HYDROXIDE));
    later();
    press('Athuga');
  };
  const mount = () => render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);

  it.each([
    ['a desktop window', false],
    ['a phone', true],
  ])('on %s, "Athuga" shows the action row with the chosen rule above it', (_, isPhone) => {
    phone = isPhone;
    rules.push([isActionRow, box(900, 960)]);
    const { container } = mount();
    rects.set(container.querySelector('[data-item-start]')!, box(-300, -200));
    rects.set(radio(HYDROXIDE), box(400, 450));
    answer();

    // The compound is too far up to come too; the rule to the foot of the
    // action row is 560 px, and fits.
    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy).toHaveBeenCalledWith({ top: 960 - (VIEW - GAP), behavior: 'smooth' });
  });

  it('moves focus to the verdict after "Athuga", not to a button', () => {
    mount();
    answer();

    expect(screen.queryByRole('button', { name: 'Athuga' })).toBeNull();
    expect(focused()).toBe(verdictGroup());
  });

  it('"Næsta" ignores a press within 400 ms, so a double tap cannot skip the verdict', () => {
    mount();
    answer();
    press('Næsta');
    expect(position()).toContain('1/10');

    later();
    press('Næsta');
    expect(position()).toContain('2/10');
  });

  it('"Reyna aftur" ignores a press within 400 ms too', () => {
    mount();
    answer();
    press('Reyna aftur');
    expect(verdictGroup()).toBeTruthy();
  });

  it('after "Reyna aftur", focus is on the answer to change, and "Athuga" waits 400 ms', () => {
    mount();
    answer();
    later();
    press('Reyna aftur');
    expect(focused()).toBe(screen.getByRole('radiogroup', { name: 'Hvaða regla ræður því?' }));

    // The second tap of a double tap lands where "Athuga" now is. With the
    // right rule already chosen it would be read as the second try.
    const rule = SOLUBILITY_RULES.find((r) => r.id === first().verdict.rule.id)!;
    fireEvent.click(radio(optionText(rule)));
    press('Athuga');
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();

    later();
    press('Athuga');
    expect(verdictGroup().textContent).toContain('Rétt!');
  });

  it('after "Næsta", focus moves to the new compound', () => {
    const { container } = mount();
    answer();
    later();
    press('Næsta');

    expect(focused()).toBe(container.querySelector('[data-item-start]'));
  });

  it.each([
    ['a desktop window', false],
    ['a phone', true],
  ])('on %s, "Næsta" brings the card back when it has scrolled off', (_, isPhone) => {
    phone = isPhone;
    const { container } = mount();
    const card = container.querySelector('[data-item-start]')!.closest('.shadow-md')!;
    answer();
    scrollBy.mockClear();
    rects.set(card, box(-500, 400));
    later();
    press('Næsta');

    expect(scrollBy).toHaveBeenCalledWith({ top: -500 - GAP, behavior: 'smooth' });
  });
});

describe('3. Nettójónajafnan', () => {
  // The run opens on its first scenario, where a precipitate forms.
  const { reaction } = SCENARIOS[0];
  const precipitate = reaction.precipitates[0].formula;
  const spectator = reaction.spectators[0].formula;
  const JA = 'Já, botnfall myndast';
  const NEI = 'Nei, ekkert botnfall myndast';

  const mount = () => {
    const view = render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
    press('Byrja');
    later();
    return view;
  };
  /** Chooses and checks, each press past the guard. */
  const choose = (name: string) => {
    later();
    fireEvent.click(radio(name));
    later();
    press('Athuga');
  };
  const prompt = (c: HTMLElement) => c.querySelector<HTMLElement>('[data-item-start]')!;
  /** To the equation, with one meðjón in it: a first wrong try. */
  const wrongEquation = () => {
    choose(JA);
    choose(precipitate);
    later();
    press(`Fjölga ${spectator}`);
    later();
    press('Athuga');
  };

  it('opens on its teaching page, and "Byrja" opens the first scenario from the top', () => {
    expect(reaction.formsPrecipitate).toBe(true);
    render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
    expect(screen.queryByRole('radio')).toBeNull();
    press('Byrja');

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(focused()).toBe(screen.getByRole('heading', { name: '3. Nettójónajafnan' }));
    expect(position()).toContain(`1/${SCENARIOS.length}`);
  });

  it('a right step moves focus to the next question', () => {
    const { container } = mount();
    choose(JA);

    expect(focused()).toBe(prompt(container));
    expect(prompt(container).textContent).toContain('Hvort efnið fellur út?');
  });

  it('a wrong step moves focus to the verdict, and "Reyna aftur" returns it to the choices', () => {
    mount();
    choose(NEI);
    expect(focused()).toBe(verdictGroup());
    expect(screen.queryByRole('button', { name: 'Athuga' })).toBeNull();

    // At once: nothing happens, so a double tap on "Athuga" leaves the verdict up.
    press('Reyna aftur');
    expect(verdictGroup()).toBeTruthy();

    later();
    press('Reyna aftur');
    expect(focused()).toBe(screen.getByRole('radiogroup', { name: 'Myndast botnfall?' }));
    expect(radio(NEI).getAttribute('aria-checked')).toBe('false');
  });

  it('a double tap on "Athuga" cannot answer the next question unread', () => {
    mount();
    choose(JA);
    fireEvent.click(radio(precipitate));
    expect(radio(precipitate).getAttribute('aria-checked')).toBe('false');
    expect(screen.getByRole('button', { name: 'Athuga' })).toHaveProperty('disabled', true);

    later();
    fireEvent.click(radio(precipitate));
    expect(radio(precipitate).getAttribute('aria-checked')).toBe('true');
  });

  it('a double tap on "Reyna aftur" cannot spend the second try at the equation', () => {
    mount();
    wrongEquation();
    expect(verdictGroup().textContent).toContain('Rangt');
    later();
    press('Reyna aftur');
    // What was built is still there, so "Athuga" is live where the finger is.
    press('Athuga');
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();

    later();
    press('Athuga');
    expect(verdictGroup().textContent).toContain('Rétt jafna:');
  });

  it('"Næsta" ignores a press within 400 ms, then focuses the new scenario', () => {
    const { container } = mount();
    wrongEquation();
    press('Næsta');
    expect(position()).toContain(`1/${SCENARIOS.length}`);

    later();
    press('Næsta');
    expect(position()).toContain(`2/${SCENARIOS.length}`);
    expect(focused()).toBe(prompt(container));
    expect(prompt(container).textContent).toContain('Myndast botnfall?');
  });

  it.each([
    ['a desktop window', false],
    ['a phone', true],
  ])('on %s, a verdict shows the row under it with the question above', (_, isPhone) => {
    phone = isPhone;
    rules.push([
      (el) => /^(Reyna aftur|Athuga)$/.test((el.textContent ?? '').trim()),
      box(900, 960),
    ]);
    const { container } = mount();
    rects.set(prompt(container), box(300, 400));
    scrollBy.mockClear();
    choose(NEI);

    // The scenario's top to the foot of "Reyna aftur" is 660 px, and fits.
    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy).toHaveBeenCalledWith({ top: 960 - (VIEW - GAP), behavior: 'smooth' });
  });

  it.each([
    ['a desktop window', false],
    ['a phone', true],
  ])('on %s, "Næsta" brings the new scenario back when it has scrolled off', (_, isPhone) => {
    phone = isPhone;
    const { container } = mount();
    wrongEquation();
    scrollBy.mockClear();
    rects.set(prompt(container), box(-400, -250));
    later();
    press('Næsta');

    // The scenario down to "Athuga" (at 200 to 300 here) fits, so its top
    // comes just under the top of the screen.
    expect(position()).toContain(`2/${SCENARIOS.length}`);
    expect(scrollBy).toHaveBeenCalledWith({ top: -400 - GAP, behavior: 'smooth' });
  });

  it.each([
    ['a desktop window', false],
    ['a phone', true],
  ])('on %s, a new step taller than what is left of the screen comes up whole', (_, isPhone) => {
    phone = isPhone;
    rules.push([
      (el) => (el.textContent ?? '').trim() === 'Athuga' && el.tagName === 'DIV',
      box(760, 820),
    ]);
    const { container } = mount();
    rects.set(prompt(container), box(120, 300));
    scrollBy.mockClear();
    choose(JA);

    // From the scenario to the foot of "Athuga" is 700 px, which fits: the page
    // moves by the least that brings the button on.
    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy).toHaveBeenCalledWith({ top: 820 - (VIEW - GAP), behavior: 'smooth' });
  });
});
