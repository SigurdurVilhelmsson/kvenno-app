import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { WIDE_QUERY } from '@shared/utils';

import { NaermyndScreen } from '../components/NaermyndScreen';
import { PREDICTION, STEPS } from '../data/naermynd-steps';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * Nærmynd on a laptop (Siggi, 2026-12-24: a scene needed scrolling to be seen whole, and the
 * page jumped on `Áfram`). A scene is one grid that fits the window: the beaker and its amounts
 * on the left, the title, equations, text and step row on the right. Each step puts the grid's
 * top back under the window's, so the row stands in one place. `e2e/naermynd-laptop.spec.ts`
 * measures that in a browser; here the parts are held to their places.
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
  const view = render(<NaermyndScreen onBack={() => {}} />);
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

describe('Útfellingarhvörf Nærmynd on a laptop', () => {
  beforeEach(laptop);

  it('holds the title, equations, beaker, amounts, text and step row of every scene in one grid', () => {
    const { container, ui } = scenes();
    for (let i = 0; i < STEPS.length; i++) {
      const grid = scene(container);
      expect(grid, STEPS[i].title).toBeTruthy();
      const inside = within(grid!);
      expect(inside.getByRole('heading', { level: 3 }).textContent).toBe(
        `${i + 1}. ${STEPS[i].title}`
      );
      expect(inside.getAllByRole('img')).toHaveLength(1);
      expect(inside.getByRole('table')).toBeTruthy();
      expect(grid!.querySelector('p.font-mono')?.textContent).toContain('→');
      expect(inside.getByRole('button', { name: 'Fyrra skref' })).toBeTruthy();
      const last = i === STEPS.length - 1;
      const on = inside.getByRole('button', { name: last ? 'Til baka í valmynd' : 'Áfram' });
      // The whole card holds nothing after the grid: the step row is the scene's last line.
      expect(grid!.parentElement!.lastElementChild).toBe(grid);
      if (!last) fireEvent.click(on);
    }
    // The step chips stay over the grid, as on a phone.
    expect(scene(container)!.contains(ui.getByRole('navigation', { name: 'Skref' }))).toBe(false);
  });

  it('shows the amounts open, with each particle marked in its own row', () => {
    const { container, ui } = scenes();
    expect(ui.queryByRole('button', { name: 'Efnismagn í bikarglasinu' })).toBeNull();
    const marked = [...scene(container)!.querySelectorAll('table tr')]
      .filter((tr) => tr.querySelector('svg'))
      .map((tr) => tr.querySelector('th')!.textContent);
    expect(marked).toEqual(['Pb²⁺(aq)', 'I⁻(aq)', 'K⁺(aq)', 'NO₃⁻(aq)', 'PbI₂(s), botnfall']);
    // The table is the key: no second list names the particles.
    expect(scene(container)!.querySelector('ul')).toBeNull();
    expect(scene(container)!.textContent).toContain('stendur fyrir 0,50 mmól');
  });

  it('calls K⁺ and NO₃⁻ meðjónir from the scene that says what the word means', () => {
    const { container, ui } = scenes();
    const table = () => scene(container)!.querySelector('table')!.textContent!;
    const explained = STEPS.findIndex((step) => step.title === 'Meðjónirnar');
    STEPS.forEach((step, i) => {
      fireEvent.click(ui.getByRole('button', { name: `${i + 1}. ${step.title}` }));
      expect(table().match(/meðjón/g)?.length ?? 0, step.title).toBe(i < explained ? 0 : 2);
    });
  });

  it('says the amounts a narrow window says, scene by scene', () => {
    const wide: (string | null)[][][] = [];
    const first = scenes();
    for (let i = 0; i < STEPS.length; i++) {
      fireEvent.click(first.ui.getByRole('button', { name: `${i + 1}. ${STEPS[i].title}` }));
      wide.push(amounts(first.container));
    }
    first.unmount();

    window.matchMedia = narrow;
    const second = scenes();
    expect(scene(second.container)).toBeNull();
    for (let i = 0; i < STEPS.length; i++) {
      fireEvent.click(second.ui.getByRole('button', { name: `${i + 1}. ${STEPS[i].title}` }));
      expect(amounts(second.container), STEPS[i].title).toEqual(wide[i]);
    }
    expect(wide[0]).toHaveLength(8);
  });

  it('moves the amounts with the slider, beside the beaker', () => {
    const { container, ui } = scenes();
    fireEvent.click(ui.getByRole('button', { name: '5. Kannaðu sjálf/ur' }));
    const grid = scene(container)!;
    fireEvent.change(within(grid).getByRole('slider'), { target: { value: '6' } });
    expect(within(grid).getByRole('img').getAttribute('aria-label')).toMatch(/0 Pb²⁺, 2 I⁻, 12 K⁺/);
    const row = amounts(container).find(([name]) => name === 'I⁻(aq)');
    expect(row).toEqual(['I⁻(aq)', '1,00 mmól']);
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
