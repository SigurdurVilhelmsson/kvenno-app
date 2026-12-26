import type { ReactNode, Ref } from 'react';

import { WrittenNumberRow } from '@shared/components';
import { isEnterPress } from '@shared/utils';

interface AnswerFieldProps {
  /** Unique on the screen: the label and the messages under the field hang on it. */
  id: string;
  /** The unit the answer is in, named in the label: `Svar (g/mól):`. */
  unit: string;
  /** How far from the right answer one may be, `±5 %`. Said beside the label. */
  tolerance: string;
  value: string;
  onChange: (value: string) => void;
  /** Enter in the field checks, as `Athuga` does. */
  onEnter: () => void;
  inputRef?: Ref<HTMLInputElement>;
  /**
   * A count of particles is written as two fields, the digits and a power of ten, as
   * Einingagreining's large numbers are. Pass the power's text and its setter; `value` is then
   * the digits.
   */
  power?: { value: string; onChange: (value: string) => void };
  placeholder?: string;
  /** A verdict is on screen: the answer can be read but not changed. */
  readOnly: boolean;
  /** Said under the field when the entry cannot be read. It is not a try. */
  alert: string | null;
  /** A line under the field on how to write the answer. */
  help?: string;
  /** The game's own tools for this answer (`Lotukerfið`), under the field. */
  children?: ReactNode;
}

const FIELD = (alert: string | null) =>
  `rounded-xl border-2 py-3 font-mono text-lg focus:outline-none read-only:bg-warm-50 ${
    alert ? 'border-amber-500' : 'border-warm-300 focus:border-kvenno-orange'
  }`;

/**
 * The answer field of all three levels: the unit in its label, a text field
 * that keeps the Icelandic decimal comma (a number field would eat it before
 * the game saw it), and the line that asks again for an entry that cannot be
 * read. With `power` it is the digits, `× 10` and a power of ten.
 */
export function AnswerField({
  id,
  unit,
  tolerance,
  value,
  onChange,
  onEnter,
  inputRef,
  power,
  placeholder,
  readOnly,
  alert,
  help,
  children,
}: AnswerFieldProps) {
  const described = [alert ? `${id}-alert` : null, `${id}-tolerance`, help ? `${id}-help` : null]
    .filter(Boolean)
    .join(' ');
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <label htmlFor={id} className="text-sm font-medium text-warm-700">
          Svar ({unit}):
        </label>
        <span id={`${id}-tolerance`} className="text-xs text-warm-600">
          Vikmörk: {tolerance}
        </span>
      </div>
      {power ? (
        <WrittenNumberRow
          id={id}
          inputRef={inputRef}
          entry={{ mantissa: value, exponent: power.value }}
          onChange={(patch) => {
            if (patch.mantissa !== undefined) onChange(patch.mantissa);
            if (patch.exponent !== undefined) power.onChange(patch.exponent);
          }}
          readOnly={readOnly}
          invalid={alert !== null}
          describedBy={described}
          // Digits without their power are ten thousand million million times too small.
          enterOpensPower
          onEnter={onEnter}
          enterKeyHint="done"
          fieldClassName={FIELD(alert)}
        />
      ) : (
        <input
          id={id}
          ref={inputRef}
          type="text"
          inputMode="decimal"
          enterKeyHint="done"
          value={value}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
          // Not while an input method is still composing, and not once a verdict shows.
          onKeyDown={(e) => {
            if (isEnterPress(e) && !readOnly) onEnter();
          }}
          placeholder={placeholder}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={alert ? true : undefined}
          aria-describedby={described}
          className={`w-full min-w-0 px-4 phone:px-3 ${FIELD(alert)}`}
        />
      )}
      {alert && (
        <p id={`${id}-alert`} role="alert" className="text-sm text-amber-800">
          {alert}
        </p>
      )}
      {help && (
        <p id={`${id}-help`} className="text-xs text-warm-600">
          {help}
        </p>
      )}
      {children}
    </div>
  );
}

/** A tool of the game's own beside an answer: grey, since it is neither the action nor help. */
export function ToolButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-xl bg-warm-200 px-4 py-2.5 text-sm font-semibold text-warm-800 transition-colors hover:bg-warm-300 pointer-coarse:min-h-11"
    >
      {children}
    </button>
  );
}
