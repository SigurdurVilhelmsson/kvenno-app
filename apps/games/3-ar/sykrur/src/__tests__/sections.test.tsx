// @vitest-environment jsdom
import type { ReactNode } from 'react';

import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SectionProps } from '@shared/components/Sections';

import { AefingScreen } from '../components/AefingScreen';
import { FjolsykrurScreen } from '../components/FjolsykrurScreen';
import { HringurScreen } from '../components/HringurScreen';
import { KedjaScreen } from '../components/KedjaScreen';
import { TvisykrurScreen } from '../components/TvisykrurScreen';
import { MIXED_ITEMS, RING_CENTRES } from '../data/aefing';
import { POLYMER_ITEMS, SEARCH, SHAPE_PREDICTION } from '../data/fjolsykrur';
import { RING_ITEMS } from '../data/hringur';
import { CHAIN_ITEMS } from '../data/kedja';
import { DOUBLE_ITEMS } from '../data/tvisykrur';
import { clockPastNextGuard } from './next-guard-clock';
import { build, ENTER, mark, onScreen, player } from './play';

/** Every counted section played through its real buttons. */

clockPastNextGuard();
beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type Game = ReturnType<typeof player>;

/** Fjölsykrur opens on a prediction and a search. */
function throughTheSearch(game: Game) {
  const straight = () =>
    [...game.container.querySelectorAll('[role="img"]')].map((each) =>
      each.getAttribute('aria-label')
    );
  expect(straight().join()).not.toMatch(/bein|hring[^u]/);
  game.choose(SHAPE_PREDICTION.options[0].label);
  game.press('Sjá hvað gerist');
  expect(straight().join()).toMatch(/Keðjan er bein/);
  expect(game.container.textContent).toContain(SHAPE_PREDICTION.explanation);
  game.press('Áfram');

  const asked = () => game.container.querySelector('[data-question]') !== null;
  const finding = () => game.container.querySelector('[data-finding]')!.textContent;
  expect(finding()).toContain('Tveir hringir segja lítið');
  game.press('12');
  expect(finding()).toBe('Keðjan hefur farið 2 snúninga.');
  // One kind alone shows nothing to compare with.
  expect(asked()).toBe(false);
  game.press('2');
  game.press('β-1,4');
  expect(asked()).toBe(false);
  game.press('6');
  expect(finding()).toContain('Keðjan er bein');
  expect(asked()).toBe(true);
  for (const { text, reply } of SEARCH.rules.filter((rule) => rule.reply)) {
    game.choose(text);
    expect(game.container.textContent).toContain(reply);
    expect(game.has('Áfram')).toBe(false);
  }
  game.choose(SEARCH.rules.find(({ reply }) => reply === null)!.text);
  expect(game.container.textContent).toContain(onScreen(SEARCH.found));
  game.press('Áfram');
}

const SECTIONS: {
  id: keyof typeof ENTER;
  Section: (props: SectionProps) => ReactNode;
  items: readonly { id: string }[];
  /** What stands before the first item. */
  opening: (game: Game) => void;
}[] = [
  { id: 'kedja', Section: KedjaScreen, items: CHAIN_ITEMS, opening: (g) => g.press('Byrja') },
  { id: 'hringur', Section: HringurScreen, items: RING_ITEMS, opening: (g) => g.press('Byrja') },
  {
    id: 'tvisykrur',
    Section: TvisykrurScreen,
    items: DOUBLE_ITEMS,
    opening: (g) => g.press('Byrja'),
  },
  {
    id: 'fjolsykrur',
    Section: FjolsykrurScreen,
    items: POLYMER_ITEMS,
    opening: (game) => {
      throughTheSearch(game);
      game.press('Byrja');
    },
  },
  { id: 'aefing', Section: AefingScreen, items: MIXED_ITEMS, opening: () => {} },
];
const section = (wanted: string) => SECTIONS.find(({ id }) => id === wanted)!;

function open({ Section, opening }: (typeof SECTIONS)[number]) {
  const onComplete = vi.fn();
  const { container } = render(<Section onComplete={onComplete} onBack={() => {}} />);
  const game = player(container);
  opening(game);
  return { ...game, onComplete };
}

describe.each(SECTIONS)('$id', (each) => {
  const { id, items } = each;
  const enter = ENTER[id];

  it('counts every right answer', () => {
    const game = open(each);
    for (const item of items) {
      expect(game.item()).toBe(item.id);
      enter(game, item.id, true);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rétt!');
      game.next();
    }
    expect(game.container.textContent).toContain(`${items.length} af ${items.length} rétt`);
    expect(game.onComplete).toHaveBeenCalledTimes(1);
    expect(game.onComplete).toHaveBeenCalledWith(items.length, items.length);
  });

  it('counts a right second try, and holds the answer back until then', () => {
    const game = open(each);
    for (const item of items) {
      enter(game, item.id, false);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rangt');
      expect(game.verdict(), item.id).not.toContain('Rétt svar');
      game.press('Reyna aftur');
      enter(game, item.id, true);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rétt!');
      game.next();
    }
    expect(game.onComplete).toHaveBeenCalledWith(items.length, items.length);
  });

  it('gives the answer after a second wrong try, and counts nothing', () => {
    const game = open(each);
    for (const item of items) {
      enter(game, item.id, false);
      game.press('Athuga');
      game.press('Reyna aftur');
      enter(game, item.id, false);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rétt svar');
      expect(game.has('Reyna aftur')).toBe(false);
      game.next();
    }
    expect(game.onComplete).toHaveBeenCalledWith(0, items.length);
  });

  it('gives a hint that costs nothing', () => {
    const game = open(each);
    for (const item of items) {
      game.press('Vísbending');
      expect(game.container.querySelector('[data-hint]'), item.id).not.toBeNull();
      enter(game, item.id, true);
      game.press('Athuga');
      game.next();
    }
    expect(game.onComplete).toHaveBeenCalledWith(items.length, items.length);
  });

  it('starts over at the first item, past its opening', () => {
    const game = open(each);
    for (const item of items) {
      enter(game, item.id, true);
      game.press('Athuga');
      game.next();
    }
    game.press('Æfa aftur');
    expect(game.item()).toBe(items[0].id);
  });
});

/** Plays right answers until this item is on screen. */
function upTo(id: keyof typeof ENTER, item: string) {
  const game = open(section(id));
  while (game.item() !== item) {
    ENTER[id](game, game.item()!, true);
    game.press('Athuga');
    game.next();
  }
  return game;
}

describe('Sykrur í hring', () => {
  const item = RING_ITEMS.find(({ id }) => id === 'byggja-mannosi')!;

  it('asks for every OH before it can be checked, and draws only those that are set', () => {
    const game = upTo('hringur', item.id);
    const ring = () =>
      game.ui.getByRole('group', { name: /^Hringurinn/ }).getAttribute('aria-label')!;
    const athuga = () => game.ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    expect(ring().match(/óráðið/g)).toHaveLength(4);
    game.press('Kolefni 1, OH óráðið');
    expect(ring()).toContain('Kolefni 1: OH upp');
    expect(ring().match(/óráðið/g)).toHaveLength(3);
    game.press('Kolefni 1, OH upp');
    expect(ring()).toContain('Kolefni 1: OH niður');
    expect(athuga().disabled).toBe(true);
    if ('anomer' in item && !('others' in item)) build(game, item, true);
    expect(athuga().disabled).toBe(false);
  });
});

describe('Tvísykrur', () => {
  it('numbers the two carbons of the bond only once the answer is out', () => {
    const game = open(section('tvisykrur'));
    const figure = () => game.container.querySelector('[data-ring]')!.textContent!;
    const numbers = () => figure().replace(/[^0-9]/g, '');
    expect(numbers()).toBe('');
    ENTER.tvisykrur(game, 'laktosi', false);
    game.press('Athuga');
    expect(numbers()).toBe('');
    game.press('Reyna aftur');
    ENTER.tvisykrur(game, 'laktosi', true);
    game.press('Athuga');
    expect([...numbers()].sort().join('')).toBe('14');
  });

  it('does not name the bond in the words for a screen reader', () => {
    const game = open(section('tvisykrur'));
    const label = game.container.querySelector('[data-ring]')!.getAttribute('aria-label')!;
    expect(label).toContain('Tengið fer upp frá kolefni 1');
    expect(label).not.toMatch(/[αβ]/);
  });
});

describe('Lestu sykruna', () => {
  it('takes marks off again, and stars the centres only once the answer is out', () => {
    const game = upTo('aefing', 'midjur');
    const stars = () =>
      (game.container.querySelector('[data-marking]')!.textContent!.match(/\*/g) ?? []).length;
    mark(game, [1, 2]);
    mark(game, [2]);
    expect(game.container.querySelectorAll('[data-marking] [aria-pressed="true"]')).toHaveLength(1);
    game.press('Athuga');
    expect(game.verdict()).toContain('þær eru fleiri');
    expect(stars()).toBe(0);
    game.press('Reyna aftur');
    mark(game, RING_CENTRES);
    game.press('Athuga');
    expect(stars()).toBe(RING_CENTRES.length);
  });
});
