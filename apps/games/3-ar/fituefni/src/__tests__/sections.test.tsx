// @vitest-environment jsdom
import type { ReactNode } from 'react';

import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SectionProps } from '@shared/components/Sections';

import { AefingScreen } from '../components/AefingScreen';
import { FitusyrurScreen } from '../components/FitusyrurScreen';
import { FlokkarScreen } from '../components/FlokkarScreen';
import { SapaScreen } from '../components/SapaScreen';
import type { Item } from '../components/tasks';
import { ThriglyseridScreen } from '../components/ThriglyseridScreen';
import { LAYER } from '../data/flokkar';
import { ESTER_BONDS, WATER } from '../data/thriglyserid';
import { clockPastNextGuard } from './next-guard-clock';
import { answer, ITEMS, mark, player, type Player } from './play';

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

/** A section that opens on a prediction and then a page. */
const predicted = (game: Player, { options, explanation }: typeof WATER | typeof LAYER) => {
  game.choose(options[0].label);
  expect(game.container.textContent).not.toContain(explanation);
  game.press('Sjá hvað gerist');
  expect(game.container.textContent).toContain(explanation);
  game.press('Áfram');
  game.press('Byrja');
};

const SECTIONS: {
  id: keyof typeof ITEMS;
  Section: (props: SectionProps) => ReactNode;
  /** What stands before the first item. */
  opening: (game: Player) => void;
}[] = [
  { id: 'fitusyrur', Section: FitusyrurScreen, opening: (game) => game.press('Byrja') },
  { id: 'thriglyserid', Section: ThriglyseridScreen, opening: (game) => predicted(game, WATER) },
  { id: 'flokkar', Section: FlokkarScreen, opening: (game) => predicted(game, LAYER) },
  { id: 'sapa', Section: SapaScreen, opening: (game) => game.press('Byrja') },
  { id: 'aefing', Section: AefingScreen, opening: () => {} },
];

function open({ Section, opening }: (typeof SECTIONS)[number]) {
  const onComplete = vi.fn();
  const { container } = render(<Section onComplete={onComplete} onBack={() => {}} />);
  const game = player(container);
  opening(game);
  return { ...game, onComplete };
}

describe.each(SECTIONS)('$id', (each) => {
  const items: readonly Item[] = ITEMS[each.id];
  const total = items.length;

  it('counts every right answer', () => {
    const game = open(each);
    for (const item of items) {
      expect(game.item()).toBe(item.id);
      answer(game, item, true);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rétt!');
      game.next();
    }
    expect(game.container.textContent).toContain(`${total} af ${total} rétt`);
    expect(game.onComplete).toHaveBeenCalledTimes(1);
    expect(game.onComplete).toHaveBeenCalledWith(total, total);
  });

  it('counts a right second try, and holds the answer back until then', () => {
    const game = open(each);
    for (const item of items) {
      answer(game, item, false);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rangt');
      expect(game.verdict(), item.id).not.toContain('Rétt svar');
      game.press('Reyna aftur');
      answer(game, item, true);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rétt!');
      game.next();
    }
    expect(game.onComplete).toHaveBeenCalledWith(total, total);
  });

  it('gives the answer after a second wrong try, and counts nothing', () => {
    const game = open(each);
    for (const item of items) {
      answer(game, item, false);
      game.press('Athuga');
      game.press('Reyna aftur');
      answer(game, item, false);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rétt svar');
      expect(game.has('Reyna aftur')).toBe(false);
      game.next();
    }
    expect(game.onComplete).toHaveBeenCalledWith(0, total);
  });

  it('gives a hint that costs nothing', () => {
    const game = open(each);
    for (const item of items) {
      game.press('Vísbending');
      expect(game.container.querySelector('[data-hint]'), item.id).not.toBeNull();
      answer(game, item, true);
      game.press('Athuga');
      game.next();
    }
    expect(game.onComplete).toHaveBeenCalledWith(total, total);
  });

  it('starts over at the first item, past its opening', () => {
    const game = open(each);
    for (const item of items) {
      answer(game, item, true);
      game.press('Athuga');
      game.next();
    }
    game.press('Æfa aftur');
    expect(game.item()).toBe(items[0].id);
  });
});

const section = (wanted: string) => SECTIONS.find(({ id }) => id === wanted)!;

describe('Fitusýrur', () => {
  it('numbers the chain only once the answer is out', () => {
    const game = open(section('fitusyrur'));
    const numbers = () =>
      game.container.querySelector('svg[role="img"]')!.textContent!.match(/\d/g);
    const [item] = ITEMS.fitusyrur;
    expect(numbers()).toBeNull();
    answer(game, item, false);
    game.press('Athuga');
    expect(numbers()).toBeNull();
    game.press('Reyna aftur');
    answer(game, item, true);
    game.press('Athuga');
    expect(numbers()?.join('')).toBe('123456789');
  });
});

describe('Þríglýseríð', () => {
  it('keeps the marks for the second try, and shows the bonds once they may be shown', () => {
    const game = open(section('thriglyserid'));
    const marked = () =>
      [...game.container.querySelectorAll('[data-marking] [aria-pressed="true"]')].map((bond) =>
        bond.getAttribute('data-bond')
      );
    mark(game, ['0-oxo']);
    game.press('Athuga');
    expect(game.verdict()).toContain('C=O var í fitusýrunni');
    game.press('Reyna aftur');
    expect(marked()).toEqual(['0-oxo']);
    game.press('Athuga');
    expect(marked()).toEqual(ESTER_BONDS);
  });
});

describe('Sápa', () => {
  it('asks again, with no try used, for an entry that is not a number', () => {
    const game = open(section('sapa'));
    game.type('fjórir');
    game.press('Athuga');
    expect(game.ui.getByRole('alert').textContent).not.toBe('');
    expect(game.verdict()).toBe('');
    game.type('0,203');
    expect(game.ui.queryByRole('alert')).toBeNull();
    game.press('Athuga');
    expect(game.verdict()).toContain('Rétt!');
  });
});
