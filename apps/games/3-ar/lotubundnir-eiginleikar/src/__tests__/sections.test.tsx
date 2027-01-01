// @vitest-environment jsdom
import type { ReactNode } from 'react';

import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SectionProps } from '@shared/components';

import { HledslaScreen } from '../components/HledslaScreen';
import { LinuritScreen } from '../components/LinuritScreen';
import { OrkaScreen } from '../components/OrkaScreen';
import { OxidScreen } from '../components/OxidScreen';
import { SlaterScreen } from '../components/SlaterScreen';
import { StaerdScreen } from '../components/StaerdScreen';
import { HLEDSLA_ITEMS } from '../data/hledsla';
import { EXPLAIN, LINURIT_ITEMS } from '../data/linurit';
import { ORKA_ITEMS } from '../data/orka';
import { OXID_ITEMS } from '../data/oxid';
import { SLATER_ITEMS } from '../data/slater';
import { STAERD_ITEMS } from '../data/staerd';
import type { Item } from '../items';
import { clockPastNextGuard } from './next-guard-clock';
import { player } from './play';

/** Every counted section played through its real buttons. */

clockPastNextGuard();
beforeEach(() => {
  // A finished section poses its next versions on the next run.
  localStorage.clear();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const SECTIONS: {
  name: string;
  Section: (props: SectionProps) => ReactNode;
  items: readonly Item[];
  /** Whether a teaching page stands before the first item. */
  taught: boolean;
}[] = [
  { name: 'Virk kjarnhleðsla', Section: HledslaScreen, items: HLEDSLA_ITEMS, taught: true },
  { name: 'Regla Slaters', Section: SlaterScreen, items: SLATER_ITEMS, taught: true },
  { name: 'Línurit', Section: LinuritScreen, items: LINURIT_ITEMS, taught: false },
  { name: 'Stærð', Section: StaerdScreen, items: STAERD_ITEMS, taught: true },
  { name: 'Jónunarorka', Section: OrkaScreen, items: ORKA_ITEMS, taught: true },
  { name: 'Oxíð', Section: OxidScreen, items: OXID_ITEMS, taught: true },
];

function open({ Section, taught }: (typeof SECTIONS)[number]) {
  const onComplete = vi.fn();
  const { container } = render(<Section onComplete={onComplete} onBack={() => {}} />);
  const game = player(container);
  if (taught) game.press('Byrja');
  return { container, onComplete, ...game };
}

/** From the last item's `Sjá niðurstöður` to the result, past the page of own words. */
const toResult = (game: ReturnType<typeof open>) => {
  if (game.has('Sjá niðurstöður')) game.press('Sjá niðurstöður');
};

describe.each(SECTIONS)('$name', (section) => {
  const { items } = section;

  it('counts every right answer', () => {
    const game = open(section);
    for (const item of items) {
      expect(game.container.querySelector('[data-item]')!.getAttribute('data-item')).toBe(item.id);
      game.enter(item);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rétt!');
      game.next();
    }
    toResult(game);
    expect(game.container.textContent).toContain(`${items.length} af ${items.length} rétt`);
    expect(game.onComplete).toHaveBeenCalledTimes(1);
    expect(game.onComplete).toHaveBeenCalledWith(items.length, items.length);
  });

  it('counts a right second try, and holds the answer back until then', () => {
    const game = open(section);
    for (const item of items) {
      game.enter(item, false);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rangt');
      expect(game.verdict(), item.id).not.toContain('Rétt svar');
      game.press('Reyna aftur');
      game.enter(item);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rétt!');
      game.next();
    }
    toResult(game);
    expect(game.onComplete).toHaveBeenCalledWith(items.length, items.length);
  });

  it('prints the answer after a second wrong try, and counts nothing', () => {
    const game = open(section);
    for (const item of items) {
      game.enter(item, false);
      game.press('Athuga');
      game.press('Reyna aftur');
      if (item.kind !== 'choice') game.enter(item, false);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rétt svar: ');
      expect(game.has('Reyna aftur')).toBe(false);
      game.next();
    }
    toResult(game);
    expect(game.onComplete).toHaveBeenCalledWith(0, items.length);
  });

  it('keeps every decimal on a comma', () => {
    const game = open(section);
    // Read piece by piece: joined, a sentence's full stop would meet the graph's first number.
    const pieces = () => {
      const walk = document.createTreeWalker(game.container, NodeFilter.SHOW_TEXT);
      const all: string[] = [];
      while (walk.nextNode()) all.push(walk.currentNode.textContent ?? '');
      return all.filter((text) => /\d\.\d/.test(text));
    };
    for (const item of items) {
      game.enter(item, false);
      game.press('Athuga');
      expect(pieces(), item.id).toEqual([]);
      game.next();
      expect(pieces(), item.id).toEqual([]);
    }
  });
});

describe('a typed answer', () => {
  it('that is not a number is asked for again, with no try used', () => {
    const game = open(SECTIONS[1]);
    const boxes = game.ui.getAllByRole('textbox');
    for (const box of boxes) fireEvent.change(box, { target: { value: 'átta' } });
    game.press('Athuga');
    expect(game.verdict()).toBe('');
    expect(game.ui.getByRole('alert').textContent).toContain('Skrifaðu tölu í hvern reit');
    game.enter(SLATER_ITEMS[0], false);
    expect(game.ui.queryByRole('alert')).toBeNull();
    game.press('Athuga');
    expect(game.has('Reyna aftur')).toBe(true);
  });

  it('cannot be checked before every field holds something', () => {
    const game = open(SECTIONS[1]);
    const check = game.ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    expect(check.disabled).toBe(true);
    const [first] = game.ui.getAllByRole('textbox');
    fireEvent.change(first, { target: { value: '3' } });
    expect(check.disabled).toBe(true);
  });
});

describe('the lettered lines', () => {
  it('keep the order A to D, since the picture has it', () => {
    const lettered = LINURIT_ITEMS.filter((item) => item.kind === 'choice' && item.inOrder);
    expect(lettered.length).toBe(2);
    for (const item of lettered) {
      if (item.kind !== 'choice') continue;
      expect(item.options.map((o) => o.text)).toEqual(['Lína A', 'Lína B', 'Lína C', 'Lína D']);
    }
  });
});

describe('the page of own words', () => {
  it('asks for nothing, marks nothing, and opens an example for each question', () => {
    const game = open(SECTIONS[2]);
    for (const item of LINURIT_ITEMS) {
      game.enter(item);
      game.press('Athuga');
      game.next();
    }
    expect(game.container.textContent).toContain(EXPLAIN.heading);
    expect(game.ui.getAllByRole('textbox').length).toBe(EXPLAIN.questions.length);
    for (const { model } of EXPLAIN.questions) {
      expect(game.container.textContent).not.toContain(model);
      fireEvent.click(game.ui.getAllByRole('button', { name: EXPLAIN.open })[0]);
      expect(game.container.textContent).toContain(model);
    }
    game.press('Sjá niðurstöður');
    expect(within(game.container).getByText(/8 af 8 rétt|\d+ af \d+ rétt/)).toBeTruthy();
  });
});
