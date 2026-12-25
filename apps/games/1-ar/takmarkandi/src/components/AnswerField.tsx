import type { Ref } from 'react';

import { isEnterPress } from '@shared/utils';

interface AnswerFieldProps {
  /** Unique on the screen: the label and the line under the field hang on it. */
  id: string;
  /** The unit the answer is in, named in the label: `Svar (g):`. */
  unit: string;
  value: string;
  onChange: (value: string) => void;
  /** Enter in the field checks, as `Athuga` does. */
  onEnter: () => void;
  inputRef?: Ref<HTMLInputElement>;
  placeholder: string;
  /** A verdict is on screen: the answer can be read but not changed. */
  readOnly: boolean;
  /** Said under the field when the entry cannot be read. It is not a try. */
  alert: string | null;
}

/**
 * Stig 3's answer field: the unit in its label, a text field that keeps the
 * Icelandic decimal comma (a number field would eat it before the game saw
 * it), and the line that asks again for an entry that cannot be read.
 */
export function AnswerField({
  id,
  unit,
  value,
  onChange,
  onEnter,
  inputRef,
  placeholder,
  readOnly,
  alert,
}: AnswerFieldProps) {
  return (
    <div className="space-y-2">
      {/* The label on the field's row: a line saved on a phone, where the keyboard takes half. */}
      <div className="flex items-center gap-3">
        <label htmlFor={id} className="shrink-0 text-sm font-medium text-warm-700">
          Svar ({unit}):
        </label>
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
          aria-describedby={alert ? `${id}-alert` : undefined}
          className={`w-full min-w-0 flex-1 rounded-xl border-2 px-4 py-3 font-mono text-lg focus:outline-none read-only:bg-warm-50 phone:px-3 ${
            alert ? 'border-amber-500' : 'border-warm-300 focus:border-kvenno-orange'
          }`}
        />
      </div>
      {alert && (
        <p id={`${id}-alert`} role="alert" className="text-sm text-amber-800">
          {alert}
        </p>
      )}
    </div>
  );
}
