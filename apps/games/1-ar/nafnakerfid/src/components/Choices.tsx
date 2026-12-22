import type { ReactNode, Ref } from 'react';

export interface Choice {
  id: string;
  label: ReactNode;
  /** A line under the label: what the option means. */
  detail?: string;
}

export interface ChoicesProps {
  /** The id of the element that names the group: the question. */
  labelledBy: string;
  options: Choice[];
  chosen: string | null;
  onChoose: (id: string) => void;
  /** Closed once `Athuga` has been pressed. */
  disabled: boolean;
  /** Two to a row at every width: for options short enough that no word breaks in half a phone. */
  twoUp?: boolean;
  /**
   * Two to a row on a phone held upright only. On its side the options have half the screen's
   * width, where two to a row breaks every label over three lines.
   */
  phoneTwoUp?: boolean;
  groupRef?: Ref<HTMLDivElement>;
}

/**
 * The options of a multiple-choice question, as every game shows them
 * (`docs/game-ux-standard.md`): a group of radios, the one picked outlined in
 * orange, and none coloured right or wrong. The verdict panel alone carries
 * green and red, and the answer is said there in words. Once the verdict
 * shows, a phone keeps only the option that was picked, so the verdict and the
 * button after it share the screen with the question.
 */
export function Choices({
  labelledBy,
  options,
  chosen,
  onChoose,
  disabled,
  twoUp = false,
  phoneTwoUp = false,
  groupRef,
}: ChoicesProps) {
  return (
    <div
      ref={groupRef}
      role="radiogroup"
      tabIndex={-1}
      aria-labelledby={labelledBy}
      className={`grid gap-3 outline-none phone:gap-2 ${
        twoUp
          ? 'grid-cols-2'
          : phoneTwoUp
            ? 'grid-cols-1 phone:grid-cols-2 phone-land:grid-cols-1'
            : 'grid-cols-1'
      }`}
    >
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={chosen === option.id}
          disabled={disabled}
          onClick={() => onChoose(option.id)}
          className={`min-h-[44px] rounded-xl border-2 p-3 text-left text-sm font-medium transition-colors disabled:cursor-not-allowed sm:text-base phone:px-2 phone:py-2 ${
            chosen === option.id
              ? 'border-kvenno-orange bg-orange-50 text-warm-900'
              : 'border-warm-300 bg-white text-warm-700 hover:border-warm-500 disabled:text-warm-500 disabled:hover:border-warm-300'
          } ${disabled && chosen !== option.id ? 'phone:hidden' : ''}`}
        >
          <span className="block font-semibold">{option.label}</span>
          {option.detail && (
            <span className="block text-xs font-normal text-warm-600 sm:text-sm">
              {option.detail}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
