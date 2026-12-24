// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { WIDE_QUERY } from '@shared/utils';

import { NaermyndScreen } from '../components/NaermyndScreen';

/**
 * Nærmynd on a laptop. Siggi, 2026-12-24: pH Títrun's Nærmynd needed scrolling up and down to
 * read on his laptop, and the page jumped on the way on. This view had the same trouble in
 * part: the step buttons stood under text of a different length on every step, so they moved.
 *
 * So on a laptop the scene is one block that holds its drawings, its title, its text and the
 * way on, and that block is brought to the top of the screen when the scenes open and again
 * on every step. `e2e/naermynd-laptop.spec.ts` measures the same in a browser. The test is the
 * one the six Year 3 views carry.
 */

const revealTop = vi.hoisted(() => vi.fn());
vi.mock('@shared/utils', async (original) => ({
  ...(await original<typeof import('@shared/utils')>()),
  revealTop,
}));

const noMatchMedia = window.matchMedia;

/** A laptop or not, always with reduced motion, so every scene stands still at its end. */
function screenIs(laptop: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: (laptop && query === WIDE_QUERY) || query.includes('reduced-motion'),
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  })) as never;
}

beforeEach(() => {
  vi.useFakeTimers();
  revealTop.mockClear();
  window.scrollBy = (() => {}) as never;
  window.scrollTo = (() => {}) as never;
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.matchMedia = noMatchMedia;
});

/** Answer the opening prediction and go on to the first scene. */
function openScenes(onBack: () => void = () => {}) {
  const { container } = render(<NaermyndScreen onBack={onBack} />);
  const ui = within(container);
  fireEvent.click(ui.getAllByRole('radio')[0]);
  fireEvent.click(ui.getByRole('button', { name: 'Sjá hvað gerist' }));
  // `Áfram` ignores a press within 400 ms of appearing.
  act(() => vi.advanceTimersByTime(500));
  fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
  // The scenes' own `Áfram` stands where the prediction's stood, and ignores a press within
  // 400 ms of appearing too.
  act(() => vi.advanceTimersByTime(500));
  const scene = () => container.querySelector<HTMLElement>('[data-scene]');
  return { container, ui, scene };
}

describe('Nærmynd on a laptop', () => {
  it('holds the drawings, the title, the text and the way on in one scene', () => {
    screenIs(true);
    const { scene } = openScenes();
    const block = scene();
    expect(block, 'the scene block').not.toBeNull();
    const inScene = within(block!);
    expect(inScene.getByRole('heading', { level: 3 })).toBeTruthy();
    expect(inScene.getByRole('button', { name: 'Fyrra skref' })).toBeTruthy();
    expect(inScene.getByRole('button', { name: 'Áfram' })).toBeTruthy();
    expect(block!.querySelector('svg')).not.toBeNull();
    // Nothing of the scene stands under it, where it would be below the fold.
    expect(block!.nextElementSibling).toBeNull();
  });

  it('opens with the scene at the top of the screen and puts it back there on every step', () => {
    screenIs(true);
    const onBack = vi.fn();
    const { scene } = openScenes(onBack);
    const block = scene()!;
    expect(revealTop).toHaveBeenCalledTimes(1);
    expect(revealTop).toHaveBeenLastCalledWith(block, {
      anyWidth: true,
      always: true,
      instant: true,
    });

    let steps = 0;
    while (within(block).queryByRole('button', { name: 'Áfram' })) {
      fireEvent.click(within(block).getByRole('button', { name: 'Áfram' }));
      act(() => vi.advanceTimersByTime(500));
      steps += 1;
      expect(scene(), `scene ${steps + 1} is the same block`).toBe(block);
      expect(revealTop).toHaveBeenCalledTimes(steps + 1);
      expect(revealTop).toHaveBeenLastCalledWith(block, { anyWidth: true, always: true });
      expect(steps, 'the scenes end').toBeLessThan(12);
    }
    expect(steps).toBeGreaterThan(1);

    // The last scene's way on leads back to the menu, from the same place.
    fireEvent.click(within(block).getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('keeps the narrow order where the screen is not a laptop', () => {
    screenIs(false);
    const { scene, ui } = openScenes();
    expect(scene()).toBeNull();
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    act(() => vi.advanceTimersByTime(500));
    for (const call of revealTop.mock.calls) {
      expect(call[1] ?? {}, 'no reveal to a fixed place').not.toHaveProperty('always');
    }
  });
});
