// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RegionView } from '../components/ShapeView';
import { molecules } from '../data/molecules';
import type { RegionShapeId } from '../utils/regions';
import { printedAngles } from './play';

/**
 * The one drawing of a molecule's shape. It replaced three pictures that stood beside each other
 * and could disagree: here the bonds, the lone pairs and the angles drawn are held to the counts
 * the student is asked for.
 */

/** The bent molecule of part 2 is water, which has two lone pairs. */
const pictureOf = (id: string) => (id === 'bent' ? 'bent-4' : id) as RegionShapeId;

let frame: ((now: number) => void) | null = null;

beforeEach(() => {
  frame = null;
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((next) => {
    frame = next;
    return 1;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('the drawing', () => {
  it.each(molecules)('$formula: draws its bonds, its lone pairs and its angles', (m) => {
    const { container } = render(
      <RegionView
        shapeId={pictureOf(m.correctGeometryId)}
        formula={m.formula}
        centralAtom={m.centralAtom}
        label={m.formula}
      />
    );
    expect(container.querySelectorAll('[data-bond]')).toHaveLength(m.bondingPairs);
    // Two dots a pair.
    expect(container.querySelectorAll('[data-lone-pair]')).toHaveLength(2 * m.lonePairs);
    expect(printedAngles(container).join(' og ')).toBe(m.bondAngle);
    // The key names a lone pair only where the drawing has one.
    expect((container.textContent ?? '').includes('ótengt par')).toBe(m.lonePairs > 0);
  });

  it('keeps the angles back while a question asks for one', () => {
    const { container } = render(
      <RegionView shapeId="bent-4" formula="H₂O" angles={false} label="H₂O" />
    );
    expect(printedAngles(container)).toEqual([]);
  });
});

describe('Spila', () => {
  function start(shapeId: RegionShapeId, formula: string) {
    const { container } = render(<RegionView shapeId={shapeId} formula={formula} label="" />);
    const view = within(container);
    const said = () => container.querySelector('[aria-live]')?.textContent ?? '';
    /** Runs the frames up to this many ms after the button was pressed. */
    let now = 0;
    const playTo = (ms: number) => {
      act(() => frame?.(now));
      now = ms;
      act(() => frame?.(now));
    };
    return { container, view, said, playTo };
  }

  it('shows the pairs push the bonds together, and stops by itself', () => {
    const { container, view, said, playTo } = start('bent-4', 'H₂O');
    expect(said()).toBe('Ýttu á Spila og sjáðu svæðin hrinda hvert öðru frá sér.');
    fireEvent.click(view.getByRole('button', { name: 'Spila' }));
    expect(said()).toBe('Svæðin hrinda hvert öðru frá sér.');
    playTo(2500);
    // The regions stand in a tetrahedron: the angle before the lone pairs press.
    expect(printedAngles(container)).toEqual(['110°']);
    playTo(3800);
    expect(said()).toBe('Ótengdu pörin taka meira rými og þrýsta tengjunum saman.');
    playTo(9000);
    expect(printedAngles(container)).toEqual(['104,5°']);
    expect(view.getByRole('button', { name: 'Spila' })).toBeTruthy();
  });

  it('can be stopped on the way and set going again', () => {
    const { view, said, playTo } = start('linear', 'CO₂');
    fireEvent.click(view.getByRole('button', { name: 'Spila' }));
    playTo(1000);
    fireEvent.click(view.getByRole('button', { name: 'Stöðva' }));
    // Two regions are `hvort`, more are `hvert`.
    expect(said()).toBe('Svæðin hrinda hvort öðru frá sér.');
    fireEvent.click(view.getByRole('button', { name: 'Spila' }));
    expect(view.getByRole('button', { name: 'Stöðva' })).toBeTruthy();
  });
});
