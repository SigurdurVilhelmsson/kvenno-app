// @vitest-environment jsdom
import type { ReactNode } from 'react';

import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SectionProps } from '@shared/components/Sections';
import { centresOf } from '@shared/engine/chirality';

import { HandhverfurScreen } from '../components/HandhverfurScreen';
import { HoparScreen } from '../components/HoparScreen';
import { MidjurScreen } from '../components/MidjurScreen';
import { DRUG_PREDICTION, PAIR_ITEMS, USE_ITEMS } from '../data/handhverfur';
import { GROUP_ITEMS, SECOND_GROUP_ITEMS } from '../data/hopar';
import { CENTRE_ITEMS, moleculeOf, SECOND_CENTRE_ITEMS } from '../data/midjur';
import { clockPastNextGuard } from './next-guard-clock';
import { ENTER, mark, player } from './play';

/** Every counted section played through its real buttons. */

clockPastNextGuard();
beforeEach(() => {
  localStorage.clear();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type Game = ReturnType<typeof player>;

const SECTIONS: {
  id: keyof typeof ENTER;
  Section: (props: SectionProps) => ReactNode;
  items: readonly { id: string }[];
  /** The molecules of the next run, where there are others. */
  second?: readonly { id: string }[];
  /** What stands before the page with `Byrja` on it. */
  opening?: (game: Game) => void;
}[] = [
  { id: 'hopar', Section: HoparScreen, items: GROUP_ITEMS, second: SECOND_GROUP_ITEMS },
  { id: 'midjur', Section: MidjurScreen, items: CENTRE_ITEMS, second: SECOND_CENTRE_ITEMS },
  {
    id: 'handhverfur',
    Section: HandhverfurScreen,
    items: [...PAIR_ITEMS, ...USE_ITEMS],
    opening: (game) => {
      game.choose(DRUG_PREDICTION.options[0].label);
      expect(game.container.querySelector('[data-receptor]')).toBeNull();
      game.press('Sjá hvað gerist');
      expect(game.container.querySelector('[data-receptor]')).not.toBeNull();
      expect(game.container.textContent).toContain(DRUG_PREDICTION.explanation);
      game.press('Áfram');
    },
  },
];

function open({ Section, opening }: (typeof SECTIONS)[number]) {
  const onComplete = vi.fn();
  const { container } = render(<Section onComplete={onComplete} onBack={() => {}} />);
  const game = player(container);
  opening?.(game);
  game.press('Byrja');
  return { ...game, onComplete };
}

describe.each(SECTIONS)('$id', (section) => {
  const { id, items } = section;
  const enter = ENTER[id];

  it('counts every right answer', () => {
    const game = open(section);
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
    const game = open(section);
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
    const game = open(section);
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
    const game = open(section);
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
    const game = open(section);
    for (const item of items) {
      enter(game, item.id, true);
      game.press('Athuga');
      game.next();
    }
    game.press('Æfa aftur');
    expect(game.item()).toBe((section.second ?? items)[0].id);
  });
});

describe.each(SECTIONS.filter(({ second }) => second))('the second set of $id', (section) => {
  it('can be answered to the end, and the third run has the first set again', () => {
    const game = open(section);
    for (const items of [section.items, section.second!]) {
      for (const item of items) {
        expect(game.item()).toBe(item.id);
        ENTER[section.id](game, item.id, true);
        game.press('Athuga');
        expect(game.verdict(), item.id).toContain('Rétt!');
        game.next();
      }
      game.press('Æfa aftur');
    }
    expect(game.item()).toBe(section.items[0].id);
  });
});

describe('Fjórir ólíkir hópar', () => {
  it('names the four groups only once the answer is out', () => {
    const game = open(SECTIONS[0]);
    const boxes = () => game.container.querySelector('[data-groups]')!.textContent;
    expect(boxes()).toBe('????');
    ENTER.hopar(game, GROUP_ITEMS[0].id, false);
    game.press('Athuga');
    expect(boxes()).toBe('????');
    game.press('Reyna aftur');
    ENTER.hopar(game, GROUP_ITEMS[0].id, true);
    game.press('Athuga');
    expect(boxes()).toBe('CH₃BrCH₂CH₃H');
  });
});

describe('Hendnimiðjur', () => {
  it('stars the centres only once the answer is out', () => {
    const game = open(SECTIONS[1]);
    for (const item of CENTRE_ITEMS) {
      const stars = () =>
        (game.container.querySelector('[data-marking]')!.textContent!.match(/\*/g) ?? []).length;
      expect(stars(), item.id).toBe(0);
      ENTER.midjur(game, item.id, true);
      game.press('Athuga');
      expect(stars(), item.id).toBe(centresOf(moleculeOf(item)).length);
      game.next();
    }
  });

  it('takes either marks or the answer that there are none', () => {
    const game = open(SECTIONS[1]);
    mark(game, [1]);
    game.press('Engin hendnimiðja');
    expect(game.container.querySelectorAll('[data-marking] [aria-pressed="true"]')).toHaveLength(0);
    mark(game, [1]);
    expect(
      game.ui.getByRole('button', { name: 'Engin hendnimiðja' }).getAttribute('aria-pressed')
    ).toBe('false');
  });
});

describe('Handhverfur', () => {
  it('lets the model on the right be turned, until the answer is out', () => {
    const game = open(SECTIONS[2]);
    const right = () =>
      [...game.container.querySelectorAll('[role="img"]')].map((each) =>
        each.getAttribute('aria-label')
      );
    const before = right();
    game.press('Snúa');
    expect(right()[0]).toBe(before[0]);
    expect(right()[1]).not.toBe(before[1]);
    ENTER.handhverfur(game, PAIR_ITEMS[0].id, true);
    game.press('Athuga');
    expect(game.has('Snúa')).toBe(false);
    // The two lie alike in the answer.
    expect(right()[1]).toBe(right()[0]);
  });
});
