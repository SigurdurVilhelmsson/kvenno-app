import { describe, expect, it } from 'vitest';

import { LEVEL2_ROUND_ITEMS } from '../components/Level2';
import { LEVEL3_ROUND_ITEMS } from '../components/Level3';
import { ORDER_ROUNDS } from '../data/aefingar';
import { LEVEL2_ROUNDS } from '../data/level2-puzzles';
import { LEVEL3_ROUNDS } from '../data/level3-puzzles';
import { BUFFER_PROBLEMS } from '../data/problems';
import { solveBuffer } from '../engine/buffer';

/** The second time through: as many items, each with an answer of its own. */
describe('the second time through', () => {
  const ratio = (puzzle: { problemId: number }) =>
    solveBuffer(BUFFER_PROBLEMS.find((p) => p.id === puzzle.problemId)!).ratio;

  it('has as many items in every section', () => {
    for (const rounds of [LEVEL2_ROUND_ITEMS, LEVEL3_ROUND_ITEMS, ORDER_ROUNDS]) {
      expect(rounds).toHaveLength(2);
      expect(rounds[1]).toHaveLength(rounds[0].length);
    }
  });

  it('asks for another ratio than the item it stands for, by more than it forgives', () => {
    for (const [first, second] of [LEVEL2_ROUNDS, LEVEL3_ROUNDS]) {
      for (const [i, again] of second.entries()) {
        const before = first[i];
        const off = Math.abs(ratio(again) - ratio(before)) / ratio(before);
        expect(off, `${again.taskIs} / ${before.taskIs}`).toBeGreaterThan(0.1);
      }
    }
  });

  it('keeps the kinds of the practice in their order, and only the three buffers the same', () => {
    const [first, second] = ORDER_ROUNDS;
    expect(second.map((item) => item.kind)).toEqual(first.map((item) => item.kind));
    expect(second.filter((item, i) => item === first[i]).map((item) => item.id)).toEqual([
      'capacity',
    ]);
  });

  it('states the pH in its task that the problem asks for', () => {
    for (const puzzle of [...LEVEL2_ROUNDS[1], ...LEVEL3_ROUNDS[1]]) {
      const problem = BUFFER_PROBLEMS.find((p) => p.id === puzzle.problemId)!;
      expect(puzzle.taskIs).toContain(`pH ${problem.targetPH.toFixed(2).replace('.', ',')}`);
    }
  });
});
