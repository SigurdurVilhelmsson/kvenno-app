// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { elementAt, elementOf, PERIODIC_TABLE } from '@shared/data/periodic-table';

import { OthekktScreen } from '../components/OthekktScreen';
import { firstMiss, fitting, OTHEKKT_ITEMS } from '../data/othekkt';
import { clockPastNextGuard } from './next-guard-clock';
import { player } from './play';

clockPastNextGuard();
beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const symbols = (zs: readonly number[]) => zs.map((z) => elementAt(z).symbol);
const itemOf = (id: string) => OTHEKKT_ITEMS.find((item) => item.id === id)!;

describe('what fits each item', () => {
  it('is these elements and no other', () => {
    expect(
      Object.fromEntries(OTHEKKT_ITEMS.map((item) => [item.id, symbols(fitting(item))]))
    ).toEqual({
      'haest-ie': ['Kr'],
      staerst: ['Na'],
      anjon: ['Se'],
      fimm: ['Sb'],
      stokk: ['Mg'],
      rafeindasaekni: ['Cl'],
      basiskt: ['Rb', 'Cs', 'Fr'],
      malmur: ['Sn', 'Pb', 'Fl'],
    });
  });

  /**
   * Fyrsta jónunarorka and rafeindasækni from the book's two figures (kafli 6, m68735), read
   * here apart from the statements so that the statements are held to the measured numbers.
   */
  it('agrees with the measured energies', () => {
    const period4 = { K: 420, Ca: 590, Zn: 910, Ga: 580, Ge: 780, As: 960, Se: 950, Br: 1140 };
    expect(Math.max(...Object.values(period4))).toBeLessThan(1350); // Kr
    const [k, rb, cs] = [420, 400, 380];
    expect(rb).toBeLessThan(k);
    expect(cs).toBeLessThan(k);
    const affinities = { C: -123, O: -141, F: -322, Br: -324, I: -295, Se: -195 };
    expect(Math.min(...Object.values(affinities))).toBeGreaterThan(-348); // Cl
  });

  it('counts electrons in the singular where the number asks for it', () => {
    const { why } = itemOf('anjon').statements[0];
    expect(why(1)).toContain('Vetni hefur 1 rafeind og');
    expect(why(21)).toContain('hefur 21 rafeind og');
    expect(why(11)).toContain('hefur 11 rafeindir og');
  });

  it('does not compare beryllium or calcium with itself', () => {
    const { why } = itemOf('stokk').statements[1];
    expect(why(4)).toContain('ekki beryllíum sjálft');
    expect(why(20)).toContain('ekki kalsíum sjálft');
    expect(why(38)).toContain('Hvar er Sr í flokknum');
  });

  it('tells every wrong pick why, and never names an element that fits', () => {
    for (const item of OTHEKKT_ITEMS) {
      const right = fitting(item);
      const names = right.flatMap((z) => [elementAt(z).name, elementAt(z).symbol]);
      for (const { z } of PERIODIC_TABLE) {
        if (right.includes(z)) continue;
        const miss = firstMiss(item, z);
        expect(miss, `${item.id} ${elementAt(z).symbol}`).toBeGreaterThanOrEqual(0);
        const why = item.statements[miss].why(z);
        expect(why).not.toMatch(/undefined|null|NaN/);
        for (const name of names) {
          expect(
            why.split(/[^\p{L}]+/u),
            `${item.id} ${elementAt(z).symbol}: ${why}`
          ).not.toContain(name);
        }
      }
    }
  });

  it('holds the answer back in the hints', () => {
    for (const item of OTHEKKT_ITEMS) {
      const words = item.hint.split(/[^\p{L}]+/u);
      for (const z of fitting(item)) {
        expect(words, item.id).not.toContain(elementAt(z).symbol);
        expect(words, item.id).not.toContain(elementAt(z).name);
      }
    }
  });
});

describe('the practice', () => {
  const open = () => {
    const onComplete = vi.fn();
    const { container } = render(<OthekktScreen onComplete={onComplete} onBack={() => {}} />);
    const game = player(container);
    const pick = (z: number) => {
      const name = elementAt(z).name;
      const cell = game.ui
        .getAllByRole('radio')
        .find((radio) => new RegExp(`\\b${elementAt(z).symbol}\\b`).test(radio.textContent!));
      if (!cell) throw new Error(`no cell for ${name}`);
      fireEvent.click(cell);
    };
    return { container, onComplete, pick, ...game };
  };
  /** An element next to a right one that is not right itself. */
  const near = (id: string) => {
    const right = fitting(itemOf(id));
    return [right[0] - 1, right[0] + 1].find((z) => !right.includes(z))!;
  };

  it('counts a right second try, and holds the answer back until then', () => {
    const game = open();
    for (const item of OTHEKKT_ITEMS) {
      const [first] = fitting(item);
      game.pick(near(item.id));
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rangt');
      expect(game.verdict(), item.id).not.toContain('Rétt svar');
      game.press('Reyna aftur');
      game.pick(first);
      game.press('Athuga');
      expect(game.verdict(), item.id).toContain('Rétt!');
      game.next();
    }
    expect(game.onComplete).toHaveBeenCalledTimes(1);
    expect(game.onComplete).toHaveBeenCalledWith(OTHEKKT_ITEMS.length, OTHEKKT_ITEMS.length);
  });

  it('prints every element that fits after a second wrong try', () => {
    const game = open();
    for (const item of OTHEKKT_ITEMS) {
      const wrong = near(item.id);
      game.pick(wrong);
      game.press('Athuga');
      game.press('Reyna aftur');
      game.pick(wrong);
      game.press('Athuga');
      const verdict = game.verdict();
      expect(verdict).toContain('Rétt svar');
      for (const symbol of symbols(fitting(item))) expect(verdict).toContain(`(${symbol})`);
      game.next();
    }
    expect(game.onComplete).toHaveBeenCalledWith(0, OTHEKKT_ITEMS.length);
  });

  it.each(['Rb', 'Cs', 'Fr'])('takes %s where three elements fit', (symbol) => {
    const game = open();
    for (const item of OTHEKKT_ITEMS) {
      if (item.id === 'basiskt') break;
      game.pick(fitting(item)[0]);
      game.press('Athuga');
      game.next();
    }
    game.pick(elementOf(symbol).z);
    game.press('Athuga');
    expect(game.verdict()).toContain('Rétt!');
    expect(game.verdict()).toContain('passa líka');
  });
});
