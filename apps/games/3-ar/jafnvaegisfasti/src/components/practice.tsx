import type { Ref } from 'react';

/**
 * The list of answers Æfa and Beita share. The verdict group, the neutral line
 * under it, the unreadable-entry message, focus after "Reyna aftur", the step
 * chips and the two-column test are the shared ones (`@shared/components`,
 * `@shared/utils`), under the names this game has always used for them.
 */
export {
  EntryAlert,
  STEP_CHIP as CHIP,
  useRetryFocus,
  Verdict,
  VerdictDetail as Detail,
} from '@shared/components';
export { useColumns } from '@shared/utils';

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
