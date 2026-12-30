import { useCallback } from 'react';

import { useKept } from '../../hooks/useKept';
import type { RunRecord } from './runRecord';
import { useRunRecord, type RunRecordOptions, type RunStart } from './useRunRecord';

export type { RunStart };

/**
 * The state of one practice run, as `docs/game-ux-standard.md` sets it for
 * every game: one item at a time, one uncounted second try, then the answer.
 *
 *   - `check(right)` commits the answer shown. A right answer counts unless the
 *     game had already printed the answer for this item (mobile-pass decision
 *     1 (b)).
 *   - After a wrong first try `canRetry` is true and `showAnswer` is false: the
 *     verdict says what is wrong and does not give the answer.
 *   - A second wrong try sets `showAnswer`, and only `next()` is left.
 *   - `next()` after the last item sets `done`; the caller shows the result.
 *
 * A run also keeps how each item went (`runRecord`), and the result shows it. From there a student
 * may practise the missed ones alone: the same section again, `index` going from one missed item to
 * the next, and the count left as the run ended. So `restart()` answers whether the run is
 * `fresh`, and a section that draws its items draws new ones only then.
 *
 * It grades nothing itself: the game decides what is right and tells it.
 */
export interface PracticeRun {
  /** The item being answered, from 0. */
  index: number;
  total: number;
  /** A verdict is on screen. */
  answered: boolean;
  /** The answer on screen was right. */
  isRight: boolean;
  /** How many times this item has been checked. */
  attempts: number;
  /** The verdict may offer `Reyna aftur`. */
  canRetry: boolean;
  /** The verdict should print the answer: the second try was wrong too. */
  showAnswer: boolean;
  /** Right answers so far, by the counting rule above. */
  correctCount: number;
  /** How each item went (`runRecord`). */
  record: RunRecord;
  /** The missed items of a finished run are on screen again, and nothing counts. */
  repeating: boolean;
  isLast: boolean;
  /** The last item has been left. */
  done: boolean;
  /** The item `next()` opens, or null on the last one. */
  nextIndex: number | null;
  /**
   * `told`: the page had given the answer before it was right, so it does not count.
   * `tried`: a wrong answer was given before this one without `check`, so it is no first try.
   */
  check: (right: boolean, told?: boolean, tried?: boolean) => void;
  retry: () => void;
  next: () => void;
  /** Answers what starts: a new run or the missed items again, and the item it opens on. */
  restart: () => RunStart;
  /** Changes whenever the action row changes meaning; pass it to `useArmedAfter`. */
  armKey: string;
}

export function usePracticeRun(total: number, options: RunRecordOptions = {}): PracticeRun {
  const { name = 'run' } = options;
  const notes = useRunRecord(total, options);
  const { note, following, restart: restartNotes } = notes;
  const [index, setIndex] = useKept(`${name}.index`, notes.start);
  const [answered, setAnswered] = useKept(`${name}.answered`, false);
  const [isRight, setIsRight] = useKept(`${name}.isRight`, false);
  const [attempts, setAttempts] = useKept(`${name}.attempts`, 0);
  const [printed, setPrinted] = useKept(`${name}.printed`, false);
  const [done, setDone] = useKept(`${name}.done`, false);

  const check = useCallback(
    (right: boolean, told = false, tried = false) => {
      if (answered) return;
      setAnswered(true);
      setIsRight(right);
      setAttempts(attempts + 1);
      if (!right && attempts >= 1) setPrinted(true);
      note(index, { right, told: told || printed, tried: tried || attempts > 0 });
    },
    [answered, attempts, index, note, printed, setAnswered, setAttempts, setIsRight, setPrinted]
  );

  const retry = useCallback(() => {
    setAnswered(false);
    setIsRight(false);
  }, [setAnswered, setIsRight]);

  const clear = useCallback(() => {
    setAnswered(false);
    setIsRight(false);
    setAttempts(0);
    setPrinted(false);
  }, [setAnswered, setAttempts, setIsRight, setPrinted]);

  const nextIndex = following(index);

  const next = useCallback(() => {
    // Passed without an answer.
    if (!notes.record.items[index]) note(index, { right: false });
    if (nextIndex === null) {
      setDone(true);
      return;
    }
    setIndex(nextIndex);
    clear();
  }, [clear, index, nextIndex, note, notes.record, setDone, setIndex]);

  const restart = useCallback(() => {
    const start = restartNotes();
    setIndex(start.index);
    clear();
    setDone(false);
    return start;
  }, [clear, restartNotes, setDone, setIndex]);

  return {
    index,
    total,
    answered,
    isRight,
    attempts,
    canRetry: answered && !isRight && !printed,
    showAnswer: answered && !isRight && printed,
    correctCount: notes.correctCount,
    record: notes.record,
    repeating: notes.repeating,
    isLast: nextIndex === null,
    nextIndex,
    done,
    check,
    retry,
    next,
    restart,
    armKey: `${index}:${answered}:${attempts}:${done}`,
  };
}
