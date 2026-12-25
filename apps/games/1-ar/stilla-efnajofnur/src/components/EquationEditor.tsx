import type { KeyboardEvent } from 'react';

import type { Molecule } from '../data/reactions';

interface EquationEditorProps {
  reactants: Molecule[];
  products: Molecule[];
  reactantCoeffs: number[];
  productCoeffs: number[];
  onReactantCoeffChange: (index: number, value: number) => void;
  onProductCoeffChange: (index: number, value: number) => void;
  disabled?: boolean;
  /**
   * Inside another card, such as a lab's view: no card of its own, and the phone's
   * tight spacing at every width, so a four-species equation stays on one row in a
   * laptop's column.
   */
  embedded?: boolean;
}

/**
 * Renders a chemical formula with subscript numbers.
 * Converts unicode subscript digits (₀-₉) into <sub> elements.
 */
function FormulaDisplay({ formula }: { formula: string }) {
  const subscriptMap: Record<string, string> = {
    '\u2080': '0',
    '\u2081': '1',
    '\u2082': '2',
    '\u2083': '3',
    '\u2084': '4',
    '\u2085': '5',
    '\u2086': '6',
    '\u2087': '7',
    '\u2088': '8',
    '\u2089': '9',
  };

  const parts: Array<{ text: string; isSub: boolean }> = [];
  let current = '';
  let isSub = false;

  for (const char of formula) {
    if (char in subscriptMap) {
      if (!isSub && current) {
        parts.push({ text: current, isSub: false });
        current = '';
      }
      isSub = true;
      current += subscriptMap[char];
    } else {
      if (isSub && current) {
        parts.push({ text: current, isSub: true });
        current = '';
      }
      isSub = false;
      current += char;
    }
  }
  if (current) {
    parts.push({ text: current, isSub });
  }

  return (
    <span className="formula-display text-lg sm:text-xl font-bold text-warm-800">
      {parts.map((part, i) =>
        part.isSub ? <sub key={i}>{part.text}</sub> : <span key={i}>{part.text}</span>
      )}
    </span>
  );
}

/** Single coefficient control with +/- buttons (44px touch targets + arrow-key support) */
function CoefficientControl({
  value,
  onChange,
  disabled,
  formula,
}: {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  formula: string;
}) {
  const increment = () => onChange(Math.min(9, value + 1));
  const decrement = () => onChange(Math.max(1, value - 1));

  const handleDisplayKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowUp' || e.key === '+') {
      e.preventDefault();
      increment();
    } else if (e.key === 'ArrowDown' || e.key === '-') {
      e.preventDefault();
      decrement();
    }
  };

  // At its limit a button is `aria-disabled`, not `disabled`: a button that
  // switches itself off under the finger drops keyboard focus to the page.
  const buttonClass =
    'coeff-btn w-11 h-11 rounded-lg bg-blue-100 hover:bg-blue-200 disabled:opacity-30 disabled:cursor-not-allowed aria-disabled:opacity-30 aria-disabled:cursor-not-allowed text-blue-700 font-bold text-lg flex items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-1';

  return (
    <div className="flex flex-col items-center gap-1 phone:gap-0.5">
      <button
        onClick={increment}
        disabled={disabled}
        aria-disabled={value >= 9}
        className={buttonClass}
        aria-label={`Hækka stuðul ${formula}`}
      >
        +
      </button>
      <div
        role="spinbutton"
        aria-label={`Stuðull ${formula}`}
        aria-valuenow={value}
        aria-valuemin={1}
        aria-valuemax={9}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={handleDisplayKeyDown}
        className="w-11 h-11 rounded-lg bg-white border-2 border-warm-300 flex items-center justify-center text-xl font-bold text-warm-800 outline-none focus-visible:ring-2 focus-visible:ring-kvenno-orange focus-visible:ring-offset-1 select-none"
      >
        {value}
      </div>
      <button
        onClick={decrement}
        disabled={disabled}
        aria-disabled={value <= 1}
        className={buttonClass}
        aria-label={`Lækka stuðul ${formula}`}
      >
        −
      </button>
    </div>
  );
}

/**
 * EquationEditor - the core interactive component.
 * Shows each molecule with +/- buttons to adjust coefficients,
 * the arrow between reactants and products, and the current coefficients.
 */
export function EquationEditor({
  reactants,
  products,
  reactantCoeffs,
  productCoeffs,
  onReactantCoeffChange,
  onProductCoeffChange,
  disabled,
  embedded = false,
}: EquationEditorProps) {
  /** A class that only the editor standing in its own card takes. */
  const own = (cls: string) => (embedded ? '' : ` ${cls}`);
  return (
    // Tight spacing below sm lets a three-species equation stay on one row of
    // steppers on a 360px phone. touch-manipulation: a student tapping + quickly
    // must not trigger double-tap zoom when a tap lands between two buttons.
    <div
      className={`touch-manipulation${own('bg-white rounded-xl shadow-lg px-2 py-3 sm:p-6 phone:py-2')}`}
    >
      <div
        className={`flex flex-wrap items-center justify-center gap-x-1 gap-y-2${own('sm:gap-3')}`}
      >
        {/* Reactants */}
        {reactants.map((mol, i) => (
          <div key={`r-${i}`} className={`flex items-center gap-1${own('sm:gap-2')}`}>
            {i > 0 && (
              <span className={`text-warm-400 text-xl font-bold mx-0.5${own('sm:mx-1')}`}>+</span>
            )}
            <CoefficientControl
              value={reactantCoeffs[i]}
              onChange={(v) => onReactantCoeffChange(i, v)}
              disabled={disabled}
              formula={mol.formula}
            />
            <FormulaDisplay formula={mol.formula} />
          </div>
        ))}

        {/* Arrow */}
        <span
          className={`text-2xl text-warm-400 font-bold mx-1 select-none${own('sm:text-3xl sm:mx-4')}`}
        >
          →
        </span>

        {/* Products */}
        {products.map((mol, i) => (
          <div key={`p-${i}`} className={`flex items-center gap-1${own('sm:gap-2')}`}>
            {i > 0 && (
              <span className={`text-warm-400 text-xl font-bold mx-0.5${own('sm:mx-1')}`}>+</span>
            )}
            <CoefficientControl
              value={productCoeffs[i]}
              onChange={(v) => onProductCoeffChange(i, v)}
              disabled={disabled}
              formula={mol.formula}
            />
            <FormulaDisplay formula={mol.formula} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default EquationEditor;
