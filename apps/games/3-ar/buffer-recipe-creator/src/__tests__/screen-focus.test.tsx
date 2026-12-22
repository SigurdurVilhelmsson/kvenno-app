// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
import App from '../App';
import { BufferCapacityVisualization } from '../components/BufferCapacityVisualization';

/**
 * Where focus goes, and where the page is.
 *
 * The button a student presses is gone a moment later ("Athuga" gives way to
 * the verdict's row, a menu card to a level), so each change of screen puts
 * focus somewhere that says what happened: the verdict after a check, the
 * field or the choice after "Reyna aftur", the new heading after a change of
 * screen. A screen reader follows focus, and so does the browser's scroll.
 * Every scroll goes through the shared helpers in `@shared/utils`.
 *
 * The buffer-capacity curve at the foot of the file is the one drawing here
 * that is laid out by its measured width.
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
const scrolls = () => vi.mocked(window.scrollBy).mock.calls.length;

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
    fireEvent.click(screen.getByRole('button', { name: /Stig 3:/ }));
    expect(window.scrollBy).toHaveBeenCalledWith({ top: -500, behavior: 'auto' });
    await settle();
    expect(focused()?.textContent).toBe('Frá massa til rúmmála');
  });

  it('"Byrja" opens the first problem at the top, with the level\'s name focused', async () => {
    openLevel3();
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    await settle();
    expect(focused()).toBe(screen.getByRole('heading', { level: 1 }));
    expect(focused()?.textContent).toBe('Stig 3: Hönnun');
  });

  it('the result opens with its heading focused, and the menu with the next level card', async () => {
    render(<App />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /Stig 1:/ }));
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
    expect(focused()).toBe(screen.getByRole('button', { name: /Stig 2:/ }));
  });
});

describe('the buffer-capacity curve on a narrow screen', () => {
  function renderCurve(width: number) {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width);
    const { container } = render(
      <BufferCapacityVisualization pKa={4.74} acidConc={0.05} baseConc={0.05} totalConc={0.1} />
    );
    const svg = container.querySelector('svg[role="img"]') as SVGSVGElement;
    const tick = within(svg as unknown as HTMLElement).getByText('3,7');
    return { svg, tick };
  }

  it('draws pixel for pixel with 12 px ticks when the column is narrow', () => {
    const { svg, tick } = renderCurve(260);
    expect(svg.getAttribute('viewBox')).toBe('0 0 260 194');
    expect(tick.getAttribute('font-size')).toBe('12');
  });

  it('scrolls the buffer-versus-water comparison into view when it opens below the screen', () => {
    const { container } = render(
      <BufferCapacityVisualization pKa={4.74} acidConc={0.05} baseConc={0.05} totalConc={0.1} />
    );
    fireEvent.click(
      within(container).getByRole('button', { name: 'Bæta við 0,01 M sterkri sýru' })
    );
    top = 900;
    fireEvent.click(within(container).getByRole('button', { name: /Sýna samanburð við vatn/ }));
    expect(scrolls()).toBe(1);
  });

  it('keeps the desktop drawing unchanged in a wide column', () => {
    const { svg, tick } = renderCurve(800);
    expect(svg.getAttribute('viewBox')).toBe('0 0 320 160');
    expect(tick.getAttribute('font-size')).toBe('9');
  });
});
