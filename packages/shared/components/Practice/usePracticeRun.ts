import { useCallback, useState } from 'react';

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
  isLast: boolean;
  /** The last item has been left. */
  done: boolean;
  check: (right: boolean) => void;
  retry: () => void;
  next: () => void;
  restart: () => void;
  /** Changes whenever the action row changes meaning; pass it to `useArmedAfter`. */
  armKey: string;
}

export function usePracticeRun(total: number): PracticeRun {
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [isRight, setIsRight] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [printed, setPrinted] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);

  const check = useCallback(
    (right: boolean) => {
      if (answered) return;
      setAnswered(true);
      setIsRight(right);
      setAttempts(attempts + 1);
      if (right && !printed) setCorrectCount((n) => n + 1);
      if (!right && attempts >= 1) setPrinted(true);
    },
    [answered, attempts, printed]
  );

  const retry = useCallback(() => {
    setAnswered(false);
    setIsRight(false);
  }, []);

  const next = useCallback(() => {
    if (index + 1 >= total) {
      setDone(true);
      return;
    }
    setIndex(index + 1);
    setAnswered(false);
    setIsRight(false);
    setAttempts(0);
    setPrinted(false);
  }, [index, total]);

  const restart = useCallback(() => {
    setIndex(0);
    setAnswered(false);
    setIsRight(false);
    setAttempts(0);
    setPrinted(false);
    setCorrectCount(0);
    setDone(false);
  }, []);

  return {
    index,
    total,
    answered,
    isRight,
    attempts,
    canRetry: answered && !isRight && !printed,
    showAnswer: answered && !isRight && printed,
    correctCount,
    isLast: index + 1 >= total,
    done,
    check,
    retry,
    next,
    restart,
    armKey: `${index}:${answered}:${attempts}:${done}`,
  };
}
