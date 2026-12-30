// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import { PHONE_QUERY, WIDE_QUERY } from '@shared/utils';

import { SkautunScreen } from '../components/SkautunScreen';
import {
  ARROW_RULE,
  CO2,
  H2O,
  NONPOLAR,
  QUESTION,
  RULE,
  SHAPE_NAME,
  SKAUTUN_ITEMS,
  SKAUTUN_TITLE,
  answerOf,
  electronegativityLine,
  explanation,
  firstMiss,
  optionLabel,
  optionsOf,
} from '../data/skautun';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * Skautuð eða óskautuð?, played through its real buttons. Eight molecules: the student sees the
 * shape and the electronegativities and says where the negative end is, or that there is none.
 * The arrows and their sum are the answer, so they are drawn only with the last verdict: a
 * first wrong try is told what its own choice claims, and the picture stays as it was
 * (docs/game-ux-standard.md).
 *
 * Every query is scoped to the container rendered here: vitest runs with retries and no RTL
 * auto-cleanup, so a document-wide query could see an earlier attempt's DOM.
 */

type Layout = 'narrow' | 'phone' | 'wide';
let layout: Layout = 'narrow';

beforeEach(() => {
  layout = 'narrow';
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.matchMedia = vi.fn((query: string) => ({
    matches:
      (query === PHONE_QUERY && layout === 'phone') || (query === WIDE_QUERY && layout === 'wide'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
});

afterEach(cleanup);
clockPastNextGuard();

function open() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<SkautunScreen onComplete={onComplete} onBack={onBack} />);
  return { container, ui: within(container), onComplete, onBack };
}

type Game = ReturnType<typeof open>;

/** Opens the screen and leaves the worked example for the first question. */
function start(): Game {
  const game = open();
  fireEvent.click(game.ui.getByRole('button', { name: 'Byrja' }));
  return game;
}

const options = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
const verdict = (container: HTMLElement) =>
  container.querySelector('[role="group"][aria-label="Niðurstaða"]')?.textContent ?? '';
const check = ({ ui }: Game) => fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
const retry = ({ ui }: Game) => fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
const next = ({ ui }: Game) =>
  fireEvent.click(ui.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));

/** The molecule on screen, by its name in the heading. */
function onScreen(container: HTMLElement) {
  const name = container.querySelector('[data-item-start]')?.textContent;
  const item = SKAUTUN_ITEMS.find((m) => m.name === name);
  if (!item) throw new Error(`no molecule is named "${name}"`);
  return item;
}

/** Picks the right option of the molecule on screen, or the first wrong one. */
function pick({ container }: Game, right: boolean, skip = 0) {
  const item = onScreen(container);
  const ids = optionsOf(item).map((o) => o.id);
  const wanted = right
    ? ids.indexOf(answerOf(item))
    : ids.map((id, i) => (id === answerOf(item) ? -1 : i)).filter((i) => i >= 0)[skip];
  fireEvent.click(options(container)[wanted]);
  return ids[wanted];
}

type How = 'right' | 'second' | 'twice' | 'wrong';

/** Plays the molecule on screen and leaves it. Returns whether it should count. */
function playOne(game: Game, how: How): boolean {
  if (how === 'right') {
    pick(game, true);
    check(game);
  } else {
    pick(game, false);
    check(game);
    if (how === 'second' || how === 'twice') {
      retry(game);
      pick(game, how === 'second', 1);
      check(game);
    }
  }
  next(game);
  return how === 'right' || how === 'second';
}

/** The reveal after a commit waits one frame before it moves focus: here a frame runs at once. */
function framesAtOnce() {
  let spy: MockInstance<typeof window.requestAnimationFrame> | undefined;
  beforeEach(() => {
    spy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 0;
    });
  });
  afterEach(() => spy?.mockRestore());
}

describe('the worked example', () => {
  it('teaches before it asks: the arrow, the sum on koldíoxíð and vatn, and the rule', () => {
    const { container, ui } = open();
    expect(container.textContent).toContain(SKAUTUN_TITLE);
    expect(container.textContent).toContain(ARROW_RULE);
    expect(container.textContent).toContain(RULE);
    // The book's short and long arrow, with their differences.
    expect(container.textContent).toContain('munur 0,4');
    expect(container.textContent).toContain('munur 2,0');
    // Both worked molecules, each with its arrows, their sum and the verdict in words.
    const co2 = container.querySelector('[data-summed="co2"]') as HTMLElement;
    const h2o = container.querySelector('[data-summed="h2o"]') as HTMLElement;
    expect(co2.textContent).toContain('óskautuð');
    expect(h2o.textContent).toContain('skautuð');
    expect(co2.querySelectorAll('[data-moment]')).toHaveLength(2);
    expect(h2o.querySelector('[data-sum="arrow"]')).not.toBeNull();
    // Nothing is asked yet.
    expect(options(container)).toHaveLength(0);
    expect(ui.queryByRole('button', { name: 'Athuga' })).toBeNull();
    expect(container.textContent).not.toContain(`1/${SKAUTUN_ITEMS.length}`);
  });

  it('uses molecules the questions do not, and says so', () => {
    const { container } = open();
    expect(container.textContent).toContain('Hvorug sameindin kemur fyrir í spurningunum á eftir.');
    const asked = SKAUTUN_ITEMS.map((m) => m.formula);
    expect(asked).not.toContain(CO2.formula);
    expect(asked).not.toContain(H2O.formula);
  });

  it('ends in Byrja, which opens the first question', () => {
    const game = start();
    expect(game.container.textContent).toContain(`1/${SKAUTUN_ITEMS.length}`);
    expect(onScreen(game.container)).toBe(SKAUTUN_ITEMS[0]);
    expect(game.container.querySelector('[data-summed]')).toBeNull();
  });

  it('can be left for the menu', () => {
    const { ui, onBack, onComplete } = open();
    fireEvent.click(ui.getByRole('button', { name: /Til baka/ }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onComplete).not.toHaveBeenCalled();
  });
});

describe('a question', () => {
  it('shows the molecule, its shape and the values to compare, and no arrow', () => {
    const { container, ui } = start();
    const item = SKAUTUN_ITEMS[0];
    expect(container.textContent).toContain(item.name);
    expect(container.textContent).toContain(SHAPE_NAME[item.shape]);
    expect(ui.getByRole('img', { name: `Efni: ${item.formula}` })).toBeTruthy();
    expect(container.textContent).toContain('Rafneikvæðni');
    expect(container.textContent).toContain(electronegativityLine(item));
    expect(container.textContent).toContain(QUESTION);
    expect(container.querySelector('[data-moment]')).toBeNull();
    expect(container.querySelector('[data-skautun-sum]')).toBeNull();
    expect(container.querySelector('[data-sum]')).toBeNull();
    // The differences are the student's to work out: none is printed.
    expect(container.textContent).not.toMatch(/munur \d|munurinn á rafneikvæðni er \d/);
  });

  it('offers the three answers in their fixed order, none chosen', () => {
    const { container, ui } = start();
    const item = SKAUTUN_ITEMS[0];
    expect(options(container).map((o) => o.textContent)).toEqual(
      optionsOf(item).map((o) => o.label)
    );
    for (const option of options(container)) {
      expect(option.getAttribute('aria-checked')).toBe('false');
    }
    expect(ui.getByRole('radiogroup', { name: QUESTION })).toBeTruthy();
  });

  it('cannot be checked before an answer is chosen', () => {
    const game = start();
    const athuga = game.ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    expect(athuga.disabled).toBe(true);
    pick(game, true);
    expect(athuga.disabled).toBe(false);
    expect(verdict(game.container)).toBe('');
  });

  it('keeps the rule at hand beside the questions', () => {
    const { container } = start();
    expect(container.textContent).toContain(RULE);
    expect(container.textContent).toContain(ARROW_RULE);
  });
});

describe('a first wrong try', () => {
  it('is told what its own choice claims, and nothing of the answer', () => {
    const game = start();
    const item = onScreen(game.container);
    const picked = pick(game, false);
    check(game);
    const text = verdict(game.container);
    expect(text).toContain('Rangt');
    expect(text).toContain(firstMiss(item, picked));
    expect(text).not.toContain('Rétt svar');
    expect(text).not.toContain(optionLabel(item, answerOf(item)));
    expect(text).not.toContain(explanation(item));
  });

  it('leaves the picture as it was: no arrow and no sum', () => {
    for (const item of SKAUTUN_ITEMS) {
      const game = start();
      for (let i = SKAUTUN_ITEMS.indexOf(item); i > 0; i--) playOne(game, 'right');
      expect(onScreen(game.container)).toBe(item);
      pick(game, false);
      check(game);
      expect(game.container.querySelector('[data-moment]')).toBeNull();
      expect(game.container.querySelector('[data-skautun-sum]')).toBeNull();
      expect(game.container.querySelector('[data-sum]')).toBeNull();
      expect(game.container.querySelector('svg[aria-label*="vísar"]')).toBeNull();
      cleanup();
    }
  });

  it('offers Reyna aftur beside Næsta', () => {
    const game = start();
    pick(game, false);
    check(game);
    expect(game.ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    expect(game.ui.getByRole('button', { name: 'Næsta' })).toBeTruthy();
    expect(game.ui.queryByRole('button', { name: 'Athuga' })).toBeNull();
    for (const option of options(game.container)) expect(option.disabled).toBe(true);
  });

  it('clears the choice on Reyna aftur and keeps the options where they were', () => {
    const game = start();
    const before = options(game.container).map((o) => o.textContent);
    pick(game, false);
    check(game);
    retry(game);
    expect(verdict(game.container)).toBe('');
    expect(options(game.container).map((o) => o.textContent)).toEqual(before);
    for (const option of options(game.container)) {
      expect(option.getAttribute('aria-checked')).toBe('false');
      expect(option.disabled).toBe(false);
    }
    const athuga = game.ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    expect(athuga.disabled).toBe(true);
    expect(game.container.querySelector('[data-moment]')).toBeNull();
  });

  it('may be left with Næsta, and then it does not count', () => {
    const game = start();
    playOne(game, 'wrong');
    expect(onScreen(game.container)).toBe(SKAUTUN_ITEMS[1]);
    expect(game.container.textContent).toContain(`2/${SKAUTUN_ITEMS.length}`);
  });
});

describe('the last verdict', () => {
  it('for a right answer: the reasoning, the arrows on the bonds and their sum', () => {
    const game = start();
    // Brennisteinsvetni, the first molecule with more than one bond.
    playOne(game, 'right');
    const item = onScreen(game.container);
    expect(item.outer.length).toBeGreaterThan(1);
    pick(game, true);
    check(game);
    const text = verdict(game.container);
    expect(text).toContain('Rétt!');
    expect(text).toContain(explanation(item));
    expect(text).not.toContain('Rétt svar');
    expect(game.container.querySelectorAll('[data-moment]')).toHaveLength(item.outer.length);
    const sum = game.container.querySelector('[data-skautun-sum]') as HTMLElement;
    expect(sum.querySelector('[data-sum="arrow"]')).not.toBeNull();
    expect(sum.textContent).toContain('summa');
    expect(game.ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(game.ui.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });

  it('for a second wrong try: the right answer in words, the reasoning and the arrows', () => {
    const game = start();
    playOne(game, 'right');
    const item = onScreen(game.container);
    pick(game, false);
    check(game);
    retry(game);
    pick(game, false, 1);
    check(game);
    const text = verdict(game.container);
    expect(text).toContain('Rangt');
    expect(text).toContain(`Rétt svar: ${optionLabel(item, answerOf(item))}`);
    expect(text).toContain(explanation(item));
    expect(game.container.querySelectorAll('[data-moment]')).toHaveLength(item.outer.length);
    expect(game.container.querySelector('[data-skautun-sum]')).not.toBeNull();
    // No third try.
    expect(game.ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(game.ui.queryByRole('button', { name: 'Athuga' })).toBeNull();
  });

  it('for a right second try: counted, with the arrows', () => {
    const game = start();
    pick(game, false);
    check(game);
    retry(game);
    pick(game, true);
    check(game);
    expect(verdict(game.container)).toContain('Rétt!');
    expect(game.container.querySelectorAll('[data-moment]')).toHaveLength(1);
  });

  it('shows a closed chain and no sum arrow for a molecule that is óskautuð', () => {
    const game = start();
    const at = SKAUTUN_ITEMS.findIndex((m) => answerOf(m) === NONPOLAR);
    for (let i = 0; i < at; i++) playOne(game, 'right');
    pick(game, true);
    check(game);
    const sum = game.container.querySelector('[data-skautun-sum]') as HTMLElement;
    expect(sum.querySelector('[data-sum="zero"]')).not.toBeNull();
    // The legend names only the arrow that is drawn.
    expect(sum.textContent).toContain('tvískautsvægi tengis');
    expect(sum.textContent).not.toContain('summa');
  });

  it('has no chain to draw for a single bond, whose arrow is the whole answer', () => {
    const game = start();
    expect(onScreen(game.container).outer).toHaveLength(1);
    pick(game, true);
    check(game);
    expect(game.container.querySelectorAll('[data-moment]')).toHaveLength(1);
    expect(game.container.querySelector('[data-sum]')).toBeNull();
  });

  it('takes the arrows away again with the next molecule', () => {
    const game = start();
    playOne(game, 'right');
    expect(game.container.querySelector('[data-moment]')).toBeNull();
    expect(game.container.querySelector('[data-skautun-sum]')).toBeNull();
    expect(verdict(game.container)).toBe('');
    for (const option of options(game.container)) {
      expect(option.getAttribute('aria-checked')).toBe('false');
    }
  });
});

describe('a run', () => {
  const PLANS: How[][] = [
    ['right', 'right', 'right', 'right', 'right', 'right', 'right', 'right'],
    ['wrong', 'twice', 'wrong', 'twice', 'wrong', 'twice', 'wrong', 'twice'],
    ['right', 'second', 'twice', 'wrong', 'second', 'right', 'twice', 'second'],
  ];

  it.each(PLANS.map((plan) => [plan.join(' '), plan] as const))(
    'counts a right first or second try and nothing else: %s',
    (_name, plan) => {
      const game = start();
      let right = 0;
      plan.forEach((how, i) => {
        expect(game.container.textContent).toContain(`${i + 1}/${SKAUTUN_ITEMS.length}`);
        expect(onScreen(game.container)).toBe(SKAUTUN_ITEMS[i]);
        // No running score on the way.
        expect(game.container.textContent).not.toMatch(/\d af \d rétt/);
        expect(game.onComplete).not.toHaveBeenCalled();
        if (playOne(game, how)) right++;
      });
      expect(game.container.querySelector('[data-result]')?.textContent).toBe(
        `${right} af ${SKAUTUN_ITEMS.length} rétt`
      );
      expect(game.onComplete).toHaveBeenCalledTimes(1);
      expect(game.onComplete).toHaveBeenCalledWith(right, SKAUTUN_ITEMS.length);
    }
  );

  it('names its last step Sjá niðurstöður', () => {
    const game = start();
    for (let i = 0; i < SKAUTUN_ITEMS.length - 1; i++) playOne(game, 'right');
    pick(game, true);
    check(game);
    expect(game.ui.getByRole('button', { name: 'Sjá niðurstöður' })).toBeTruthy();
    expect(game.ui.queryByRole('button', { name: 'Næsta' })).toBeNull();
  });

  it('can be played again from the first question, and reports each run', () => {
    const game = start();
    for (const _ of SKAUTUN_ITEMS) playOne(game, 'wrong');
    expect(game.onComplete).toHaveBeenLastCalledWith(0, SKAUTUN_ITEMS.length);
    fireEvent.click(game.ui.getByRole('button', { name: 'Æfa aftur' }));
    // Straight to the questions: the example is not shown a second time.
    expect(game.container.querySelector('[data-summed]')).toBeNull();
    expect(onScreen(game.container)).toBe(SKAUTUN_ITEMS[0]);
    expect(verdict(game.container)).toBe('');
    for (const _ of SKAUTUN_ITEMS) playOne(game, 'right');
    expect(game.onComplete).toHaveBeenCalledTimes(2);
    expect(game.onComplete).toHaveBeenLastCalledWith(SKAUTUN_ITEMS.length, SKAUTUN_ITEMS.length);
  });

  it('returns to the menu from its result', () => {
    const game = start();
    for (const _ of SKAUTUN_ITEMS) playOne(game, 'right');
    fireEvent.click(game.ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(game.onBack).toHaveBeenCalledTimes(1);
  });
});

describe('focus', () => {
  framesAtOnce();

  it('moves to the verdict after Athuga, never to Næsta', () => {
    const game = start();
    pick(game, false);
    check(game);
    const group = game.container.querySelector('[role="group"][aria-label="Niðurstaða"]');
    expect(group).not.toBeNull();
    expect(document.activeElement).toBe(group);
  });

  it('returns to the options after Reyna aftur', () => {
    const game = start();
    pick(game, false);
    check(game);
    retry(game);
    expect(document.activeElement).toBe(game.container.querySelector('[role="radiogroup"]'));
  });

  it('moves to the verdict after the second check too', () => {
    const game = start();
    pick(game, false);
    check(game);
    retry(game);
    pick(game, true);
    check(game);
    expect(document.activeElement).toBe(
      game.container.querySelector('[role="group"][aria-label="Niðurstaða"]')
    );
  });
});

describe('on a phone', () => {
  beforeEach(() => {
    layout = 'phone';
  });

  it('lays the sum beside the molecule with the last verdict, and only then', () => {
    const game = start();
    playOne(game, 'right');
    const item = onScreen(game.container);
    const view = () => game.container.querySelector('[data-skautun-view]') as HTMLElement;
    expect(view().querySelector('[data-skautun-sum]')).toBeNull();
    pick(game, false);
    check(game);
    // A first wrong verdict changes nothing in the view.
    expect(view().querySelector('[data-skautun-sum]')).toBeNull();
    expect(view().querySelector('[data-moment]')).toBeNull();
    retry(game);
    pick(game, true);
    check(game);
    const sum = view().querySelector('[data-skautun-sum]') as HTMLElement;
    expect(sum.querySelectorAll('[data-moment]')).toHaveLength(item.outer.length);
    expect(sum.querySelector('[data-sum="arrow"]')).not.toBeNull();
    expect(view().textContent).toContain(electronegativityLine(item));
    expect(view().textContent).toContain('summa');
  });

  it('puts the question and the answers not chosen away once the verdict is final', () => {
    const game = start();
    const prompt = () =>
      Array.from(game.container.querySelectorAll('p')).find((p) => p.textContent === QUESTION);
    const hidden = (option: HTMLElement) =>
      option.className.includes('phone:aria-[checked=false]:hidden');
    expect(prompt()?.className).not.toContain('phone:sr-only');
    expect(options(game.container).some(hidden)).toBe(false);
    pick(game, false);
    check(game);
    // After a first wrong try every answer is still to be seen, for the second.
    expect(prompt()?.className).not.toContain('phone:sr-only');
    expect(options(game.container).some(hidden)).toBe(false);
    retry(game);
    pick(game, true);
    check(game);
    // Still in the page for a screen reader, only out of sight.
    expect(prompt()?.className).toContain('phone:sr-only');
    expect(options(game.container)).toHaveLength(3);
    expect(options(game.container).every(hidden)).toBe(true);
    expect(
      options(game.container).filter((o) => o.getAttribute('aria-checked') === 'true')
    ).toHaveLength(1);
  });

  it('plays to the same result as anywhere else', () => {
    const game = start();
    const plan: How[] = ['right', 'second', 'twice', 'wrong', 'right', 'right', 'second', 'wrong'];
    const right = plan.filter((how) => playOne(game, how)).length;
    expect(right).toBe(5);
    expect(game.container.querySelector('[data-result]')?.textContent).toBe('5 af 8 rétt');
  });
});

describe('on a laptop', () => {
  beforeEach(() => {
    layout = 'wide';
  });

  it('sets the molecule beside the question, with the sum under the values', () => {
    const game = start();
    playOne(game, 'right');
    const item = onScreen(game.container);
    const grid = game.container.querySelector('.grid') as HTMLElement;
    expect(grid).not.toBeNull();
    const [left, right] = Array.from(grid.children) as HTMLElement[];
    expect(left.querySelector('[data-skautun-view]')).not.toBeNull();
    expect(left.querySelector('[role="radiogroup"]')).toBeNull();
    expect(right.querySelector('[role="radiogroup"]')).not.toBeNull();
    expect(right.textContent).toContain(RULE);
    pick(game, true);
    check(game);
    // The verdict stands beside the arrows it speaks of.
    expect(left.querySelectorAll('[data-moment]')).toHaveLength(item.outer.length);
    expect(left.querySelector('[data-skautun-sum]')).not.toBeNull();
    expect(right.querySelector('[role="group"][aria-label="Niðurstaða"]')).not.toBeNull();
    // Nothing is put away on a laptop.
    expect(options(game.container)).toHaveLength(3);
  });
});
