import type { ReactNode, Ref } from 'react';

export interface ChoiceOption {
  id: string;
  text: string;
  correct: boolean;
  explanation: string;
}

interface OptionListProps {
  options: ChoiceOption[];
  selected: string | null;
  onSelect: (id: string) => void;
  /** Closed once the item is checked. The choice stays marked. */
  disabled: boolean;
  /** The question, as the group's name. */
  label: string;
  groupRef?: Ref<HTMLDivElement>;
  className?: string;
  /** Wraps an option's text, e.g. to keep a formula on one line. */
  renderText?: (text: string) => ReactNode;
}

/** A full stop where the data left one out, so two reasons can follow each other. */
const sentence = (text: string) => (/[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);

/**
 * The reason under a verdict. A right answer and a first wrong one get the
 * chosen option's own reason, which says what is wrong with it and no more.
 * A second wrong one also prints the answer.
 */
export function choiceReason(
  picked: ChoiceOption,
  options: ChoiceOption[],
  showAnswer: boolean
): string {
  const right = options.find((option) => option.correct);
  if (picked.correct || !showAnswer || !right) return picked.explanation;
  return `${sentence(picked.explanation)} Rétt svar: ${sentence(right.text)} ${right.explanation}`;
}

/**
 * The options of a multiple-choice item, lettered a to d in the order shown.
 * The choice is marked in orange and nothing is coloured right or wrong here:
 * the verdict and its reason are in the `FeedbackPanel` under the list
 * (docs/game-ux-standard.md).
 */
export function OptionList({
  options,
  selected,
  onSelect,
  disabled,
  label,
  groupRef,
  className = '',
  renderText = (text) => text,
}: OptionListProps) {
  return (
    <div
      ref={groupRef}
      role="radiogroup"
      tabIndex={-1}
      aria-label={label}
      className={`outline-none ${className}`}
    >
      {options.map((option) => {
        const chosen = selected === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={chosen}
            onClick={() => onSelect(option.id)}
            disabled={disabled}
            className={`w-full p-4 phone:p-3 rounded-xl border-2 text-left transition-colors disabled:cursor-not-allowed ${
              chosen
                ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                : `border-warm-200 bg-white text-warm-700 ${disabled ? 'opacity-60' : 'hover:border-warm-400'}`
            }`}
          >
            <div className="flex items-start gap-3">
              <span className="font-bold text-warm-500 uppercase">{option.id}.</span>
              <span className="flex-1">{renderText(option.text)}</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
