// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { StatePathComparison } from '../components/StatePathComparison';
import { STATE_PATHS } from '../data/state-paths';

/**
 * The panel under every item of Stig 1. Its routes were names alone (`Bein leið`, `Gegnum CO`,
 * `Gegnum H₂O(g)`, `Gegnum atóm`) beside a graph, with a switch that moved two of its lines by
 * three units. Siggi, 2026-12-26: "What does "gegnum CO" mean? There are no indicators or
 * stepwise equations shown."
 */

afterEach(cleanup);

function open(product: string) {
  const { container } = render(<StatePathComparison />);
  const page = within(container);
  fireEvent.click(page.getByRole('button', { name: product }));
  const route = (name: string) => container.querySelector<HTMLElement>(`[data-route="${name}"]`)!;
  const rows = (name: string) =>
    [...route(name).querySelectorAll('li')].map((li) => li.textContent?.replace(/\s+/g, ' '));
  return { container, page, route, rows };
}

describe('the panel of two routes', () => {
  it('writes every step out as an equation with its ΔH, and their sum', () => {
    const { rows } = open('CO₂');
    expect(rows('direct')).toEqual(['C(s) + O₂(g) → CO₂(g)ΔH = −393,5 kJ']);
    expect(rows('stepwise')).toEqual([
      'Skref 1C(s) + ½O₂(g) → CO(g)ΔH₁ = −110,5 kJ',
      'Skref 2CO(g) + ½O₂(g) → CO₂(g)ΔH₂ = −283,0 kJ',
      'SamtalsC(s) + O₂(g) → CO₂(g)ΔH = −393,5 kJ',
    ]);
  });

  it('tells water vapour from the water it becomes', () => {
    const { rows, route } = open('H₂O(l)');
    expect(rows('stepwise')).toEqual([
      'Skref 1H₂(g) + ½O₂(g) → H₂O(g)ΔH₁ = −241,8 kJ',
      'Skref 2H₂O(g) → H₂O(l)ΔH₂ = −44,0 kJ',
      'SamtalsH₂(g) + ½O₂(g) → H₂O(l)ΔH = −285,8 kJ',
    ]);
    expect(route('stepwise').textContent).toContain('Fyrst myndast vatnsgufa, H₂O(g).');
  });

  it('writes ammonia’s three halves as Stig 1’s tool does, and not as 3/2', () => {
    const { container, rows } = open('NH₃');
    expect(rows('stepwise')).toEqual([
      'Skref 1½N₂(g) + ³⁄₂H₂(g) → N(g) + 3H(g)ΔH₁ = +1126,6 kJ',
      'Skref 2N(g) + 3H(g) → NH₃(g)ΔH₂ = −1172,5 kJ',
      'Samtals½N₂(g) + ³⁄₂H₂(g) → NH₃(g)ΔH = −45,9 kJ',
    ]);
    expect(container.innerHTML).not.toContain('3/2');
  });

  it.each(STATE_PATHS.map((e) => e.product))('shows both routes at once for %s', (product) => {
    const { container, page, route } = open(product);
    expect(route('direct')).toBeTruthy();
    expect(route('stepwise')).toBeTruthy();
    expect(page.queryByRole('switch')).toBeNull();
    // A name that needs an explanation is not one.
    expect(container.textContent).not.toMatch(/[Gg]egnum/);
    expect(container.textContent).not.toMatch(/\d\.\d/);
  });

  it('names the law it shows', () => {
    const { container } = open('CO₂');
    expect(container.textContent).toContain('Vermi (H) er ástandsfall');
  });
});

describe('the diagram beside the routes', () => {
  it.each(STATE_PATHS)('gives $id one arrow for each step and one straight there', (example) => {
    const { container, page } = open(example.product);
    const svg = page.getByRole('img');
    expect(svg.querySelectorAll('[data-arrow]:not([data-lens] *)')).toHaveLength(3);
    // The arrows carry the names of the rows beside them.
    for (const row of container.querySelectorAll('[data-route="stepwise"] li')) {
      const value = row.lastElementChild!.textContent!.replace(' kJ', '');
      const drawn = [...svg.querySelectorAll('text')].map((t) => t.textContent);
      expect(drawn).toContain(value);
    }
    // And the picture says both routes to someone who cannot see it.
    expect(svg.getAttribute('aria-label')).toMatch(/Tvö skref: .+ Eitt skref: /);
  });

  it('keeps ammonia’s straight arrow to the scale of the others', () => {
    const { page } = open('NH₃');
    const lengths = [
      ...page.getByRole('img').querySelectorAll('[data-arrow]:not([data-lens] *)'),
    ].map((arrow) => {
      const [from, tip] = [
        Number(arrow.querySelector('line')!.getAttribute('y1')),
        // The head's own `d` ends in its height, signed the way it points.
        arrow.querySelector('path')!.getAttribute('d')!,
      ];
      const [, base, height] = tip.match(/^M\S+ (\S+) h10 l-5 (\S+) z$/)!;
      return Number(base) + Number(height) - from;
    });
    const [up, down, straight] = lengths;
    expect(up).toBeLessThan(0);
    // 1 126,6 up and 1 172,5 down, so the straight one is what is left of the difference.
    expect(down + up).toBeCloseTo(straight + 2, 0);
  });

  it('enlarges the straight arrow in a frame where it is too short to see, and only there', () => {
    for (const { product } of STATE_PATHS) {
      const { container, page } = open(product);
      const lens = page.getByRole('img').querySelector('[data-lens]');
      if (product !== 'NH₃') {
        expect(lens, product).toBeNull();
        expect(container.textContent).not.toContain('stækkuð');
        continue;
      }
      expect(lens!.querySelectorAll('[data-arrow]')).toHaveLength(1);
      expect(container.textContent).toContain('örin fyrir eitt skref er stækkuð í rammanum');
    }
  });
});
