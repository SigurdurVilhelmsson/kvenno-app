import type { ReactNode, Ref } from 'react';

export interface ChoiceOption {
  id: string;
  /** What the student reads on the option. */
  label: ReactNode;
}

interface OptionListBase {
  options: readonly ChoiceOption[];
  /** The question, as the group's accessible name. */
  label: string;
  /** Closed once the item is checked. What was chosen stays marked. */
  disabled?: boolean;
  groupRef?: Ref<HTMLDivElement>;
  /** The group's layout: columns and margins. One column when left out. */
  className?: string;
  /** Added to every option, e.g. `font-mono` or `justify-center`. */
  optionClassName?: string;
}

interface PickOne extends OptionListBase {
  multiple?: false;
  selected: string | null;
  onSelect: (id: string) => void;
}

interface PickSeveral extends OptionListBase {
  /** Every option that applies is ticked; `onSelect` is called with the one tapped. */
  multiple: true;
  selected: ReadonlySet<string>;
  onSelect: (id: string) => void;
}

export type OptionListProps = PickOne | PickSeveral;

/**
 * The options of a choice item in a practice loop (`docs/game-ux-standard.md`).
 * The choice is marked in orange and can be changed until `Athuga`. Nothing is
 * coloured right or wrong here: the verdict and its reason are in the
 * `FeedbackPanel` under the list, so a first wrong try does not show the
 * answer. `PredictionStep` draws its options the same way.
 *
 * With `multiple` the options are checkboxes with a tick box, so a student can
 * see that more than one may apply.
 */
export function OptionList(props: OptionListProps) {
  const {
    options,
    label,
    disabled = false,
    groupRef,
    className = '',
    optionClassName = '',
  } = props;
  const isChosen = (id: string) =>
    props.multiple ? props.selected.has(id) : props.selected === id;
  return (
    <div
      ref={groupRef}
      role={props.multiple ? 'group' : 'radiogroup'}
      tabIndex={-1}
      aria-label={label}
      className={`grid gap-2 outline-none ${className}`}
    >
      {options.map((option) => {
        const chosen = isChosen(option.id);
        return (
          <button
            key={option.id}
            type="button"
            role={props.multiple ? 'checkbox' : 'radio'}
            aria-checked={chosen}
            disabled={disabled}
            onClick={() => props.onSelect(option.id)}
            className={`flex min-h-11 items-center gap-2 rounded-lg border-2 px-3 py-2 text-left text-sm sm:text-base font-semibold transition-colors disabled:cursor-not-allowed ${
              chosen
                ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400 disabled:opacity-60'
            } ${optionClassName}`}
          >
            {props.multiple && (
              <span
                aria-hidden="true"
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 text-xs leading-none ${
                  chosen
                    ? 'border-kvenno-orange bg-kvenno-orange text-white'
                    : 'border-warm-400 bg-white text-transparent'
                }`}
              >
                ✓
              </span>
            )}
            <span className="min-w-0 flex-1">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** An option whose data says why it is right or wrong. */
export interface ReasonedOption {
  text: string;
  correct: boolean;
  explanation: string;
}

/** A full stop where the data left one out, so two reasons can follow each other. */
const sentence = (text: string) => (/[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);

/**
 * The reason under a verdict on a choice. A right answer and a first wrong one
 * get the chosen option's own reason, which says what is wrong with it and no
 * more. A second wrong one also prints the answer, as `Rétt svar: …`.
 */
export function choiceReason(
  picked: ReasonedOption,
  options: readonly ReasonedOption[],
  showAnswer: boolean
): string {
  const right = options.find((option) => option.correct);
  if (picked.correct || !showAnswer || !right) return picked.explanation;
  return `${sentence(picked.explanation)} Rétt svar: ${sentence(right.text)} ${right.explanation}`;
}
