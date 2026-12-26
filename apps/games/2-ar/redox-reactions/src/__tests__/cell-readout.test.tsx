// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import {
  ELECTRON_WAY,
  ElectrochemicalCell,
  electronAt,
  electronsPerIon,
  formatVolts,
} from '../components/ElectrochemicalCell';

/**
 * What the galvanic-cell panel prints. Queries are scoped to the rendered container and every
 * render is unmounted (vitest `retry: 2`, no RTL auto-cleanup).
 */
afterEach(cleanup);

function show(pair: string) {
  const { container } = render(<ElectrochemicalCell />);
  fireEvent.click(within(container).getByRole('button', { name: pair }));
  return container;
}

describe('galvanic-cell half-equations', () => {
  it('gives silver one electron, not the two the panel hardcoded', () => {
    const text = show('Zn-Ag').textContent ?? '';
    expect(text).toContain('Ag⁺ + e⁻ → Ag');
    expect(text).not.toContain('Ag⁺ + 2e⁻');
    expect(text).toContain('Zn → Zn²⁺ + 2e⁻');
  });

  it('gives every 2+ ion two electrons, including in the diagram labels', () => {
    for (const pair of ['Zn-Cu', 'Mg-Cu', 'Fe-Cu']) {
      const text = show(pair).textContent ?? '';
      expect(text, pair).not.toMatch(/²⁺ \+ e⁻/);
      expect(text, pair).not.toMatch(/→ \w+²⁺ \+ e⁻/);
      expect(text, pair).toContain('Cu²⁺ + 2e⁻ → Cu');
      cleanup();
    }
  });

  it('reads the electron count from the charge', () => {
    expect(electronsPerIon({ ionCharge: '2+' })).toBe(2);
    expect(electronsPerIon({ ionCharge: '+' })).toBe(1);
    expect(electronsPerIon({ ionCharge: '3+' })).toBe(3);
  });
});

describe('galvanic-cell numbers', () => {
  it('prints every potential with a decimal comma', () => {
    for (const [pair, cell] of [
      ['Zn-Cu', '1,10'],
      ['Mg-Cu', '2,71'],
      ['Fe-Cu', '0,79'],
      ['Zn-Ag', '1,56'],
    ]) {
      const text = show(pair).textContent ?? '';
      expect(text, pair).not.toMatch(/\d\.\d/);
      expect(text, pair).toContain(`${cell} V`);
      cleanup();
    }
    expect(formatVolts(-0.76)).toBe('−0,76');
    expect(formatVolts(0.8)).toBe('0,80');
  });
});

describe('galvanic-cell text is Icelandic', () => {
  it('names each pair with the platform term and writes E° with the textbook subscript', () => {
    for (const pair of ['Zn-Cu', 'Mg-Cu', 'Fe-Cu', 'Zn-Ag']) {
      const text = show(pair).textContent ?? '';
      expect(text, pair).not.toMatch(/\bCell\b|°cell/);
      expect(text, pair).toContain('galvaníker');
      // Kerspenna, E°ker, as the textbook writes it (ch. 17).
      expect(text, pair).toContain('E°ker');
      cleanup();
    }
  });
});

describe('the electrode potentials come from the book', () => {
  /**
   * Year-2 audit, 2026-11-15: iron was a typed −0,44 V where the book's appendix (m68870) gives
   * −0,447, so the Fe–Cu cell read 0,78 V instead of 0,79. Each E° on screen is now the book's
   * value to two decimals.
   */
  it('shows iron at −0,45 V', () => {
    const text = show('Fe-Cu').textContent ?? '';
    expect(text).toMatch(/E° = −0,45 V/);
    expect(text).not.toMatch(/[-−]0,44\b/);
  });
});

describe('the running cell', () => {
  it('keeps every electron in the metal: up the anode, along the wire, down the cathode', () => {
    const points = Array.from({ length: 200 }, (_, i) => electronAt((i / 199) * ELECTRON_WAY));
    for (const { x, y } of points)
      expect(x === 90 || x === 310 || y === 40, `${x}, ${y}`).toBe(true);
    expect(points[0]).toEqual({ x: 90, y: 128 });
    expect(points.at(-1)).toEqual({ x: 310, y: 128 });
    // One way only, from the anode to the cathode.
    for (let i = 1; i < points.length; i++) {
      expect(points[i].x).toBeGreaterThanOrEqual(points[i - 1].x);
    }
  });

  it('draws them only while it runs', () => {
    const { container } = render(<ElectrochemicalCell />);
    expect(container.querySelector('[data-electron]')).toBeNull();
    fireEvent.click(within(container).getByRole('button', { name: /Keyra/ }));
    expect(container.querySelectorAll('[data-electron]').length).toBeGreaterThan(0);
  });
});
