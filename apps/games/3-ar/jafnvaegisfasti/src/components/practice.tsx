import { useLayoutEffect, useRef, useSyncExternalStore, type ReactNode, type Ref } from 'react';

import { FeedbackPanel } from '@shared/components';
import {
  focusTarget,
  INVALID_ENTRY_MESSAGE,
  PHONE_LAND_QUERY,
  revealSpan,
  useIsWide,
  type InvalidReason,
} from '@shared/utils';

/**
 * The few parts Æfa and Beita share, on top of the shared practice parts
 * (`docs/game-ux-standard.md`).
 */

export interface Option<T extends string> {
  id: T;
  label: string;
}

/**
 * A question with one answer among a few: radios, the choice in orange, and no
 * green or red on the options, since the verdict panel says which was right.
 * Closed after Athuga and cleared by "Reyna aftur". `2-ar/kinetics` builds the
 * same list; the shared one replaces both when it reaches `@shared/components`.
 */
export function OptionList<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled = false,
  listRef,
  className = '',
}: {
  /** The question, for a screen reader. */
  label: string;
  options: Option<T>[];
  value: T | null;
  onChange: (id: T) => void;
  disabled?: boolean;
  listRef?: Ref<HTMLDivElement>;
  className?: string;
}) {
  return (
    <div
      ref={listRef}
      role="radiogroup"
      tabIndex={-1}
      aria-label={label}
      className={`grid gap-2 outline-none ${className}`}
    >
      {options.map((option) => {
        const chosen = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={chosen}
            disabled={disabled}
            onClick={() => onChange(option.id)}
            className={`min-h-11 rounded-lg border-2 px-4 py-2 text-left transition-colors disabled:cursor-not-allowed ${
              chosen
                ? 'border-kvenno-orange bg-orange-50 font-semibold text-warm-900'
                : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * The verdict on one step: the shared panel, which prints `Rétt!` or `Rangt`,
 * with the reason under it, inside the group focus moves to. `children` is what
 * the game prints once the answer is out: the expression, the worked numbers.
 */
export function Verdict({
  groupRef,
  right,
  reason,
  children,
  className = '',
}: {
  groupRef?: Ref<HTMLDivElement>;
  right: boolean;
  reason: string;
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
      <FeedbackPanel
        feedback={{ isCorrect: right, explanation: reason }}
        config={{ showExplanation: true }}
      />
      {children}
    </div>
  );
}

/** Neutral information under a verdict: a worked line, a note, where the numbers came from. */
export function Detail({ children }: { children: ReactNode }) {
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
}: {
  alertRef: Ref<HTMLDivElement>;
  reason: InvalidReason;
  empty: string;
}) {
  return (
    <div
      ref={alertRef}
      role="alert"
      className="mb-4 rounded-lg border-2 border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 phone:mb-3 phone:p-2.5"
    >
      {reason === 'tomt' ? empty : INVALID_ENTRY_MESSAGE[reason]}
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
export const CHIP = {
  open: 'border-warm-700 bg-warm-700 font-semibold text-white',
  other: 'border-warm-300 bg-white text-warm-700',
};

const onItsSide = () =>
  typeof window.matchMedia === 'function' && window.matchMedia(PHONE_LAND_QUERY).matches;

function subscribeSide(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => {};
  const list = window.matchMedia(PHONE_LAND_QUERY);
  list.addEventListener?.('change', onChange);
  return () => list.removeEventListener?.('change', onChange);
}

/**
 * Where a problem stands beside the step being worked rather than above it: a
 * phone on its side (`land`), and a laptop too (`beside`). For markup that has
 * to move between the two columns, which CSS cannot do for a block that takes
 * focus. Both are false in jsdom, so tests see one column.
 */
export function useColumns(): { land: boolean; beside: boolean } {
  const wide = useIsWide();
  const land = useSyncExternalStore(subscribeSide, onItsSide, () => false);
  return { land, beside: land || wide };
}
