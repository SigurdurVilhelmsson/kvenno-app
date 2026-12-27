// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  CELL_PAIRS,
  ELECTRON_WAY,
  ElectrochemicalCell,
  electronAt,
  stepAt,
} from '../components/ElectrochemicalCell';
import { isBalanced } from '../engine/kerspenna';

/**
 * What the galvanic cell prints and draws. Queries are scoped to the rendered container and
 * every render is unmounted (vitest `retry: 2`, no RTL auto-cleanup).
 */
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const nameOf = (pair: (typeof CELL_PAIRS)[number]) =>
  `${pair.anode.symbol} og ${pair.cathode.symbol}`;

function show(pair: string) {
  const { container } = render(<ElectrochemicalCell />);
  fireEvent.click(within(container).getByRole('button', { name: pair }));
  return container;
}

/** The three steps in words, in order. */
const steps = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('ol > li'), (li) => li.textContent ?? '');

describe('the two half-reactions', () => {
  it('move the same number of electrons, so silver is written twice', () => {
    const [first, , third] = steps(show('Zn og Ag'));
    expect(first).toContain('Zn → Zn²⁺ + 2e⁻');
    expect(third).toContain('2Ag⁺ + 2e⁻ → 2Ag');
  });

  it('are balanced for every pair, with oxidation at the anóða first', () => {
    for (const pair of CELL_PAIRS) {
      const container = show(nameOf(pair));
      const [first, second, third] = steps(container);
      expect(first).toContain(`1. Við anóðuna oxast ${pair.anode.symbol}`);
      expect(second).toContain('2. Rafeindirnar fara eftir vírnum');
      expect(third).toContain(`3. Við katóðuna afoxast ${pair.cathode.ion}`);
      const equations = Array.from(
        container.querySelectorAll('ol .font-mono'),
        (p) => p.textContent
      );
      expect(equations).toHaveLength(2);
      for (const equation of equations) expect(isBalanced(equation!), equation!).toBe(true);
      cleanup();
    }
  });

  it('stand in the colour of their half, orange for oxun and blue for afoxun', () => {
    const boxes = show('Zn og Cu').querySelectorAll('ol [data-half]');
    expect(Array.from(boxes, (box) => box.getAttribute('data-half'))).toEqual(['oxun', 'afoxun']);
  });
});

describe('the voltage', () => {
  it('is the book’s for every pair, the same on the meter and in the words', () => {
    // Iron and copper were 0,79 V while each E° was rounded before the subtraction.
    for (const [pair, volts] of [
      ['Zn og Cu', '1,10'],
      ['Mg og Cu', '2,71'],
      ['Fe og Cu', '0,78'],
      ['Zn og Ag', '1,56'],
    ]) {
      const container = show(pair);
      expect(container.querySelector('svg[role="img"]')?.textContent).toContain(`${volts} V`);
      expect(steps(container)[1], pair).toContain(`${volts}\u00a0V`);
      expect(container.textContent, pair).not.toMatch(/\d\.\d/);
      cleanup();
    }
  });
});

describe('the picture', () => {
  it('names every part, and the key names every ball', () => {
    const container = show('Mg og Cu');
    const picture = container.querySelector('svg[role="img"]')!;
    for (const label of ['Anóða (−)', 'Katóða (+)', 'Saltbrú', 'Spennumælir', 'Mg', 'Cu']) {
      expect(picture.textContent).toContain(label);
    }
    expect(picture.getAttribute('aria-label')).toMatch(/^Galvaníker: magnesíum er anóða og kopar/);
    // The electron's ball carries its sign, in the key as in the picture: Cu²⁺ is blue too.
    const key = Array.from(container.querySelectorAll('ul li'), (li) => li.textContent);
    expect(key).toEqual(['Mg²⁺', 'Cu²⁺', '−Rafeind, e⁻']);
    expect(container.textContent).toContain('Neikvæðu jónirnar í lausnunum eru ekki teiknaðar.');
  });

  it('keeps every electron in the metal: up the anode, along the wire, down the cathode', () => {
    const points = Array.from({ length: 200 }, (_, i) => electronAt((i / 199) * ELECTRON_WAY));
    for (const { x, y } of points)
      expect(x === 90 || x === 310 || y === 40, `${x}, ${y}`).toBe(true);
    expect(points[0]).toEqual({ x: 90, y: 160 });
    expect(points.at(-1)).toEqual({ x: 310, y: 160 });
    // One way only, from the anode to the cathode.
    for (let i = 1; i < points.length; i++) {
      expect(points[i].x).toBeGreaterThanOrEqual(points[i - 1].x);
    }
  });
});

describe('Spila', () => {
  /** Draws the frame `ms` into the run. */
  function clockwork() {
    vi.useFakeTimers({
      toFake: ['performance', 'requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout'],
    });
    return (ms: number) => act(() => vi.advanceTimersByTime(ms));
  }
  const parts = (container: HTMLElement) => ({
    electrons: container.querySelectorAll('[data-electron]').length,
    leaving: container.querySelectorAll('[data-ion="leaving"]').length,
    arriving: container.querySelectorAll('[data-ion="arriving"]').length,
    current: Array.from(container.querySelectorAll('ol > li')).findIndex((li) =>
      li.hasAttribute('aria-current')
    ),
  });

  it('goes through the three steps once and stops at the end', () => {
    const go = clockwork();
    const container = show('Zn og Ag');
    const ui = within(container);
    expect(parts(container)).toEqual({ electrons: 0, leaving: 0, arriving: 2, current: -1 });

    fireEvent.click(ui.getByRole('button', { name: 'Spila' }));
    go(800);
    // One zinc atom leaves two electrons, which two silver ions take up.
    expect(parts(container)).toEqual({ electrons: 2, leaving: 1, arriving: 2, current: 0 });
    go(2000);
    expect(parts(container).current).toBe(1);
    go(2000);
    expect(parts(container).current).toBe(2);
    go(3000);
    expect(parts(container)).toEqual({ electrons: 0, leaving: 1, arriving: 0, current: -1 });
    expect(ui.getByRole('button', { name: 'Spila' })).toBeTruthy();
  });

  it('starts over with another pair of metals', () => {
    const go = clockwork();
    const container = show('Zn og Cu');
    const ui = within(container);
    fireEvent.click(ui.getByRole('button', { name: 'Spila' }));
    go(800);
    fireEvent.click(ui.getByRole('button', { name: 'Fe og Cu' }));
    go(800);
    expect(parts(container)).toEqual({ electrons: 0, leaving: 0, arriving: 1, current: -1 });
    expect(ui.getByRole('button', { name: 'Spila' })).toBeTruthy();
  });

  it('shows one still of each step where the system asks for less motion', () => {
    const go = clockwork();
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('reduce'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const container = show('Zn og Cu');
    const places = () =>
      Array.from(container.querySelectorAll('[data-electron]'), (el) => el.outerHTML).join();
    fireEvent.click(within(container).getByRole('button', { name: 'Spila' }));
    go(200);
    expect(parts(container)).toEqual({ electrons: 2, leaving: 1, arriving: 1, current: 0 });
    const first = places();
    go(1000);
    expect(places()).toBe(first);
    go(1000);
    expect(parts(container).current).toBe(1);
    expect(places()).not.toBe(first);
    go(2600);
    expect(parts(container).current).toBe(2);
    go(1600);
    expect(parts(container)).toEqual({ electrons: 0, leaving: 1, arriving: 0, current: -1 });
  });

  it('reads a moment as its step and how far it has come', () => {
    expect(stepAt(0)).toEqual({ step: 0, share: 0 });
    expect(stepAt(1600)).toEqual({ step: 1, share: 0 });
    expect(stepAt(2900)).toEqual({ step: 1, share: 0.5 });
    expect(stepAt(99999)).toEqual({ step: 2, share: 1 });
  });
});
