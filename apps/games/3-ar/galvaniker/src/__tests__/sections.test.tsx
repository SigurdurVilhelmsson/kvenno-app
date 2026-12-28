// @vitest-environment jsdom
import type { ReactNode } from 'react';

import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PracticeItem, SectionProps } from '@shared/components';

import { BilunScreen } from '../components/BilunScreen';
import { KeridScreen } from '../components/KeridScreen';
import { KerritunScreen } from '../components/KerritunScreen';
import { KerspennaScreen } from '../components/KerspennaScreen';
import { NernstScreen } from '../components/NernstScreen';
import { OxararScreen } from '../components/OxararScreen';
import { TaeringScreen } from '../components/TaeringScreen';
import { BILUN_ITEMS } from '../data/bilun';
import { KERID_ITEMS } from '../data/kerid';
import { KERRITUN_ITEMS } from '../data/kerritun';
import { KERSPENNA_ITEMS } from '../data/kerspenna';
import { NERNST_ITEMS } from '../data/nernst';
import { OXARAR_ITEMS } from '../data/oxarar';
import { TAERING_ITEMS } from '../data/taering';
import { clockPastNextGuard } from './next-guard-clock';
import { player } from './play';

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

const SECTIONS: {
  name: string;
  Section: (props: SectionProps) => ReactNode;
  items: readonly PracticeItem[];
  /** Whether a teaching page stands before the first item. */
  taught: boolean;
}[] = [
  { name: 'Kerið', Section: KeridScreen, items: KERID_ITEMS, taught: true },
  { name: 'Kerritun', Section: KerritunScreen, items: KERRITUN_ITEMS, taught: true },
  { name: 'Oxarar', Section: OxararScreen, items: OXARAR_ITEMS, taught: true },
  { name: 'Kerspenna', Section: KerspennaScreen, items: KERSPENNA_ITEMS, taught: true },
  { name: 'Nernst', Section: NernstScreen, items: NERNST_ITEMS, taught: true },
  { name: 'Tæring', Section: TaeringScreen, items: TAERING_ITEMS, taught: true },
  { name: 'Bilun', Section: BilunScreen, items: BILUN_ITEMS, taught: false },
];

function open({ Section, taught }: (typeof SECTIONS)[number]) {
  const onComplete = vi.fn();
  const { container } = render(<Section onComplete={onComplete} onBack={() => {}} />);
  const game = player(container);
  if (taught) game.press('Byrja');
  return { container, onComplete, ...game };
}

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
  const at = (id: string) => {
    const game = open(SECTIONS[3]);
    for (const item of KERSPENNA_ITEMS) {
      if (item.id === id) return game;
      game.enter(item);
      game.press('Athuga');
      game.next();
    }
    throw new Error(id);
  };

  it('that is not a number is asked for again, with no try used', () => {
    const game = open(SECTIONS[3]);
    fireEvent.change(game.ui.getByRole('textbox'), { target: { value: 'eitt' } });
    game.press('Athuga');
    expect(game.verdict()).toBe('');
    expect(game.ui.getByRole('alert').textContent).toContain('Skrifaðu tölu í reitinn');
    game.enter(KERSPENNA_ITEMS[0], false);
    expect(game.ui.queryByRole('alert')).toBeNull();
    game.press('Athuga');
    expect(game.has('Reyna aftur')).toBe(true);
  });

  it('with a power of ten needs both of its fields', () => {
    const game = at('k-ni-sn');
    const check = game.ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    const [mantissa, power] = game.ui.getAllByRole('textbox');
    fireEvent.change(mantissa, { target: { value: '1,1' } });
    expect(check.disabled).toBe(true);
    fireEvent.change(power, { target: { value: '4' } });
    expect(check.disabled).toBe(false);
    game.press('Athuga');
    expect(game.verdict()).toContain('Rétt!');
  });
});

describe('a line of kerritun', () => {
  const line = (game: ReturnType<typeof open>) =>
    game.container.querySelector('[data-line]')!.textContent;
  const atFirst = () => {
    const game = open(SECTIONS[1]);
    game.enter(KERRITUN_ITEMS[0]);
    game.press('Athuga');
    game.next();
    return game;
  };

  it('uses each substance once and a sign as often as it is pressed', () => {
    const game = atFirst();
    game.setLine(['Zn', '|', 'Zn', '|']);
    expect(line(game)).toBe('Zn | |');
    game.press('Taka síðasta');
    expect(line(game)).toBe('Zn |');
    game.setLine([]);
    expect(line(game)).toContain('Ýttu á');
  });

  it('can be checked once four substances stand in it, and is held while it is judged', () => {
    const game = atFirst();
    const check = () => game.ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    game.setLine(['Cu', '|', 'Cu²⁺', '||', 'Zn²⁺']);
    expect(check().disabled).toBe(true);
    game.press('eitt strik');
    game.press('Zn');
    expect(check().disabled).toBe(false);
    game.press('Athuga');
    expect(game.verdict()).toContain('röðin er öfug');
    game.press('Taka síðasta');
    expect(line(game)).toBe('Cu | Cu²⁺ || Zn²⁺ | Zn');
  });

  it('is read out with the names of its signs', () => {
    const game = atFirst();
    game.setLine(['Zn', '|', 'Zn²⁺', '||']);
    expect(game.ui.getByRole('status', { name: 'Zn eitt strik Zn²⁺ tvö strik' })).toBeTruthy();
  });
});
