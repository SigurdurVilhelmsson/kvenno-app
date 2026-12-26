// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { axisTicks, EnergyPathwayDiagram } from '../components/EnergyPathwayDiagram';

/**
 * Stig 2's energy drawing used a fixed viewBox of 400 units that the browser scaled down to
 * fit. On a 360 px phone its box is about 260 px wide, so every label shrank to 5–6 px. It now
 * lays itself out at the box's own width when that is narrower, with larger type, and keeps the
 * fixed desktop drawing otherwise. Stig 1's diagram of two routes is drawn 300 units wide with
 * 12 px type, so it needs no second layout (`state-path-panel.test.tsx`).
 *
 * jsdom has no layout, so the box width is stubbed on `clientWidth`, which is what the shared
 * `useContainerWidth` hook reads. Queries are scoped to each render's container because the
 * repo runs vitest with `retry: 2` and no RTL auto-cleanup.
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

// Puzzle 3's solution: 2 × C combustion, 3 × H₂ combustion, ethanol formation reversed. The
// numbers are the cards', here out of order so that a drawing numbering its own points shows.
const THREE_STEPS = [
  { label: 'C(s) + O₂(g) → CO₂(g)', deltaH: -787, number: 1 },
  { label: 'H₂(g) + ½O₂(g) → H₂O(l)', deltaH: -857.4, number: 3 },
  { label: 'C₂H₅OH(l) → 2C(s) + 3H₂(g) + ½O₂(g)', deltaH: 277.6, number: 2 },
];

function renderPathway(px: number, isCorrect = false) {
  stubContainerWidth(px);
  const { container } = render(
    <EnergyPathwayDiagram steps={THREE_STEPS} targetDeltaH={-1366.8} isCorrect={isCorrect} />
  );
  const svg = container.querySelector('svg[role="img"]') as SVGSVGElement;
  const svgTexts = [...svg.querySelectorAll('text')].map((t) => t.textContent);
  return { container, svg, svgTexts };
}

describe('EnergyPathwayDiagram layout', () => {
  it('keeps the 400-wide drawing with its step labels where there is room', () => {
    const { container, svg, svgTexts } = renderPathway(800);
    expect(svg.getAttribute('viewBox')).toBe('0 0 400 280');
    expect(svgTexts).toContain('−787,0 kJ');
    expect(container.querySelector('ol')).toBeNull();
  });

  it('lays out at the box width on a phone and lists the step values under it', () => {
    const { container, svg, svgTexts } = renderPathway(260);
    expect(svg.getAttribute('viewBox')).toBe('0 0 260 240');
    // No crowded value labels on the drawing: the points carry the cards' numbers instead.
    expect(svgTexts.some((t) => /\d kJ$/.test(t ?? ''))).toBe(false);
    expect(svgTexts).toEqual(expect.arrayContaining(['1', '2', '3']));

    const items = [...container.querySelectorAll('ol > li')].map((li) => li.textContent);
    expect(items).toEqual(['1−787,0 kJ', '3−857,4 kJ', '2+277,6 kJ']);
  });

  it('still marks a correct path with a tick when narrow', () => {
    const { svgTexts } = renderPathway(260, true);
    expect(svgTexts).toContain('✓');
  });

  it('keeps every drawn point inside the narrow drawing', () => {
    const { svg } = renderPathway(232);
    for (const c of svg.querySelectorAll('circle')) {
      const cx = Number(c.getAttribute('cx'));
      const r = Number(c.getAttribute('r'));
      expect(cx - r).toBeGreaterThanOrEqual(0);
      expect(cx + r).toBeLessThanOrEqual(232);
    }
  });
});

/**
 * The clarity review, 2026-12-26: the staircase was one blue line, down steps too, beside a key
 * that says blue is innvermið, and its points carried a `Σ = …` that nothing explained.
 */
describe('EnergyPathwayDiagram arrows', () => {
  it('draws one arrow for each equation, down for a negative ΔH and up for a positive one', () => {
    const { svg } = renderPathway(800);
    const arrows = [...svg.querySelectorAll('[data-step]')].map((g) => [
      g.getAttribute('data-step'),
      g.getAttribute('data-direction'),
    ]);
    expect(arrows).toEqual([
      ['1', 'down'],
      ['3', 'down'],
      ['2', 'up'],
    ]);
  });

  it('names its axis and marks round numbers on it', () => {
    const { svg, svgTexts } = renderPathway(800);
    expect(svgTexts).toContain('Heildar-ΔH (kJ)');
    expect(svg.querySelectorAll('[data-tick]').length).toBeGreaterThanOrEqual(3);
    expect(svgTexts).toContain('0');
    expect(axisTicks(-1700, 100)).toEqual([-1500, -1000, -500, 0]);
    expect(axisTicks(-50, 300)).toEqual([0, 100, 200, 300]);
  });

  it('says what the two colours are, and never writes Σ', () => {
    const { container } = renderPathway(800);
    expect(container.textContent).toContain('Útvermið: ΔH er neikvætt');
    expect(container.textContent).toContain('Innvermið: ΔH er jákvætt');
    expect(container.textContent).not.toContain('Σ');
  });

  it('reads out each equation by its number, with the running sum', () => {
    const { svg } = renderPathway(260);
    expect(svg.getAttribute('aria-label')).toBe(
      'Heildar-ΔH eftir hverja jöfnu. Jafna 1: −787,0 kJ, samtals −787,0 kJ. ' +
        'Jafna 3: −857,4 kJ, samtals −1644,4 kJ. Jafna 2: +277,6 kJ, samtals −1366,8 kJ.'
    );
  });
});
