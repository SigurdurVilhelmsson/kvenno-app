// @vitest-environment jsdom
import { fireEvent, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { molecules } from '../components/Level1';
import { clockPastNextGuard } from './next-guard-clock';
import { advance, button, setTicks, startLevel1 } from './playthrough';

/**
 * Stig 1 asks which forces act in a molecule, and polarity plus an H–F/O/N bond decide the
 * answer completely. The card used to print both beside the question: whether it is polar, a
 * mark for H on F, O or N only where there was one, and δ labels only on polar molecules. The hint named the polarity too, and mentioned H–F/O/N only where it
 * applied (decisions item 72).
 *
 * The badges wait for the last verdict on a molecule: a right answer, or a second wrong one.
 * A first wrong try leaves a second, so nothing that decides the answer may show then either
 * (docs/game-ux-standard.md). The hint is the same for every molecule. The molecule's shape
 * stays on screen in 2D and 3D, which is the route to the answer.
 */

clockPastNextGuard();

const BADGES = ['Skautuð sameind', 'Óskautuð sameind', 'H bundið við N', 'H bundið við O'];

describe('Stig 1 shows nothing that decides the answer before it is settled', () => {
  it('on every molecule: no polarity or H-bond badge, and one hint for all', () => {
    const { container, unmount } = startLevel1();
    const view = within(container);
    const shown = () => BADGES.filter((badge) => view.queryByText(badge));

    const hints = new Set<string>();
    let polarSeen = 0;
    let hBondSeen = 0;
    let secondTries = 0;
    molecules.forEach((molecule, i) => {
      const { formula } = molecule;
      expect(shown(), `${formula}: badges before the check`).toEqual([]);

      fireEvent.click(button(container, 'Vísbending'));
      hints.add(view.getByText('Vísbending:').parentElement!.textContent!);

      // London forces alone: right for a nonpolar molecule, wrong for the rest.
      setTicks(container, ['london']);
      fireEvent.click(button(container, 'Athuga'));
      if (molecule.correctIMFs.length > 1) {
        secondTries++;
        expect(shown(), `${formula}: badges after a first wrong try`).toEqual([]);
        fireEvent.click(button(container, 'Reyna aftur'));
        expect(shown(), `${formula}: badges on the second try`).toEqual([]);
        fireEvent.click(button(container, 'Athuga'));
      }
      // Settled: the badges come, so the verdict's reason has its evidence beside it.
      const after = shown();
      expect(after.length, `${formula}: badges once settled`).toBeGreaterThan(0);
      if (after.includes('Skautuð sameind')) polarSeen++;
      if (after.some((badge) => badge.startsWith('H bundið'))) hBondSeen++;

      if (i < molecules.length - 1) advance(container);
    });

    expect(hints.size).toBe(1);
    // Holds the test to a pool that has both kinds, so the checks above are not vacuous.
    expect(polarSeen).toBeGreaterThan(0);
    expect(polarSeen).toBeLessThan(molecules.length);
    expect(hBondSeen).toBeGreaterThan(0);
    expect(secondTries).toBeGreaterThan(0);
    unmount();
  });
});
