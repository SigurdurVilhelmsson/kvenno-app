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
  /** Inside another card, such as a lab's view: no card of its own. */
  embedded?: boolean;
}

/** The state a formula ends on, `(aq)`, or nothing. */
const stateOf = (formula: string) => formula.match(/\((?:s|l|g|aq)\)$/)?.[0] ?? '';

/**
 * How long an equation is, in letters; a state, written small, counts for half. A phone has
 * room for air between the parts of all but the longest, NaOH + H₂SO₄ → Na₂SO₄ + H₂O and
 * the four-substance ones with states.
 */
const ROOMY_LETTERS = 14;
const lettersIn = (molecules: Molecule[]) =>
  molecules.reduce((sum, { formula }) => sum + formula.length - stateOf(formula).length / 2, 0);

/**
 * Renders a chemical formula with subscript numbers.
 * Converts unicode subscript digits (₀-₉) into <sub> elements.
 */
function FormulaDisplay({ formula: written }: { formula: string }) {
  // The state, `(aq)`, is written smaller: with it a formula is nearly twice as long.
  const state = stateOf(written);
  const formula = written.slice(0, written.length - state.length);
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
    <span className="formula-display whitespace-nowrap font-bold text-warm-800">
      {parts.map((part, i) =>
        part.isSub ? <sub key={i}>{part.text}</sub> : <span key={i}>{part.text}</span>
      )}
      {state && <span className="text-[0.75em]">{state}</span>}
    </span>
  );
}

/**
 * One substance: its coefficient and formula on one line, as the equation is written, with
 * the + above and the − below (44px touch targets, arrow keys on the number).
 *
 * The buttons stand over and under rather than beside, so a substance is no wider than what
 * is written of it. Four substances with a column of buttons beside each took more than a
 * phone or this column on a laptop has, and the last product fell to a line of its own.
 */
function Substance({
  value,
  onChange,
  disabled,
  formula,
  roomy,
}: {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  formula: string;
  roomy: boolean;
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
      <div className={`flex items-center @md:gap-1 ${roomy ? 'gap-1' : 'gap-0.5'}`}>
        <div
          role="spinbutton"
          aria-label={`Stuðull ${formula}`}
          aria-valuenow={value}
          aria-valuemin={1}
          aria-valuemax={9}
          tabIndex={disabled ? -1 : 0}
          onKeyDown={handleDisplayKeyDown}
          className={`${roomy ? 'w-5' : 'w-4'} @md:w-7 h-9 rounded-md bg-white border @md:border-2 border-warm-300 flex items-center justify-center font-bold text-warm-800 outline-none focus-visible:ring-2 focus-visible:ring-kvenno-orange focus-visible:ring-offset-1 select-none`}
        >
          {value}
        </div>
        <FormulaDisplay formula={formula} />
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
 * Shows each substance with +/- buttons to adjust its coefficient, and the arrow between
 * reactants and products.
 *
 * An equation stands on one line wherever it fits, which its own column decides and not the
 * screen (`@container`). Where it does not, it breaks at the arrow and nowhere else, so the
 * products always stand together.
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
  const roomy = lettersIn([...reactants, ...products]) <= ROOMY_LETTERS;
  const gap = `@md:gap-x-2 ${roomy ? 'gap-x-1.5' : 'gap-x-0.5'}`;
  const side = (
    molecules: Molecule[],
    coeffs: number[],
    onChange: (index: number, value: number) => void
  ) =>
    molecules.map((mol, i) => (
      <div key={i} className={`flex items-center ${gap}`}>
        {i > 0 && <span className="text-warm-400 font-bold">+</span>}
        <Substance
          value={coeffs[i]}
          onChange={(v) => onChange(i, v)}
          disabled={disabled}
          formula={mol.formula}
          roomy={roomy}
        />
      </div>
    ));

  return (
    // touch-manipulation: a student tapping + quickly must not trigger double-tap zoom when
    // a tap lands between two buttons.
    <div
      className={`touch-manipulation${embedded ? '' : ' bg-white rounded-xl shadow-lg px-1.5 py-3 sm:p-6 phone:py-2'}`}
    >
      <div className="@container">
        <div
          className={`flex flex-wrap items-center justify-center gap-y-2 text-[15px] @[21rem]:text-base @md:text-lg ${gap}`}
        >
          <div className={`flex flex-wrap items-center justify-center gap-y-2 ${gap}`}>
            {side(reactants, reactantCoeffs, onReactantCoeffChange)}
            <span className="text-[1.35em] leading-none text-warm-400 font-bold select-none">
              →
            </span>
          </div>
          <div className={`flex flex-wrap items-center justify-center gap-y-2 ${gap}`}>
            {side(products, productCoeffs, onProductCoeffChange)}
          </div>
        </div>
      </div>
    </div>
  );
}

export default EquationEditor;
