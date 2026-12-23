// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { advance, button, formulaOf, poolButtons, setOrder, startLevel2 } from './playthrough';
import { problems } from '../components/Level2';

/**
 * Stig 2 asks the student to rank compounds, picking them from a pool. The pool listed them in
 * data order, and on problems 4, 5, 8, 9 and 10 the data order IS the answer, so tapping the
 * pool top to bottom was correct on half the level without reading anything. The table beside
 * the slots listed them in the same order and leaked the same way.
 *
 * Both now list the compounds in a fresh order per problem. This plays the whole level many
 * times over and asserts two things: every problem is shown in more than one order (it fails
 * against no shuffle), and ranking by the compounds themselves is still graded correct every
 * time, whatever order they were offered in (it fails against a shuffle that graded positions).
 */

// Problem 6 has two compounds, so a run shows its data order half the time: twelve runs all
// agreeing by chance is 1 in 2 048, and the suite retries.
const RUNS = 12;

// Næsta ignores a press within 400 ms of appearing; these tests press it at once.
clockPastNextGuard();

describe('Stig 2 pool order', () => {
  it('offers each problem in varying order and grades the ranking, not the position', () => {
    const ordersSeen = problems.map(() => new Set<string>());

    for (let run = 0; run < RUNS; run++) {
      const { container, onComplete, unmount } = startLevel2();
      problems.forEach((problem, p) => {
        const pool = poolButtons(container).map(formulaOf);
        expect([...pool].sort(), `problem ${problem.id}: pool`).toEqual(
          problem.compounds.map((c) => c.formula).sort()
        );
        ordersSeen[p].add(pool.join(' | '));

        // The information table lists the compounds in the same order as the pool.
        // The cell's first span is the formula; a phone prints the molar mass after it.
        const rows = [...container.querySelectorAll('tbody tr td:first-child')].map((td) =>
          td.querySelector('span')!.textContent!.trim()
        );
        expect(rows, `problem ${problem.id}: table`).toEqual(pool);

        setOrder(container, p, problem.correctOrder);
        fireEvent.click(button(container, 'Athuga'));
        expect(container.textContent, `problem ${problem.id}`).toContain('Rétt!');
        advance(container);
      });

      expect(onComplete).toHaveBeenCalledWith(problems.length, problems.length);
      unmount();
    }

    problems.forEach((problem, p) => {
      expect(ordersSeen[p].size, `problem ${problem.id}: distinct pool orders`).toBeGreaterThan(1);
    });
  }, 30_000);
});
