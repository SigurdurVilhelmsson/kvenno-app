import type { ReactNode } from 'react';

export interface SegmentsProps<T extends string | number> {
  /** What the buttons set. It names the group and stands beside or over them. */
  label: string;
  /** `disabled` for a value that cannot be set now: the row stands still as others change. */
  options: { value: T; text: ReactNode; disabled?: boolean }[];
  value: T | null;
  onChoose: (value: T) => void;
  /** The label over its buttons and not beside them, for a row of four or more. */
  stacked?: boolean;
  /** A narrow column for the label, when it is only a formula and the buttons hold long words. */
  shortLabel?: boolean;
  /** Buttons in a row. Without it three, or five when there are more than three. */
  columns?: 1 | 2 | 3 | 4 | 5;
}

const COLUMNS = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
};

/**
 * One setting of a page to try things on (`docs/game-ux-standard.md`): a row of buttons, the
 * one it stands at in orange. It sets something and grades nothing, so it is no `OptionList`.
 */
export function Segments<T extends string | number>({
  label,
  options,
  value,
  onChoose,
  stacked = false,
  shortLabel = false,
  columns = options.length > 3 ? 5 : 3,
}: SegmentsProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={
        stacked
          ? ''
          : `grid items-center gap-2 ${shortLabel ? 'grid-cols-[2.75rem_1fr]' : 'grid-cols-[4.75rem_1fr]'}`
      }
    >
      <span
        className={`text-sm font-semibold leading-snug text-warm-700 ${stacked ? 'block' : ''}`}
        aria-hidden="true"
      >
        {label}
      </span>
      <span className={`grid gap-1.5 ${stacked ? 'mt-1' : ''} ${COLUMNS[columns]}`}>
        {options.map(({ value: own, text, disabled = false }) => (
          <button
            key={own}
            type="button"
            aria-pressed={own === value}
            disabled={disabled}
            onClick={() => onChoose(own)}
            className={`min-h-11 whitespace-nowrap rounded-lg border-2 px-0.5 text-sm font-semibold transition-colors disabled:opacity-40 phone-land:text-xs ${
              own === value
                ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                : 'border-warm-200 bg-white text-warm-700 enabled:hover:border-warm-400'
            }`}
          >
            {text}
          </button>
        ))}
      </span>
    </div>
  );
}
