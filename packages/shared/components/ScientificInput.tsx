import { useRef } from 'react';

import { DECIMAL_INPUT_PROPS } from '@shared/utils';

/**
 * An answer in scientific notation: a number, `× 10`, and a power of ten.
 *
 * Shared since 2026-11-15, when `3-ar/thermodynamics-predictor` became the third
 * game to ask for K in scientific notation: `3-ar/jafnvaegisfasti` and
 * `3-ar/leysnijafnvaegi` each kept a copy until then, so a student moving along
 * the Y3 chain meets one control, not three that drift apart.
 *
 * **The sign button is the reason this is a component.** Both fields raise the
 * decimal keypad, which is right for the digits and wrong for the power: on an
 * iPhone that keypad has no minus key at all, and most equilibrium constants
 * and solubilities carry a negative exponent. So a student on an
 * iPhone could type the right digits and not the power the field asks for.
 * The `±` button flips the sign of whatever is in the exponent field. It shows
 * only on
 * a touch screen; a desktop keyboard has a minus key, and the desktop row is
 * left exactly as it was.
 *
 * Below `sm` the two fields may shrink and the labels may not, so the row fits
 * a 320 px screen without `× 10` breaking onto a line of its own.
 *
 * Enter in the number moves on to the power of ten, and Enter there submits
 * (`onSubmit`), so a phone keyboard's own key finishes the answer (design P12).
 */

interface Props {
  /** Written before the number, e.g. `K =` or `x =`. */
  prefix?: string;
  /**
   * What the two fields are an answer for, read out by a screen reader as the
   * name of the row. Defaults to `prefix`; pass it where the name sits outside
   * the row instead, as `jafnvaegisfasti`'s Kp heading does. Without it the fields are only
   * "Tala" and "Veldisvísir", with nothing saying which quantity they are.
   */
  label?: string;
  mantissa: string;
  exponent: string;
  onMantissaChange: (value: string) => void;
  onExponentChange: (value: string) => void;
  mantissaPlaceholder: string;
  exponentPlaceholder: string;
  disabled?: boolean;
  className?: string;
  /** Called on Enter in the power-of-ten field. */
  onSubmit?: () => void;
}

/**
 * Flip the sign of a typed exponent: `5` → `-5`, `-5` → `5`, empty → `-`. An explicit `+5`
 * flips to `-5`, not `-+5`, which nothing could read.
 */
export function toggleSign(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('-') || trimmed.startsWith('−')) return trimmed.slice(1);
  return `-${trimmed.replace(/^\+/, '')}`;
}

export function ScientificInput({
  prefix,
  label,
  mantissa,
  exponent,
  onMantissaChange,
  onExponentChange,
  mantissaPlaceholder,
  exponentPlaceholder,
  disabled = false,
  className = '',
  onSubmit,
}: Props) {
  const name = label ?? prefix;
  const exponentField = useRef<HTMLInputElement>(null);
  return (
    <div
      role={name ? 'group' : undefined}
      aria-label={name}
      className={`flex items-center gap-1.5 sm:gap-2 ${className}`}
    >
      {prefix && (
        <span className="shrink-0 whitespace-nowrap font-mono text-lg text-warm-700">{prefix}</span>
      )}
      <input
        {...DECIMAL_INPUT_PROPS}
        autoComplete="off"
        value={mantissa}
        onChange={(e) => onMantissaChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          if (e.repeat) return;
          exponentField.current?.focus();
        }}
        enterKeyHint="next"
        disabled={disabled}
        placeholder={mantissaPlaceholder}
        aria-label="Tala"
        className="w-28 min-w-0 rounded-lg border-2 border-warm-300 px-2 py-2 text-center font-mono text-lg disabled:bg-warm-100 sm:px-3"
      />
      <span className="shrink-0 whitespace-nowrap font-mono text-lg text-warm-700">× 10</span>
      <input
        {...DECIMAL_INPUT_PROPS}
        autoComplete="off"
        ref={exponentField}
        value={exponent}
        onChange={(e) => onExponentChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || !onSubmit) return;
          e.preventDefault();
          // A key held down in the first field repeats here, and would send a half-typed answer.
          if (e.repeat) return;
          onSubmit();
        }}
        enterKeyHint="done"
        disabled={disabled}
        placeholder={exponentPlaceholder}
        aria-label="Veldisvísir"
        className="w-20 min-w-0 rounded-lg border-2 border-warm-300 px-1 py-2 text-center font-mono text-lg disabled:bg-warm-100 sm:px-3"
      />
      <button
        type="button"
        onClick={() => onExponentChange(toggleSign(exponent))}
        disabled={disabled}
        aria-label="Skipta um formerki á veldisvísi"
        className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-warm-300 bg-white font-mono text-lg text-warm-700 disabled:opacity-60 pointer-coarse:inline-flex"
      >
        ±
      </button>
    </div>
  );
}
