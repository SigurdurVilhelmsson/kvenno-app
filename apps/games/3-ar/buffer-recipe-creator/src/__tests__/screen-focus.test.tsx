// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { clockPastNextGuard } from './next-guard-clock';
import {
  RATIO,
  WRONG,
  field,
  onward,
  openLevel2,
  openLevel3,
  pick,
  playDirection,
  playLevel2,
  playRatio,
  press,
  truth2,
  truth3,
  type,
  typed,
  wrongDirection,
} from './play';

/**
 * Where focus goes, and where the page is.
 *
 * The button a student presses is gone a moment later ("Athuga" gives way to
 * the verdict's row, a menu card to a level), so each change of screen puts
 * focus somewhere that says what happened: the verdict after a check, the
 * field or the choice after "Reyna aftur", the new heading after a change of
 * screen. A screen reader follows focus, and so does the browser's scroll.
 * Every scroll goes through the shared helpers in `@shared/utils`.
 */

clockPastNextGuard();

let top = 0;

function rectWithTop(at: number): DOMRect {
  return {
    top: at,
    bottom: at + 100,
    left: 0,
    right: 100,
    width: 100,
    height: 100,
    x: 0,
    y: at,
    toJSON: () => ({}),
  } as DOMRect;
}

beforeEach(() => {
  top = 0;
  localStorage.clear();
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => rectWithTop(top));
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** A frame, for the reveal and the focus that follow a check; or a screen's fade. */
const settle = (ms = 40) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

const focused = () => document.activeElement as HTMLElement | null;
const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' });

describe('after a check', () => {
  it('focus is on the verdict of a wrong choice, and on the first choice after "Reyna aftur"', async () => {
    const puzzle = openLevel2();
    pick(wrongDirection(truth2(puzzle).direction));
    press('Athuga');
    await settle();
    expect(focused()).toBe(verdict());
    expect(verdict().textContent).toContain('Rangt');
    press('Reyna aftur');
    await settle();
    expect(focused()?.getAttribute('role')).toBe('radio');
    expect(focused()).toBe(screen.getAllByRole('radio')[0]);
  });

  it('focus is on the verdict of a wrong number, and back in its field after "Reyna aftur"', async () => {
    const puzzle = openLevel2();
    playDirection(puzzle);
    type(RATIO, WRONG);
    press('Athuga');
    await settle();
    expect(focused()).toBe(verdict());
    press('Reyna aftur');
    await settle();
    expect(focused()).toBe(field(RATIO));
  });

  it('focus is on the verdict of the step that now stands, above the step it opened', async () => {
    const puzzle = openLevel2();
    playDirection(puzzle);
    await settle();
    expect(focused()).toBe(verdict());
    expect(verdict().textContent).toContain('Rétt!');
    const heading = screen.getByRole('heading', { level: 3, name: /^Skref 2 af 3/ });
    expect(
      verdict().compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('focus stays in the field when the entry cannot be read', async () => {
    const puzzle = openLevel2();
    playDirection(puzzle);
    await settle();
    field(RATIO).focus();
    type(RATIO, 'abc');
    press('Athuga');
    await settle();
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })?.textContent ?? '').not.toContain(
      'Rangt'
    );
    expect(focused()).toBe(field(RATIO));
  });

  it('focus is on the last verdict, never on "Næsta"', async () => {
    const puzzle = openLevel3();
    const t = truth3(puzzle);
    playRatio(t.ratio);
    type('Mól sýru', typed(t.acidMoles, 6));
    type('Mól basa', typed(t.baseMoles, 6));
    press('Athuga');
    type('Rúmmál sýru', typed(t.acidVolume));
    type('Rúmmál basa', typed(t.baseVolume));
    press('Athuga');
    await settle();
    expect(focused()).toBe(verdict());
    expect(focused()).not.toBe(screen.getByRole('button', { name: 'Næsta' }));
  });
});

describe('a new problem and a new screen', () => {
  it('"Næsta" focuses the new problem\'s heading', async () => {
    const puzzle = openLevel2();
    playLevel2(puzzle);
    onward();
    await settle();
    const heading = document.querySelector('[data-item-start]') as HTMLElement;
    expect(heading).toBeTruthy();
    expect(focused()).toBe(heading);
  });

  it('a level opens at the top with its heading focused, and not on first load', async () => {
    // The menu scrolled half a screen down, as it is when a lower card is tapped.
    top = -500;
    render(<App />);
    expect(window.scrollBy).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /3\. Stuðpúði úr birgðalausnum/ }));
    expect(window.scrollBy).toHaveBeenCalledWith({ top: -500, behavior: 'auto' });
    await settle();
    expect(focused()?.textContent).toBe('Frá massa til rúmmáls');
  });

  it('"Byrja" opens the first problem at the top, with the level\'s name focused', async () => {
    openLevel3();
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    await settle();
    expect(focused()).toBe(screen.getByRole('heading', { level: 1 }));
    expect(focused()?.textContent).toBe('3. Stuðpúði úr birgðalausnum');
  });

  it('the result opens with its heading focused, and the menu with the next level card', async () => {
    render(<App />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /1\. Hugmyndin/ }));
    await settle();
    for (let task = 0; task < 6; task += 1) {
      const forward = () => screen.getByRole('button', { name: 'Áfram' }) as HTMLButtonElement;
      for (let taps = 0; forward().disabled && taps < 30; taps += 1) {
        const low = (screen.getByRole('status').textContent ?? '').includes('of lágt');
        press(low ? 'Bæta við basasameind' : 'Fjarlægja basasameind');
      }
      fireEvent.click(forward());
    }
    await settle();
    expect(document.querySelector('[data-result]')?.textContent).toBe('Lokið');
    expect(focused()?.tagName).toMatch(/^H\d$/);
    press('Til baka í valmynd');
    await settle(300);
    expect(focused()).toBe(
      screen.getByRole('button', { name: /2\. Henderson-Hasselbalch-jafnan/ })
    );
  });
});
