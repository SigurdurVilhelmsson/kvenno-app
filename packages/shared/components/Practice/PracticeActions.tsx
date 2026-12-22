import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

import type { PracticeRun } from './usePracticeRun';
import { useArmedAfter, useArmedSince } from '../../utils/armed';

export interface PracticeActionsProps {
  /** The run from `usePracticeRun`. */
  run: Pick<PracticeRun, 'answered' | 'canRetry' | 'isLast' | 'armKey'>;
  onCheck: () => void;
  onRetry: () => void;
  onNext: () => void;
  /** False while there is nothing to check yet (no option picked, an empty field). */
  canCheck?: boolean;
  /** Beside Athuga before the commit: the `Vísbending` button, where the item has a hint. */
  secondary?: ReactNode;
  checkRef?: Ref<HTMLButtonElement>;
  nextRef?: Ref<HTMLButtonElement>;
  className?: string;
}

const PRIMARY =
  'flex-1 min-w-0 bg-kvenno-orange hover:bg-kvenno-orange-600 text-white font-bold py-3 px-3 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
const HELP =
  'flex-1 min-w-0 bg-yellow-100 hover:bg-yellow-200 text-yellow-900 font-bold py-3 px-3 rounded-xl transition-colors';

/** The yellow button beside Athuga. Exported so a game's hint looks like every other. */
export function HintButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={HELP}>
      Vísbending
    </button>
  );
}

/**
 * One button of an action row, for the few screens whose row is not a plain
 * practice loop (a step that must be right before the next opens). `primary`
 * is the orange action, `help` the yellow one. The label is still one of the
 * standard's words.
 */
export function ActionButton({
  kind = 'primary',
  buttonRef,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  kind?: 'primary' | 'help';
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  return (
    <button type="button" {...props} ref={buttonRef} className={kind === 'help' ? HELP : PRIMARY} />
  );
}

/**
 * The one action row of a practice loop (`docs/game-ux-standard.md`). Before
 * the commit: `Athuga`, with the hint beside it. After: `Reyna aftur` while a
 * second try is open, and `Næsta` (`Sjá niðurstöður` on the last item).
 *
 * Athuga and Næsta are separate elements, and everything that appears after a
 * commit is guarded by `useArmedAfter`, so the second tap of a double tap on
 * Athuga cannot skip the verdict. The other way round is guarded too: Athuga
 * comes back where `Reyna aftur` or Næsta was, and drops a press within 400 ms
 * of either, so a double tap cannot check the old answer a second time.
 */
export function PracticeActions({
  run,
  onCheck,
  onRetry,
  onNext,
  canCheck = true,
  secondary,
  checkRef,
  nextRef,
  className = '',
}: PracticeActionsProps) {
  const armed = useArmedAfter(400, run.armKey);
  const swap = useArmedSince(400);
  return (
    <div className={`flex gap-3 phone:gap-2 ${className}`} data-practice-actions>
      {!run.answered ? (
        <>
          <button
            key="check"
            type="button"
            ref={checkRef}
            onClick={swap.guard(onCheck)}
            disabled={!canCheck}
            className={PRIMARY}
          >
            Athuga
          </button>
          {secondary}
        </>
      ) : (
        <>
          {run.canRetry && (
            <button
              key="retry"
              type="button"
              onClick={armed(() => {
                swap.start();
                onRetry();
              })}
              className={HELP}
            >
              Reyna aftur
            </button>
          )}
          <button
            key="next"
            type="button"
            ref={nextRef}
            onClick={armed(() => {
              swap.start();
              onNext();
            })}
            className={PRIMARY}
          >
            {run.isLast ? 'Sjá niðurstöður' : 'Næsta'}
          </button>
        </>
      )}
    </div>
  );
}
