import { CHALLENGES } from '../data/challenges';
import { PUZZLES } from '../data/puzzles';

/** One item of Stig 1 or one puzzle of Stig 2, named by an address. */
export interface PuzzleVisit {
  level: 1 | 2;
  /** Its number in the level, 1 for the first. In Stig 2 the Ítarefni puzzles are last. */
  nr: number;
}

const COUNTS: Record<string, number> = { '1': CHALLENGES.length, '2': PUZZLES.length };

/**
 * The puzzle an address asks for (Siggi, 2026-12-24: "An address opens one puzzle of Stig 1
 * or Stig 2, for a teacher who wants it on the board"). `?stig=1&nr=3` is the third item of
 * Stig 1 and `?stig=2&nr=7` the seventh puzzle of Stig 2, which until then was reached by a
 * wrong check and `Sleppa` six times.
 *
 * Anything else is no visit, and the game opens on its menu as always: a level with no
 * number, a number the level does not have, a number that is not a whole one.
 */
export function puzzleFromAddress(search: string): PuzzleVisit | null {
  const params = new URLSearchParams(search);
  const stig = params.get('stig') ?? '';
  const nr = params.get('nr') ?? '';
  const count = COUNTS[stig];
  if (count === undefined || !/^[1-9]\d*$/.test(nr)) return null;
  const n = Number(nr);
  return n <= count ? { level: stig === '1' ? 1 : 2, nr: n } : null;
}
