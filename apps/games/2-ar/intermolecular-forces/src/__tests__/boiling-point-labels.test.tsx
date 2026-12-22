// @vitest-environment jsdom
import { fireEvent, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { button, setOrder, startLevel2 } from './playthrough';
import { problems } from '../components/Level2';

/**
 * After a boiling-point ranking, Level 2 draws one bar per compound and printed its
 * temperature inside the bar, right-aligned. The bar's track clips its contents, and on a
 * phone the track is ~170 px wide, so a cold compound's bar is a dozen pixels: CH₄'s
 * '-161°C' showed as 'C' and HCl's '-85°C' as '85°C' — the minus sign cut off, turning a
 * temperature below zero into one above it.
 *
 * On phones the temperature now sits in its own grid column beside the bar. This test holds
 * the structural half of that (jsdom has no layout, so it cannot see the clipping itself):
 * every temperature must also be printed somewhere no clipping track can cut it.
 *
 * The bars are the answer to the ranking, so they wait for the last verdict: a first wrong
 * try leaves a second, and must not draw them (docs/game-ux-standard.md).
 */

const TEMPS = ['-161°C', '-85°C', '100°C'];

// Reyna aftur ignores a press within 400 ms of appearing; this test presses it at once.
clockPastNextGuard();

describe('Level 2 boiling-point bars', () => {
  it('prints each temperature outside the clipping bar track', () => {
    const { container, unmount } = startLevel2();
    const view = within(container);

    // Problem 1, boiling point low to high: CH₄ < HCl < H₂O.
    setOrder(container, 0, problems[0].correctOrder);
    fireEvent.click(button(container, 'Athuga'));

    for (const temp of TEMPS) {
      const hits = view.getAllByText(temp);
      const unclipped = hits.filter((el) => !el.closest('.overflow-hidden'));
      expect(unclipped, temp).toHaveLength(1);
    }
    unmount();
  });

  it('keeps the temperatures back after a first wrong try', () => {
    const { container, unmount } = startLevel2();
    const view = within(container);

    setOrder(container, 0, [...problems[0].correctOrder].reverse());
    fireEvent.click(button(container, 'Athuga'));
    expect(container.textContent).toContain('Rangt');
    for (const temp of TEMPS) expect(view.queryAllByText(temp), temp).toHaveLength(0);
    expect(container.textContent).not.toContain('Raunveruleg suðumörk');

    // A second wrong try settles the problem, and the measured values come with the answer.
    fireEvent.click(button(container, 'Reyna aftur'));
    fireEvent.click(button(container, 'Athuga'));
    expect(container.textContent).toContain('Raunveruleg suðumörk');
    for (const temp of TEMPS) expect(view.getAllByText(temp).length, temp).toBeGreaterThan(0);
    unmount();
  });
});
