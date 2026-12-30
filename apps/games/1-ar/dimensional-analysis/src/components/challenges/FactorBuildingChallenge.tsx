import { useEffect, useRef } from 'react';

import { useKept } from '@shared/hooks';
import { formatDecimal, revealSpan } from '@shared/utils';

interface FactorBuildingChallengeProps {
  onComplete: () => void;
  onAttempt: (isIncorrect?: boolean) => void;
}

const availableBlocks = [
  { value: 1000, unit: 'mL', type: 'volume' },
  { value: 1, unit: 'L', type: 'volume' },
  { value: 500, unit: 'mL', type: 'volume' },
  { value: 0.5, unit: 'L', type: 'volume' },
];

type Block = { value: number; unit: string };
type Verdict = 'none' | 'same_unit' | 'wrong_ratio' | 'correct';

function judge(numerator: Block | null, denominator: Block | null): Verdict {
  if (!numerator || !denominator) return 'none';
  if (numerator.unit === denominator.unit) return 'same_unit';
  const numInML = numerator.unit === 'L' ? numerator.value * 1000 : numerator.value;
  const denInML = denominator.unit === 'L' ? denominator.value * 1000 : denominator.value;
  return Math.abs(numInML - denInML) < 0.01 ? 'correct' : 'wrong_ratio';
}

/** A block as the student reads it, with the decimal comma: `0,5 L`. */
function blockLabel(block: Block | null): string {
  return block ? `${formatDecimal(block.value)} ${block.unit}` : '';
}

/**
 * C2: Factor Building - Create a conversion factor that equals 1
 *
 * Students click blocks into a fraction to create a factor = 1.
 * Teaches: A conversion factor equals 1 when numerator and denominator
 * represent the SAME quantity (just with different units).
 */
export function FactorBuildingChallenge({ onComplete, onAttempt }: FactorBuildingChallengeProps) {
  const [numerator, setNumerator] = useKept<Block | null>(
    'FactorBuildingChallenge.numerator',
    null
  );
  const [denominator, setDenominator] = useKept<Block | null>(
    'FactorBuildingChallenge.denominator',
    null
  );

  const verdict = judge(numerator, denominator);
  const isCorrect = verdict === 'correct';
  const errorType = verdict === 'correct' ? 'none' : verdict;

  // Success is reported from the click that completes the fraction, not from an
  // effect. An effect listing `onComplete` re-ran every time the level
  // re-rendered, and reporting success re-renders the level: a loop.
  // Only the tap that completes a fraction can be wrong: the first fills the
  // numerator and a third starts a new fraction.
  const handleBlockClick = (block: Block & { type: string }) => {
    if (!numerator) {
      onAttempt(false);
      setNumerator(block);
    } else if (!denominator) {
      const completes = judge(numerator, block) === 'correct';
      onAttempt(!completes);
      setDenominator(block);
      if (completes) onComplete();
    } else {
      onAttempt(false);
      setNumerator(block);
      setDenominator(null);
    }
  };

  // On a phone this is a column with the error panel after the block tray (CSS
  // order; the panel holds no control), so a verdict appearing on the second
  // tap does not push the blocks down under the finger that is using them.
  // After the tray the panel opens below the fold of a portrait phone, so it is
  // then brought into view — with the fraction above it where both fit. Phone
  // only; focus stays on the block just tapped.
  const fractionRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (errorType === 'none') return;
    revealSpan(errorRef.current, [fractionRef.current, errorRef.current]);
  }, [errorType]);

  return (
    <div className="space-y-6 phone:flex phone:flex-col phone:gap-4 phone:space-y-0">
      {/* Fraction display */}
      <div
        ref={fractionRef}
        className="flex flex-col items-center p-6 sm:p-8 bg-warm-50 rounded-xl phone:p-4"
      >
        {/* Numerator slot */}
        <div
          className={`
          min-w-[120px] sm:min-w-[150px] min-h-[50px] sm:min-h-[60px] p-3 sm:p-4 rounded-lg border-2 border-dashed
          flex items-center justify-center text-base sm:text-lg font-bold
          ${numerator ? 'bg-blue-100 border-blue-400 text-blue-700' : 'bg-warm-100 border-warm-300 text-warm-500'}
        `}
        >
          {numerator ? blockLabel(numerator) : 'Teljari'}
        </div>

        {/* Fraction bar */}
        <div className="w-36 sm:w-48 h-1 bg-warm-800 my-2 sm:my-3" />

        {/* Denominator slot */}
        <div
          className={`
          min-w-[120px] sm:min-w-[150px] min-h-[50px] sm:min-h-[60px] p-3 sm:p-4 rounded-lg border-2 border-dashed
          flex items-center justify-center text-base sm:text-lg font-bold
          ${denominator ? 'bg-green-100 border-green-400 text-green-700' : 'bg-warm-100 border-warm-300 text-warm-500'}
        `}
        >
          {denominator ? blockLabel(denominator) : 'Nefnari'}
        </div>

        {/* Result. A block over itself (1 L / 1 L) really is 1, just not a
            conversion: it reads `= 1` in red, without the tick, and the box
            below says why (decisions item 25 (a)). It read `≠ 1` above that
            box's own `1 L / 1 L = 1,0`. */}
        {numerator && denominator && (
          <div
            className={`mt-4 sm:mt-6 text-xl sm:text-2xl font-bold ${isCorrect ? 'text-green-700' : 'text-red-600'}`}
          >
            {isCorrect
              ? '= 1 ✓'
              : verdict === 'same_unit' && numerator.value === denominator.value
                ? '= 1'
                : '≠ 1'}
          </div>
        )}
      </div>

      {/* Error explanations */}
      {errorType === 'same_unit' && (
        <div
          ref={errorRef}
          className="p-4 bg-red-50 rounded-lg border border-red-200 text-center phone:order-last"
        >
          <p className="text-red-800 font-semibold mb-1">Sama einingin bæði uppi og niðri</p>
          <p className="text-red-600 text-sm">
            {blockLabel(numerator)} / {blockLabel(denominator)} ={' '}
            {numerator && denominator ? formatDecimal(numerator.value / denominator.value, 1) : '?'}
          </p>
          <p className="text-red-700 text-xs mt-2">
            {numerator?.value === denominator?.value
              ? 'Brotið er jafnt og 1 en breytir engri einingu.'
              : 'Rúmmálin þurfa að vera jafnstór og hvort í sinni einingu.'}
          </p>
        </div>
      )}

      {errorType === 'wrong_ratio' && (
        <div
          ref={errorRef}
          className="p-4 bg-red-50 rounded-lg border border-red-200 text-center phone:order-last"
        >
          <p className="text-red-800 font-semibold mb-1">Ekki sama rúmmálið!</p>
          <p className="text-red-600 text-sm">
            {blockLabel(numerator)} ≠ {blockLabel(denominator)}
          </p>
          <p className="text-red-700 text-xs mt-2">
            Mundu: 1000 mL = 1 L. Þetta brot er ekki jafnt 1.
          </p>
        </div>
      )}

      {/* Available blocks */}
      {!isCorrect && (
        <div className="p-4 bg-white rounded-xl border-2 border-warm-200 phone:p-3">
          <p className="text-sm text-warm-600 mb-3 text-center phone:mb-2">
            Veldu tvö rúmmál sem eru <strong>jafnstór</strong>, hvort í sinni einingu:
          </p>
          <div className="flex flex-wrap gap-2 sm:gap-3 justify-center">
            {availableBlocks.map((block, idx) => (
              <button
                key={idx}
                onClick={() => handleBlockClick(block)}
                className={`px-4 sm:px-6 py-3 rounded-lg font-bold transition-colors border-2 text-sm sm:text-base ${
                  (numerator?.value === block.value && numerator?.unit === block.unit) ||
                  (denominator?.value === block.value && denominator?.unit === block.unit)
                    ? 'bg-orange-200 border-orange-400 text-orange-800'
                    : 'bg-orange-100 border-orange-300 text-orange-800 hover:bg-orange-200'
                }`}
              >
                {blockLabel(block)}
              </button>
            ))}
          </div>
          {(numerator || denominator) && (
            <button
              onClick={() => {
                setNumerator(null);
                setDenominator(null);
              }}
              className="mt-4 w-full text-sm text-warm-500 hover:text-warm-700"
            >
              Hreinsa
            </button>
          )}
        </div>
      )}

      {/* Success hint */}
      {isCorrect && (
        <div className="p-4 bg-green-50 rounded-lg border border-green-200 text-center">
          <p className="text-green-800">
            <strong>{blockLabel(numerator)}</strong> og <strong>{blockLabel(denominator)}</strong>{' '}
            eru sama rúmmálið!
          </p>
          <p className="text-green-700 text-sm mt-1">Þess vegna er brotið = 1</p>
        </div>
      )}
    </div>
  );
}
