// @vitest-environment jsdom
import type { ReactNode } from 'react';

import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SectionProps } from '@shared/components/Sections';

import { AefingScreen } from '../components/AefingScreen';
import { AminoScreen } from '../components/AminoScreen';
import { HledslaScreen } from '../components/HledslaScreen';
import { PeptidScreen } from '../components/PeptidScreen';
import type { Item } from '../components/tasks';
import { UmbrotScreen } from '../components/UmbrotScreen';
import { SEARCH } from '../data/hledsla';
import { peptideBonds, TWO } from '../data/peptid';
import { EGG } from '../data/umbrot';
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
const predicted = (game: Player, { options, explanation }: typeof TWO | typeof EGG) => {
  game.choose(options[0].label);
  expect(game.container.textContent).not.toContain(explanation);
  game.press('Sjá hvað gerist');
  expect(game.container.textContent).toContain(explanation);
  game.press('Áfram');
  game.press('Byrja');
};

/** The slider moved to a pH and let go there. */
const setPH = (game: Player, pH: number) => {
  const slider = game.ui.getByRole('slider');
  fireEvent.change(slider, { target: { value: String(pH) } });
  slider.dispatchEvent(new Event('change', { bubbles: true }));
};
const searched = (game: Player) => {
  for (const name of ['Alanín', 'Lýsín']) {
    game.press(name);
    act(() => setPH(game, 1));
    act(() => setPH(game, 13));
  }
  game.choose(SEARCH.rules.find(({ reply }) => reply === null)!.text);
  game.press('Áfram');
  game.press('Byrja');
};

const SECTIONS: {
  id: keyof typeof ITEMS;
  Section: (props: SectionProps) => ReactNode;
  /** What stands before the first item. */
  opening: (game: Player) => void;
}[] = [
  { id: 'aminosyrur', Section: AminoScreen, opening: (game) => game.press('Byrja') },
  { id: 'hledsla', Section: HledslaScreen, opening: searched },
  { id: 'peptid', Section: PeptidScreen, opening: (game) => predicted(game, TWO) },
  { id: 'umbrot', Section: UmbrotScreen, opening: (game) => predicted(game, EGG) },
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

describe('Amínósýrur', () => {
  it('names the drawn amino acid only once the answer is out', () => {
    const game = open(section('aminosyrur'));
    const [first, second] = ITEMS.aminosyrur;
    answer(game, first, true);
    game.press('Athuga');
    game.next();
    if (second.kind !== 'class') throw new Error('not a class');
    const { name } = second.amino;
    const inside = () => game.container.innerHTML.toLowerCase().includes(name);
    expect(inside()).toBe(false);
    answer(game, second, false);
    game.press('Athuga');
    expect(inside()).toBe(false);
    game.press('Reyna aftur');
    answer(game, second, true);
    game.press('Athuga');
    expect(inside()).toBe(true);
  });
});

describe('Hleðsla og pH', () => {
  const start = () => {
    const { container } = render(<HledslaScreen onComplete={() => {}} onBack={() => {}} />);
    return player(container);
  };
  const charge = (game: Player) =>
    game.container.querySelector('[data-charge]')!.getAttribute('data-charge');
  const asked = (game: Player) => game.container.querySelector('[data-question]') !== null;

  it('shows the charge at any pH and keeps a point for each pH tried', () => {
    const game = start();
    expect(charge(game)).toBe('0,0');
    act(() => setPH(game, 1));
    expect(charge(game)).toBe('+1,0');
    act(() => setPH(game, 13));
    expect(charge(game)).toBe('−1,0');
    expect(game.container.querySelectorAll('[data-point]')).toHaveLength(3);
    game.press('Aspartínsýra');
    expect(charge(game)).toBe('−2,0');
    expect(game.container.querySelectorAll('[data-point]')).toHaveLength(1);
  });

  it('asks once two amino acids have been both plus and minus, however the last one is reached', () => {
    const game = start();
    act(() => setPH(game, 1));
    act(() => setPH(game, 13));
    game.press('Lýsín');
    expect(asked(game)).toBe(false);
    act(() => setPH(game, 1));
    expect(asked(game)).toBe(true);
    cleanup();

    const other = start();
    act(() => setPH(other, 1));
    other.press('Aspartínsýra');
    act(() => setPH(other, 13));
    expect(asked(other)).toBe(false);
    other.press('Alanín');
    expect(asked(other)).toBe(true);
  });

  it('does not ask while the slider is still held', () => {
    const game = start();
    act(() => setPH(game, 1));
    act(() => setPH(game, 13));
    game.press('Lýsín');
    const slider = game.ui.getByRole('slider');
    fireEvent.input(slider, { target: { value: '1' } });
    expect(charge(game)).toBe('+1,9');
    expect(asked(game)).toBe(false);
  });

  it('answers each wrong rule with something to try', () => {
    const game = start();
    act(() => setPH(game, 1));
    act(() => setPH(game, 13));
    game.press('Lýsín');
    act(() => setPH(game, 1));
    for (const { text, reply } of SEARCH.rules.filter((rule) => rule.reply)) {
      game.choose(text);
      expect(game.container.textContent).toContain(reply);
      expect(game.has('Áfram')).toBe(false);
    }
  });
});

describe('Peptíð', () => {
  it('keeps the marks for the second try, and shows the bonds once they may be shown', () => {
    const game = open(section('peptid'));
    const [item] = ITEMS.peptid;
    if (item.kind !== 'mark') throw new Error('not marked');
    const marked = () =>
      [...game.container.querySelectorAll('[data-marking] [aria-pressed="true"]')].map((bond) =>
        bond.getAttribute('data-bond')
      );
    mark(game, ['oxo0']);
    game.press('Athuga');
    expect(game.verdict()).toContain('C=O var í karboxýlhópnum');
    game.press('Reyna aftur');
    expect(marked()).toEqual(['oxo0']);
    game.press('Athuga');
    expect(marked()).toEqual(peptideBonds(item.peptide));
  });
});
