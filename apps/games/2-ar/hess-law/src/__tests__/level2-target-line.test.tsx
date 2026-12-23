// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { check, clockPastNextGuard, solvePuzzle } from './level-play';
import { Level2 } from '../components/Level2';
import { PUZZLES } from '../data/puzzles';

/**
 * Stig 2's card says `ΔH = ? kJ (finndu þetta!)`, and the energy drawing beside it used to
 * draw the target as a `Markmið` line as soon as one equation was chosen, so a student could
 * steer the staircase onto the line instead of working out the value (decisions item 76).
 * The line then waited for a check, right or wrong. Under a wrong check it still handed over
 * the number being looked for, so since the move to the shared design (2026-12-23) it is drawn
 * only once the puzzle is solved.
 *
 * Queries are scoped to the render's container because the repo runs vitest with `retry: 2`.
 */

clockPastNextGuard();
afterEach(cleanup);

function svgTexts(container: HTMLElement): string[] {
  const svg = container.querySelector('svg[role="img"]');
  return svg ? [...svg.querySelectorAll('text')].map((t) => t.textContent ?? '') : [];
}

/** The line's label on the drawing, or its key in the legend under it. */
function hasTarget(container: HTMLElement): boolean {
  return [...container.querySelectorAll('text, span')].some((el) => el.textContent === 'Markmið');
}

describe('hess-law level 2 target line', () => {
  it('is not drawn until the puzzle is solved', () => {
    const { container } = render(<Level2 onComplete={() => {}} onBack={() => {}} />);
    const page = within(container);
    const [combustion, monoxide] = Array.from(
      container.querySelectorAll<HTMLElement>('[data-equation-card]')
    );
    fireEvent.click(combustion);
    fireEvent.click(monoxide);

    expect(container.querySelector('svg[role="img"]')).not.toBeNull();
    expect(svgTexts(container)).not.toContain('Markmið');
    expect(hasTarget(container)).toBe(false);

    // A wrong check: the verdict says what differs, and the target's ΔH stays out.
    check(page);
    expect(page.getByText('Rangt')).toBeTruthy();
    expect(hasTarget(container)).toBe(false);
    expect(container.textContent).toContain('ΔH = ? kJ');

    fireEvent.click(page.getByRole('button', { name: 'Hreinsa' }));
    solvePuzzle(page, container, PUZZLES[0]);
    expect(page.getByText('Rétt!')).toBeTruthy();
    expect(svgTexts(container)).toContain('Markmið');
  });
});
