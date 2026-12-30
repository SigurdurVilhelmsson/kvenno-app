// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { WIDE_QUERY } from '@shared/utils';

import { NaermyndScreen } from '../components/NaermyndScreen';

/**
 * Nærmynd on a laptop. Siggi, 2026-12-24: a Nærmynd needed scrolling up and down to read.
 * Here the play button stood half under the fold of a 1366 by 768 laptop, with the two
 * tables and the text below it.
 *
 * So on a laptop the view is one block: each flask over its own table, the Q graph over the
 * slider that drives all three, and the text under them. The block is brought to the top of
 * the screen when it opens, which leaves the bar above the screen, so the block carries its
 * own way back. `e2e/naermynd-laptop.spec.ts` measures the same in a browser.
 */

const revealTop = vi.hoisted(() => vi.fn());
vi.mock('@shared/utils', async (original) => ({
  ...(await original<typeof import('@shared/utils')>()),
  revealTop,
}));

const noMatchMedia = window.matchMedia;

/** A laptop or not, always with reduced motion, so the flasks stand still. */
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

/** Answer the opening prediction and go on to the flasks. */
function openFlasks(onBack: () => void = () => {}) {
  const { container } = render(<NaermyndScreen onBack={onBack} />);
  const ui = within(container);
  fireEvent.click(ui.getAllByRole('radio')[0]);
  fireEvent.click(ui.getByRole('button', { name: 'Sjá hvað gerist' }));
  // `Áfram` ignores a press within 400 ms of appearing.
  act(() => vi.advanceTimersByTime(500));
  fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
  const scene = () => container.querySelector<HTMLElement>('[data-scene]');
  return { container, ui, scene };
}

describe('Nærmynd on a laptop', () => {
  it('holds the flasks, the graph, the slider, both tables and the text in one block', () => {
    screenIs(true);
    const { scene } = openFlasks();
    const block = scene();
    expect(block, 'the view block').not.toBeNull();
    const inScene = within(block!);
    expect(inScene.getByRole('button', { name: 'Spila' })).toBeTruthy();
    expect(inScene.getByRole('slider')).toBeTruthy();
    expect(inScene.getAllByRole('table')).toHaveLength(2);
    expect(block!.textContent).toContain('Ýttu á Spila eða dragðu sleðann.');
    // Nothing of the view stands under the block, where it would be below the fold.
    expect(block!.nextElementSibling).toBeNull();
  });

  it('stands each table under its own flask', () => {
    screenIs(true);
    const { scene } = openFlasks();
    for (const table of within(scene()!).getAllByRole('table')) {
      const column = table.parentElement!.parentElement!;
      const [name, counted] = table.querySelector('caption')!.textContent!.split(': ');
      expect(counted).toBe('fjöldi einda');
      // The flask's card is the column's first child and carries the same name.
      expect(column.firstElementChild!.textContent).toContain(name);
      expect(column.firstElementChild!.querySelector('svg')).not.toBeNull();
    }
  });

  it('opens at the top of the screen and carries its own way back', () => {
    screenIs(true);
    const onBack = vi.fn();
    const { scene } = openFlasks(onBack);
    expect(revealTop).toHaveBeenCalledTimes(1);
    expect(revealTop).toHaveBeenLastCalledWith(scene(), {
      anyWidth: true,
      always: true,
      instant: true,
    });
    fireEvent.click(within(scene()!).getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('keeps the narrow order, with the bar as the way back, where the screen is not a laptop', () => {
    screenIs(false);
    const { scene, ui } = openFlasks();
    expect(scene()).toBeNull();
    expect(ui.queryByRole('button', { name: 'Til baka í valmynd' })).toBeNull();
    expect(revealTop).not.toHaveBeenCalled();
  });
});
