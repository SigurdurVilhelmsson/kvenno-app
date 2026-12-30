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
  /**
   * The words of every option centred in it: for short answers set in columns (a number, a
   * symbol, one word). A drawing given as the label is centred too. Left out, they start at the
   * option's left edge.
   */
  centered?: boolean;
  /** 18 px words at every width, for the same short answers. Left out: 14 px, 16 px from `sm`. */
  large?: boolean;
  /**
   * Added to every option, for what the option does not set itself: `font-mono`, a `phone:`
   * padding. Alignment, size and weight are not for this prop. The option sets them, and of two
   * classes that set one property the later one in the stylesheet wins, whatever the order
   * here: `text-center` loses to the option's `text-left`, `text-lg` to its `text-sm` and
   * `font-bold` to its `font-semibold`. `justify-center` does nothing either, since the label
   * fills the option. Use `centered` and `large`. Padding likewise: a bare `p-3` changes
   * nothing beside the option's `px-3 py-2`, and `px-2` or `py-1` loses to them. A larger one
   * (`py-3`) or one under a variant (`phone:py-1`, `sm:p-4`) wins. `ux-standard.test.ts`
   * fails on the classes that lose.
   */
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
    centered = false,
    large = false,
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
            className={`flex min-h-11 items-center gap-2 rounded-lg border-2 px-3 py-2 ${
              centered ? 'text-center' : 'text-left'
            } ${
              large ? 'text-lg' : 'text-sm sm:text-base'
            } font-semibold transition-colors disabled:cursor-not-allowed ${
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
                    ? 'border-kvenno-orange-600 bg-kvenno-orange-600 text-white'
                    : 'border-warm-400 bg-white text-transparent'
                }`}
              >
                ✓
              </span>
            )}
            {/* A drawing is a block, which `text-center` does not move: the margins centre it. */}
            <span className={`min-w-0 flex-1 ${centered ? '[&>svg]:mx-auto' : ''}`}>
              {option.label}
            </span>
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
