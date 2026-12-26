// @vitest-environment jsdom
import { render, fireEvent, cleanup, within } from '@testing-library/react';
import { describe, it, expect, afterEach, vi } from 'vitest';

import { Level2 } from '../components/Level2';
import { PUZZLES } from '../data/puzzles';
import {
  advance,
  check,
  clockPastNextGuard,
  missPuzzle,
  skipPuzzle,
  solvePuzzle,
  TAUGHT,
  verdictText,
} from './level-play';

/**
 * Drives the real Level 2 on puzzle 5 (SO₂ + ½O₂ → SO₃, ΔH = −99,0 kJ).
 *
 * 3 × (S + O₂ → SO₂) with 2 × (S + 3/2O₂ → SO₃) reversed also sums to −99,0 kJ, and the
 * level used to mark it correct because it compared only the sum. Queries are scoped to
 * each render's container because the repo runs vitest with `retry: 2`.
 *
 * The level is one run, forward only: puzzle 5 is reached by solving the four before it.
 */

clockPastNextGuard();
afterEach(cleanup);

function openPuzzle5(onComplete: (correct: number, total: number) => void = () => {}) {
  const view = render(<Level2 onComplete={onComplete} onBack={() => {}} />);
  const page = within(view.container);
  for (const puzzle of PUZZLES.slice(0, 4)) {
    solvePuzzle(page, view.container, puzzle);
    advance(page);
  }
  // The two equation cards; each holds a select button and its Snúa and ×n buttons.
  const [so2, so3] = Array.from(
    view.container.querySelectorAll<HTMLElement>('[data-equation-card]')
  );
  return { page, so2, so3, view };
}

describe('hess-law level 2 grading', () => {
  it('rejects a combination that only matches the target ΔH', () => {
    const { page, so2, so3, view } = openPuzzle5();
    fireEvent.click(within(so2).getByRole('button', { name: 'Margfalda með 3' }));
    fireEvent.click(within(so3).getByRole('button', { name: 'Snúa við jöfnu' }));
    fireEvent.click(within(so3).getByRole('button', { name: 'Margfalda með 2' }));
    fireEvent.click(so2);
    fireEvent.click(so3);

    // A tenth from the target's −98,9, which a grader on the number alone would pass.
    // Printed with the decimal comma.
    expect(page.getAllByText('−99,0 kJ').length).toBeGreaterThan(0);

    check(page);
    expect(verdictText(view.container)).toMatch(/^✗\s*Rangt/);
    expect(page.queryByText('Rétt!')).toBeNull();
    // Nothing was closed: the row keeps Athuga, and has no Reyna aftur and no Næsta.
    expect(page.getByRole('button', { name: 'Athuga' })).toBeTruthy();
    expect(page.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    expect(page.queryByRole('button', { name: 'Næsta' })).toBeNull();
  });

  it('accepts the combination that builds the target equation', () => {
    const { page, so2, so3, view } = openPuzzle5();
    fireEvent.click(within(so2).getByRole('button', { name: 'Snúa við jöfnu' }));
    fireEvent.click(so2);
    fireEvent.click(so3);
    check(page);
    expect(page.getByText('Rétt!')).toBeTruthy();
    // The worked explanation prints its numbers with the decimal comma.
    expect(verdictText(view.container)).toMatch(/\+296,8 \+ \(−395,7\) = −98,9 kJ/);
    // Solved, the cards are closed and the row is Næsta alone.
    expect(page.queryByRole('button', { name: 'Athuga' })).toBeNull();
    expect(page.queryByRole('button', { name: 'Hreinsa' })).toBeNull();
    const turn = within(so2).getByRole('button', { name: 'Snúa við jöfnu' });
    expect((turn as HTMLButtonElement).disabled).toBe(true);
  });

  it('withdraws a checked verdict when the combination is changed afterwards', () => {
    // Check a wrong answer, then fix it. The verdict line used to follow the cards live,
    // so it read "✓ Rétt! Athugaðu hvort …" — a pass beside the wrong-answer advice, with
    // no point given and the puzzle still counted open.
    const onComplete = vi.fn();
    const { page, so2, so3, view } = openPuzzle5(onComplete);
    fireEvent.click(so2);
    fireEvent.click(so3);
    check(page);
    expect(verdictText(view.container)).toMatch(/^✗\s*Rangt/);

    fireEvent.click(within(so2).getByRole('button', { name: 'Snúa við jöfnu' }));
    expect(verdictText(view.container)).toBe('');

    // Checking again grades the combination now on the cards, and counts it.
    check(page);
    expect(verdictText(view.container)).toMatch(/Rétt!.*Snúa við jöfnu 1/);
    advance(page);
    // The one counted puzzle left is passed with Sleppa, and the level ends: four solved on
    // the way here, and the fixed one. The Ítarefni puzzles are not in the count.
    for (let n = 6; n <= TAUGHT.length; n++) skipPuzzle(page, view.container);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(5, TAUGHT.length);
  });

  it('keeps a wrong verdict when a multiplier already chosen is tapped again', () => {
    const { page, so2, so3, view } = openPuzzle5();
    fireEvent.click(so2);
    fireEvent.click(so3);
    check(page);
    fireEvent.click(within(so3).getByRole('button', { name: 'Margfalda með 1' }));
    expect(verdictText(view.container)).toMatch(/^✗\s*Rangt/);
  });

  it('says what is wrong once, under one `Rangt`', () => {
    // Puzzle 1 with only its first equation: plainly wrong, whatever the grader.
    const view = render(<Level2 onComplete={() => {}} onBack={() => {}} />);
    const page = within(view.container);
    missPuzzle(page, view.container);
    // The line used to read "✗ Ekki rétt. Ekki rétt. Athugaðu …".
    expect(verdictText(view.container).match(/Rangt|Ekki rétt/g)).toHaveLength(1);
  });

  it('drops the second tap of a double tap on Athuga, which would land on Sleppa', () => {
    vi.restoreAllMocks();
    let now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const view = render(<Level2 onComplete={() => {}} onBack={() => {}} />);
    const page = within(view.container);
    missPuzzle(page, view.container);
    now += 150;
    fireEvent.click(page.getByRole('button', { name: 'Sleppa' }));
    expect(view.container.textContent).toContain(PUZZLES[0].title);
    now += 400;
    fireEvent.click(page.getByRole('button', { name: 'Sleppa' }));
    expect(view.container.textContent).toContain(PUZZLES[1].title);
  });

  it('labels each equation card with its ΔH in Icelandic notation', () => {
    const { so2 } = openPuzzle5();
    expect(so2.getAttribute('aria-label')).toMatch(/ΔH = −296,8 kJ$/);
  });
});

/**
 * Each equation card was a role="button" div holding its own Snúa and ×n buttons: a button
 * a screen reader cannot present, since a button may not contain buttons (REVIEW-QUEUE D1).
 * The card is now a group, and choosing it is a real toggle button.
 */
describe('hess-law level 2 equation cards', () => {
  it('nest no button inside a button, and select through a real toggle', () => {
    const { so2 } = openPuzzle5();
    expect(document.querySelectorAll('[role="button"] button, button button')).toHaveLength(0);
    const select = within(so2).getAllByRole('button')[0];
    expect(select.getAttribute('aria-pressed')).toBe('false');
    expect(select.getAttribute('aria-label')).toMatch(/→ .*, ΔH = /);
    fireEvent.click(select);
    expect(select.getAttribute('aria-pressed')).toBe('true');
  });
});
