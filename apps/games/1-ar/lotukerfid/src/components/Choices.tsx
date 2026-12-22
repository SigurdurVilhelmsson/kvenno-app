import type { Ref } from 'react';

export interface ChoicesProps {
  /** The id of the element that names the group: the question. */
  labelledBy: string;
  options: string[];
  chosen: string | null;
  onChoose: (option: string) => void;
  /** Closed once `Athuga` has been pressed. */
  disabled: boolean;
  /** Two to a row: for options short enough that no word breaks in half a phone's width. */
  twoUp?: boolean;
  /** Close-set rows, for the column beside the table on a laptop. */
  dense?: boolean;
  groupRef?: Ref<HTMLDivElement>;
}

/**
 * The options of a multiple-choice question, as every game shows them
 * (`docs/game-ux-standard.md`): a group of radios, the one picked outlined in
 * orange, and none coloured right or wrong. The verdict panel alone carries
 * green and red, and the answer is said there in words.
 */
export function Choices({
  labelledBy,
  options,
  chosen,
  onChoose,
  disabled,
  twoUp = false,
  dense = false,
  groupRef,
}: ChoicesProps) {
  return (
    <div
      ref={groupRef}
      role="radiogroup"
      aria-labelledby={labelledBy}
      className={`grid ${dense ? 'gap-2' : 'gap-3 phone:gap-2'} ${twoUp ? 'grid-cols-2' : 'grid-cols-1'}`}
    >
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={chosen === option}
          disabled={disabled}
          onClick={() => onChoose(option)}
          className={`rounded-xl border-2 text-left text-sm font-medium transition-colors disabled:cursor-not-allowed sm:text-base ${
            dense ? 'px-3 py-2' : 'p-3'
          } ${
            chosen === option
              ? 'border-kvenno-orange bg-orange-50 text-warm-900'
              : 'border-warm-300 bg-white text-warm-700 hover:border-warm-500 disabled:text-warm-500 disabled:hover:border-warm-300'
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
