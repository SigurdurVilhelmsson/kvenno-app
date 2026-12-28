import type { ReactNode } from 'react';

import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PracticeItem, SectionProps } from '../components';
import { clockPastNextGuard } from './next-guard-clock';
import { player, type AnswerCustom } from './play';

export interface SectionCase {
  name: string;
  Section: (props: SectionProps) => ReactNode;
  items: readonly PracticeItem[];
  /** Whether a teaching page stands before the first item. */
  taught: boolean;
}

/** What every test that plays a part needs: a clock past the double-tap guard, and no scrolling. */
export function setUpPlay(): void {
  clockPastNextGuard();
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
  });
  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
  });
}

/** Opens a counted section at its first item. */
export function openSection({ Section, taught }: SectionCase, answerCustom?: AnswerCustom) {
  const onComplete = vi.fn();
  const { container } = render(<Section onComplete={onComplete} onBack={() => {}} />);
  const game = player(container, answerCustom);
  if (taught) game.press('Byrja');
  return { container, onComplete, ...game };
}

/** Plays every counted section of a game through its real buttons, right and wrong. */
export function checkSections(sections: readonly SectionCase[], answerCustom?: AnswerCustom): void {
  describe.each(sections)('$name', (section) => {
    const { items } = section;
    const open = () => openSection(section, answerCustom);

    it('counts every right answer', () => {
      const game = open();
      for (const item of items) {
        expect(game.container.querySelector('[data-item]')!.getAttribute('data-item')).toBe(
          item.id
        );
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
      const game = open();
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
      const game = open();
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
      const game = open();
      // Read piece by piece: joined, a sentence's full stop would meet a picture's first number.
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
}

/** Opens each card of a game's menu, and holds the part's own title to the one on the card. */
export function checkMenu(App: () => ReactNode, parts: number): void {
  describe('the menu', () => {
    it('opens each part under the name on its card, and says Stig nowhere', () => {
      const { container } = render(<App />);
      const game = player(container);
      expect(container.textContent).not.toMatch(/\bstig(i|s|um|a)?\b/i);
      const card = (id: string) =>
        container.querySelector<HTMLButtonElement>(`[data-level-card="${id}"]`)!;
      const ids = [...container.querySelectorAll('[data-level-card]')].map((c) =>
        c.getAttribute('data-level-card')!
      );
      expect(ids).toHaveLength(parts);
      for (const id of ids) {
        const text = card(id).textContent!;
        fireEvent.click(card(id));
        const name = game.ui.getByRole('heading', { level: 1 }).textContent!;
        expect(text, id).toContain(name);
        game.press(/Til baka/);
      }
    });
  });
}
