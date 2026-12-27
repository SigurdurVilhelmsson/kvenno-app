import { useLayoutEffect, useRef, type ReactNode, type Ref } from 'react';

import { focusTarget, revealSpan } from '../../utils/reveal';
import { INVALID_ENTRY_MESSAGE, type InvalidReason } from '../../utils/scientific';
import { FeedbackPanel } from '../FeedbackPanel';

/**
 * The small parts a practice screen puts around the shared loop
 * (`docs/game-ux-standard.md`): the verdict group, the neutral line under it,
 * the message for an entry that cannot be read, focus after "Reyna aftur" and
 * the grey chips that name a task or a step.
 */

/**
 * The verdict on one step: the shared panel, which prints `Rétt!` or `Rangt`,
 * with the reason under it, inside the group focus moves to. `children` is what
 * the game prints once the answer is out: the expression, the worked numbers.
 * `caption` names what was judged, where the verdict stands above a new question
 * and `Rangt` would otherwise read as the answer to that one.
 */
export function Verdict({
  groupRef,
  caption,
  right,
  reason,
  reasonView,
  children,
  className = '',
}: {
  groupRef?: Ref<HTMLDivElement>;
  caption?: string;
  right: boolean;
  reason: string;
  /** `reason` laid out by the game (a unit kept on one line), in the same words. */
  reasonView?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      ref={groupRef}
      role="group"
      tabIndex={-1}
      aria-label="Niðurstaða"
      data-verdict
      className={`space-y-2 outline-none ${className}`}
    >
      {caption && <p className="text-sm font-semibold text-warm-700">{caption}</p>}
      <FeedbackPanel
        feedback={{ isCorrect: right, explanation: reason }}
        explanationView={reasonView}
        config={{ showExplanation: true }}
      />
      {children}
    </div>
  );
}

/** Neutral information under a verdict: a worked line, a note, where the numbers came from. */
export function VerdictDetail({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900 phone:p-2.5">
      {children}
    </div>
  );
}

/** An entry that cannot be read: said under the fields, and not a try. */
export function EntryAlert({
  alertRef,
  reason,
  empty,
  unreadable,
}: {
  alertRef?: Ref<HTMLDivElement>;
  reason: InvalidReason;
  /** What to say when nothing was typed: which fields, and an example. */
  empty: string;
  /**
   * What to say when the entry is not a number, where the shared sentence does
   * not fit: that one describes the two fields of `ScientificInput`.
   */
  unreadable?: string;
}) {
  return (
    <div
      ref={alertRef}
      role="alert"
      className="mb-4 rounded-lg border-2 border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 phone:mb-3 phone:p-2.5"
    >
      {reason === 'tomt'
        ? empty
        : reason === 'olaesilegt' && unreadable
          ? unreadable
          : INVALID_ENTRY_MESSAGE[reason]}
    </div>
  );
}

/**
 * "Reyna aftur" removes the verdict it sat under, so focus would fall to
 * `<body>`. Each time `retries` grows, the control comes back on screen with
 * its Athuga (on a phone) and takes focus.
 */
export function useRetryFocus(
  retries: number,
  get: () => { bottom: Element | null; tops: (Element | null)[]; focus: HTMLElement | null }
): void {
  const shown = useRef(retries);
  const latest = useRef(get);
  latest.current = get;
  useLayoutEffect(() => {
    if (shown.current === retries) return;
    shown.current = retries;
    const target = latest.current();
    revealSpan(target.bottom, target.tops);
    focusTarget(target.focus);
  }, [retries]);
}

/** The chips that name a task or a step: neutral grey, the open one dark. */
export const STEP_CHIP = {
  open: 'border-warm-700 bg-warm-700 font-semibold text-white',
  other: 'border-warm-300 bg-white text-warm-700',
};
