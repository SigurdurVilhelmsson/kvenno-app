import { useRef, type KeyboardEvent, type Ref } from 'react';

import { DECIMAL_INPUT_PROPS, isEnterPress, type ScientificEntry } from '@shared/utils';

import { toggleSign } from './ScientificInput';

/**
 * A number a student writes as two fields: the digits, `× 10`, and a power of ten that may be
 * left empty.
 *
 * `ScientificInput` is the row for a value that always has a power, as an equilibrium constant
 * does. This one is for an answer that may be either: Einingagreining's rounding and its largest
 * conversions, and since 2026-12-26 Mólhugtakið's counts of particles, which were typed as
 * `2,5e20` into one field. No student has met that notation.
 *
 * Both fields raise the decimal keypad; that keypad has no minus key on an iPhone, so the `±`
 * button flips the sign of the power. It shows only on a touch screen, since a desktop keyboard
 * has a minus key.
 *
 * Neither field carries a numeric placeholder. Markverðir stafir's old one, `t.d. 2,50`, was the answer to
 * its own third item.
 */
export function WrittenNumberRow({
  entry,
  onChange,
  disabled = false,
  readOnly = false,
  id,
  inputRef,
  digitsLabel,
  describedBy,
  invalid = false,
  fieldClassName = 'rounded-lg border-2 border-warm-300 py-2 text-lg',
  onEnter,
  enterOpensPower = false,
  enterKeyHint,
}: {
  entry: ScientificEntry;
  onChange: (patch: Partial<ScientificEntry>) => void;
  disabled?: boolean;
  /** A verdict is on screen: what was written can be read but not changed. */
  readOnly?: boolean;
  /** The id of the digits field, for a label of its own. */
  id?: string;
  /** The digits field, for a game that hands focus back to it. */
  inputRef?: Ref<HTMLInputElement>;
  /** The accessible name of the digits field, where no label names it by `id`. */
  digitsLabel?: string;
  describedBy?: string;
  /** What stands in the fields could not be read. */
  invalid?: boolean;
  /** Border, padding and type size, so each level keeps its own look. */
  fieldClassName?: string;
  /** Enter in either field: send the answer, or move on to the next field. */
  onEnter?: () => void;
  /** Enter in the digits goes to the power of ten while that is empty, and sends only then. */
  enterOpensPower?: boolean;
  /** The label on the phone keyboard's Enter key. */
  enterKeyHint?: 'done' | 'next';
}) {
  const powerField = useRef<HTMLInputElement>(null);
  const press = (after: () => void) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (!onEnter || readOnly || !isEnterPress(e)) return;
    e.preventDefault();
    after();
  };
  const send = () => onEnter?.();
  const toPower = enterOpensPower && entry.exponent.trim() === '';
  return (
    <div className="flex w-full min-w-0 items-center gap-1.5 sm:w-auto sm:gap-2">
      <input
        {...DECIMAL_INPUT_PROPS}
        id={id}
        ref={inputRef}
        value={entry.mantissa}
        onChange={(e) => onChange({ mantissa: e.target.value })}
        onKeyDown={press(toPower ? () => powerField.current?.focus() : send)}
        enterKeyHint={toPower ? 'next' : enterKeyHint}
        disabled={disabled}
        readOnly={readOnly}
        autoComplete="off"
        aria-label={digitsLabel}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        className={`w-0 min-w-0 flex-1 px-3 sm:w-40 sm:flex-none ${fieldClassName}`}
      />
      {/* Grey until there is a power: a plainly written 1200 is not 1200 × 10. */}
      <span
        className={`shrink-0 whitespace-nowrap font-mono text-lg ${
          entry.exponent.trim() === '' ? 'text-warm-400' : 'text-warm-800'
        }`}
      >
        × 10
      </span>
      <input
        {...DECIMAL_INPUT_PROPS}
        ref={powerField}
        value={entry.exponent}
        onChange={(e) => onChange({ exponent: e.target.value })}
        onKeyDown={press(send)}
        enterKeyHint={enterKeyHint}
        disabled={disabled}
        readOnly={readOnly}
        autoComplete="off"
        aria-label="Veldisvísir"
        placeholder="veldi"
        className={`w-14 shrink-0 px-1 text-center font-mono placeholder:text-sm sm:w-20 ${fieldClassName}`}
      />
      <button
        type="button"
        onClick={() => onChange({ exponent: toggleSign(entry.exponent) })}
        disabled={disabled || readOnly}
        aria-label="Skipta um formerki á veldisvísi"
        className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-warm-300 bg-white font-mono text-lg text-warm-700 disabled:opacity-60 pointer-coarse:inline-flex"
      >
        ±
      </button>
    </div>
  );
}
