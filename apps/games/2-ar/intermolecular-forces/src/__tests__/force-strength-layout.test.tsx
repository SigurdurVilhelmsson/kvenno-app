// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ForceStrengthAnimation } from '../components/ForceStrengthAnimation';

/**
 * The force drawing used to keep one fixed viewBox and let the browser scale it down.
 * On a 360 px phone its container is about 250 px wide, so every label shrank to two thirds
 * of its size — the comparison view's 9 px energy ranges rendered at 5.6 px. It now lays
 * itself out at the container's width when that is narrower, and at 560 otherwise.
 *
 * jsdom has no layout, so the container width is stubbed on `clientWidth`, which is what the
 * shared `useContainerWidth` hook reads. Queries are scoped to the rendered container because
 * the repo runs vitest with `retry: 2` and no RTL auto-cleanup.
 */

const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');

function stubContainerWidth(px: number) {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => px,
  });
}

afterEach(() => {
  if (original) Object.defineProperty(HTMLElement.prototype, 'clientWidth', original);
});

function renderAt(px: number) {
  stubContainerWidth(px);
  const { container } = render(<ForceStrengthAnimation animate={false} />);
  const svg = container.querySelector('svg[role="img"]') as SVGSVGElement;
  return { container, svg };
}

describe('ForceStrengthAnimation layout', () => {
  it('keeps the 560-wide drawing where there is room for it', () => {
    const { svg } = renderAt(800);
    expect(svg.getAttribute('viewBox')).toBe('0 0 560 280');
  });

  it('lays out at the container width on a phone instead of scaling down', () => {
    const { svg } = renderAt(250);
    expect(svg.getAttribute('viewBox')).toBe('0 0 250 280');
  });

  it('breaks the comparison labels onto two lines only when narrow', () => {
    const narrow = renderAt(250);
    fireEvent.click(within(narrow.container).getByRole('button', { name: 'Bera saman' }));
    const narrowTspans = [...narrow.svg.querySelectorAll('tspan')].map((t) => t.textContent);
    expect(narrowTspans).toContain('Tvískauts-');
    expect(narrowTspans).toContain('tvískauts');
    expect(narrowTspans.filter((t) => t === 'kJ/mól')).toHaveLength(3);

    const wide = renderAt(800);
    fireEvent.click(within(wide.container).getByRole('button', { name: 'Bera saman' }));
    expect(wide.svg.querySelectorAll('tspan')).toHaveLength(0);
    const texts = [...wide.svg.querySelectorAll('text')].map((t) => t.textContent);
    expect(texts).toContain('Tvískauts-tvískauts');
    expect(texts).toContain('0,05 - 40 kJ/mól');
  });

  it('keeps every comparison molecule pair inside its own column when narrow', () => {
    const { container, svg } = renderAt(232);
    fireEvent.click(within(container).getByRole('button', { name: 'Bera saman' }));
    // Two of one molecule stand for each force, and only a polar one carries charges.
    const molecules = [...svg.querySelectorAll<SVGGElement>('[data-molecule]')];
    expect(molecules.map((m) => m.dataset.molecule)).toEqual([
      'CH4',
      'CH4',
      'HCl',
      'HCl',
      'H2O',
      'H2O',
    ]);
    expect(svg.querySelectorAll('[data-pair="london"] text')).toHaveLength(0);
    // Three equal columns between 8-unit margins; each pair must stay within its column.
    const column = (232 - 16) / 3;
    molecules.forEach((m, i) => {
      const col = Math.floor(i / 2);
      const x = Number(m.dataset.x);
      const reach = Number(m.dataset.reach);
      expect(x - reach).toBeGreaterThanOrEqual(8 + column * col);
      expect(x + reach).toBeLessThanOrEqual(8 + column * (col + 1));
    });
  });

  it('turns the end with the hydrogen to the negative end of the next molecule', () => {
    const { container, svg } = renderAt(800);
    fireEvent.click(within(container).getByRole('button', { name: 'Bera saman' }));
    for (const id of ['dipole', 'hydrogen']) {
      const [left, right] = svg.querySelectorAll(`[data-pair="${id}"] [data-molecule]`);
      const atoms = (m: Element) =>
        [...m.querySelectorAll('circle')].map((c) => ({
          x: Number(c.getAttribute('cx')),
          r: Number(c.getAttribute('r')),
        }));
      // The atom nearest the gap: a small one (hydrogen) on the left, the largest on the right.
      const last = atoms(left).reduce((a, b) => (b.x + b.r > a.x + a.r ? b : a));
      const first = atoms(right).reduce((a, b) => (b.x - b.r < a.x - a.r ? b : a));
      const radii = [...atoms(left), ...atoms(right)].map(({ r }) => r);
      expect(last.r, id).toBe(Math.min(...radii));
      expect(first.r, id).toBe(Math.max(...radii));
      expect(
        [...svg.querySelectorAll(`[data-pair="${id}"] text`)].map((el) => el.textContent)
      ).toEqual(['δ+', 'δ−']);
    }
  });
});
