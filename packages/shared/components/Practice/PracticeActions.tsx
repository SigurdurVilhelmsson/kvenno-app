import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

import { useArmedAfter, useArmedSince } from '../../utils/armed';
import type { PracticeRun } from './usePracticeRun';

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
  'flex-1 min-w-0 bg-kvenno-orange-600 hover:bg-kvenno-orange-700 text-white font-bold py-3 px-3 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
const HELP =
  'flex-1 min-w-0 bg-yellow-100 hover:bg-yellow-200 text-yellow-900 font-bold py-3 px-3 rounded-xl transition-colors';

/**
 * What the next hint does to the count (Siggi, 2026-12-24: a hint that keeps
 * the answer from counting says so on its button before it opens).
 * `arithmetic`: it sets the item's own numbers into the formula.
 * `answer`: it states the answer.
 */
export type HintCost = 'arithmetic' | 'answer';

/**
 * The words on a hint button that costs the count: what opens, and the warning
 * under it. One wording in every game, as the three sentences a verdict says
 * afterwards are (`docs/game-ux-standard.md`, The words).
 */
export const HINT_COST_WORDS: Record<HintCost, { opens: string; warning: string }> = {
  arithmetic: { opens: 'Sýna útreikninginn', warning: '(svarið telst þá ekki með)' },
  answer: { opens: 'Sýna svarið', warning: '(svarið telst þá ekki með)' },
};

/** The button's whole text, as a test or a phone path reads it. */
export function hintCostLabel(costs: HintCost): string {
  const { opens, warning } = HINT_COST_WORDS[costs];
  return `${opens} ${warning}`;
}

/**
 * The yellow button beside Athuga. Exported so a game's hint looks like every
 * other. An ordinary hint says `Vísbending` and costs nothing. Pass `costs`
 * for the hint that would do the item's work: the button then says what opens
 * and that the answer will not count, before the student presses it.
 */
export function HintButton({ onClick, costs }: { onClick: () => void; costs?: HintCost }) {
  if (!costs) {
    return (
      <button type="button" onClick={onClick} className={HELP}>
        Vísbending
      </button>
    );
  }
  const { opens, warning } = HINT_COST_WORDS[costs];
  return (
    <button type="button" onClick={onClick} className={HELP} data-hint-costs={costs}>
      {opens} <span className="block text-xs font-normal">{warning}</span>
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
 * Athuga cannot skip the verdict. Athuga is guarded the same way for 400 ms
 * after "Reyna aftur", which stands where Athuga comes back: a double tap
 * there would check the unchanged answer again and spend the second try.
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
  const afterRetry = useArmedSince(400);
  return (
    <div className={`flex gap-3 phone:gap-2 ${className}`} data-practice-actions>
      {!run.answered ? (
        <>
          <button
            key="check"
            type="button"
            ref={checkRef}
            onClick={afterRetry.guard(onCheck)}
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
                afterRetry.mark();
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
            // The next item's Athuga stands where Næsta was, so the same guard
            // covers a double tap here: it must not check an item nobody has read.
            onClick={armed(() => {
              afterRetry.mark();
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
