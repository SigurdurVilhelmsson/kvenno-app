import type { ReactNode, Ref } from 'react';

import { isEnterPress } from '@shared/utils';

interface AnswerFieldProps {
  /** Unique on the screen: the label and the messages under the field hang on it. */
  id: string;
  /** The unit the answer is in, named in the label: `Svar (g/mól):`. */
  unit: string;
  value: string;
  onChange: (value: string) => void;
  /** Enter in the field checks, as `Athuga` does. */
  onEnter: () => void;
  inputRef?: Ref<HTMLInputElement>;
  /**
   * The keyboard a phone opens. An Avogadro-scale answer needs the full one:
   * a decimal keypad has no `e`, `×` or `^` to write a power of ten with.
   */
  inputMode: 'decimal' | 'text';
  placeholder: string;
  /** A verdict is on screen: the answer can be read but not changed. */
  readOnly: boolean;
  /** Said under the field when the entry cannot be read. It is not a try. */
  alert: string | null;
  /** A line under the field on how to write the answer. */
  help?: string;
  /** The game's own tools for this answer (`Lotukerfið`), under the field. */
  children?: ReactNode;
}

/**
 * The answer field of all three levels: the unit in its label, a text field
 * that keeps the Icelandic decimal comma (a number field would eat it before
 * the game saw it), and the line that asks again for an entry that cannot be
 * read.
 */
export function AnswerField({
  id,
  unit,
  value,
  onChange,
  onEnter,
  inputRef,
  inputMode,
  placeholder,
  readOnly,
  alert,
  help,
  children,
}: AnswerFieldProps) {
  const described = [alert ? `${id}-alert` : null, help ? `${id}-help` : null]
    .filter(Boolean)
    .join(' ');
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-warm-700">
        Svar ({unit}):
      </label>
      <input
        id={id}
        ref={inputRef}
        type="text"
        inputMode={inputMode}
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
        aria-describedby={described || undefined}
        className={`w-full min-w-0 rounded-xl border-2 px-4 py-3 font-mono text-lg focus:outline-none read-only:bg-warm-50 phone:px-3 ${
          alert ? 'border-amber-500' : 'border-warm-300 focus:border-kvenno-orange'
        }`}
      />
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
