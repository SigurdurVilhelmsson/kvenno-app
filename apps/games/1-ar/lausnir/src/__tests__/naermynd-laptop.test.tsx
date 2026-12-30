import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { WIDE_QUERY } from '@shared/utils';

import { NaermyndElectrolytes } from '../components/NaermyndElectrolytes';
import { PREDICTION, STEPS } from '../data/naermynd-steps';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * Rafkleyfi's Nærmynd on a laptop (Siggi, 2026-12-24: a scene needed scrolling to be seen whole,
 * and the page jumped on `Áfram`). A scene is one grid that fits the window: the beaker, its
 * key and its amounts on the left, the title, equation, text and step row on the right; the
 * last scene's three beakers keep the full width over its text and step row. Each step puts the
 * grid's top back under the window's, so the row stands in one place.
 * `e2e/naermynd-laptop.spec.ts` measures that in a browser; here the parts are held to their
 * places.
 */

// `Áfram` ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

const narrow = window.matchMedia;
function laptop() {
  window.matchMedia = vi.fn((query: string) => ({
    matches: query === WIDE_QUERY,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  cleanup();
  window.matchMedia = narrow;
  vi.restoreAllMocks();
});

/** Nærmynd at its scenes: the opening prediction made and left with `Áfram`. */
function scenes() {
  const view = render(<NaermyndElectrolytes onBack={() => {}} />);
  const ui = within(view.container);
  const label = PREDICTION.options.find((o) => o.id === PREDICTION.outcome)!.label;
  fireEvent.click(ui.getByRole('radio', { name: label }));
  fireEvent.click(ui.getByRole('button', { name: 'Sjá hvað gerist' }));
  fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
  return { ...view, ui };
}

const scene = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-scene]');
const amounts = (container: HTMLElement) =>
  [...container.querySelectorAll('table tr')].map((tr) =>
    [...tr.children].map((cell) => cell.textContent)
  );
const key = (container: HTMLElement) =>
  [...container.querySelectorAll('ul li')].map((li) => li.textContent);

describe('Rafkleyfi Nærmynd on a laptop', () => {
  beforeEach(laptop);

  it('holds the title, beakers, key, amounts, text and step row of every scene in one grid', () => {
    const { container, ui } = scenes();
    for (let i = 0; i < STEPS.length; i++) {
      const grid = scene(container);
      expect(grid, STEPS[i].title).toBeTruthy();
      const inside = within(grid!);
      expect(inside.getByRole('heading', { level: 3 }).textContent).toBe(
        `${i + 1}. ${STEPS[i].title}`
      );
      expect(inside.getAllByRole('img')).toHaveLength(STEPS[i].beakers.length);
      expect(inside.getByRole('table')).toBeTruthy();
      expect(key(grid!).length).toBeGreaterThan(0);
      for (const equation of STEPS[i].equations) {
        expect(grid!.textContent).toContain(equation.split(' ')[0]);
      }
      expect(inside.getByRole('button', { name: 'Fyrra skref' })).toBeTruthy();
      const last = i === STEPS.length - 1;
      const on = inside.getByRole('button', { name: last ? 'Til baka í valmynd' : 'Áfram' });
      // The whole card holds nothing after the grid: the step row is the scene's last line.
      expect(grid!.parentElement!.lastElementChild).toBe(grid);
      if (!last) fireEvent.click(on);
    }
    expect(scene(container)!.contains(ui.getByRole('navigation', { name: 'Skref' }))).toBe(false);
  });

  it('shows the amounts open, and the note on the exaggerated pair with its beaker', () => {
    const { container, ui } = scenes();
    expect(ui.queryByRole('button', { name: 'Efnismagn í bikarglösunum' })).toBeNull();
    expect(ui.queryByTestId('exaggeration-note')).toBeNull();
    fireEvent.click(ui.getByRole('button', { name: '3. Ediksýra' }));
    const note = ui.getByTestId('exaggeration-note');
    expect(scene(container)!.contains(note)).toBe(true);
    expect(note.parentElement!.querySelector('[role="img"]')).toBeTruthy();
  });

  it('says the amounts and the key a narrow window says, scene by scene', () => {
    const wide: { amounts: (string | null)[][]; key: (string | null)[] }[] = [];
    const first = scenes();
    for (let i = 0; i < STEPS.length; i++) {
      fireEvent.click(first.ui.getByRole('button', { name: `${i + 1}. ${STEPS[i].title}` }));
      wide.push({ amounts: amounts(first.container), key: key(first.container) });
    }
    first.unmount();

    window.matchMedia = narrow;
    const second = scenes();
    expect(scene(second.container)).toBeNull();
    for (let i = 0; i < STEPS.length; i++) {
      fireEvent.click(second.ui.getByRole('button', { name: `${i + 1}. ${STEPS[i].title}` }));
      expect(amounts(second.container), STEPS[i].title).toEqual(wide[i].amounts);
      expect(key(second.container), STEPS[i].title).toEqual(wide[i].key);
    }
    // A head row and a row for each beaker.
    expect(wide.map((w) => w.amounts.length)).toEqual(STEPS.map((s) => s.beakers.length + 1));
  });

  it('puts the top of the grid back under the top of the window at every step, and focus on the title', () => {
    const { container, ui } = scenes();
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
    for (let i = 1; i < STEPS.length; i++) {
      scrollBy.mockClear();
      // As if the student had scrolled 300 px down the scene.
      vi.spyOn(scene(container)!, 'getBoundingClientRect').mockReturnValue({
        top: -300,
        bottom: 300,
        left: 0,
        right: 900,
        width: 900,
        height: 600,
        x: 0,
        y: -300,
        toJSON: () => ({}),
      });
      fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
      expect(scrollBy, STEPS[i].title).toHaveBeenCalledTimes(1);
      // The spy is typed for the (x, y) form; the game calls the one with options.
      const [options] = scrollBy.mock.calls[0] as unknown as [ScrollToOptions];
      expect(options.top).toBeLessThan(-300);
      expect(document.activeElement?.textContent).toBe(`${i + 1}. ${STEPS[i].title}`);
    }
  });
});
