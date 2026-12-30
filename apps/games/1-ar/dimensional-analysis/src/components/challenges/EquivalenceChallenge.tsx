import { useKept } from '@shared/hooks';
import { formatDecimal } from '@shared/utils';

import { BALANCE_BEAKER_ML, VolumeBalance } from '../VolumeBalance';

/** The most the right glass holds, in litres. */
const MOST = BALANCE_BEAKER_ML / 1000;

interface EquivalenceChallengeProps {
  onComplete: () => void;
  onAttempt: (isIncorrect?: boolean) => void;
}

/**
 * C1: Unit Equivalence - Find how many L equals 1000 mL
 *
 * Students adjust ONLY the L value to match 1000 mL.
 * Teaches: "Different numbers with different units = same amount"
 */
export function EquivalenceChallenge({ onComplete, onAttempt }: EquivalenceChallengeProps) {
  const [rightValue, setRightValue] = useKept('EquivalenceChallenge.rightValue', 0);

  const isCorrect = rightValue === 1;

  // Success is reported from the click that reaches 1 L, not from an effect.
  // An effect listing `onComplete` re-ran every time the level re-rendered,
  // and reporting success re-renders the level: a loop.
  // A press is wrong when it brings the value no closer to 1 L — an overshoot
  // or a step the wrong way — so stepping up 0,1 at a time towards the answer
  // never counts as a wrong try.
  const stepped = (delta: number) => Number((rightValue + delta).toFixed(1));
  // A step the glass has no room for is greyed, so no live button does nothing.
  // `aria-disabled` and not `disabled`: the button just pressed keeps the focus.
  const fits = (delta: number) => stepped(delta) >= 0 && stepped(delta) <= MOST;
  const adjustValue = (delta: number) => {
    if (!fits(delta)) return;
    const newValue = stepped(delta);
    const distance = (value: number) => Number(Math.abs(value - 1).toFixed(1));
    onAttempt(distance(newValue) >= distance(rightValue));
    setRightValue(newValue);
    if (newValue === 1) onComplete();
  };

  return (
    <div className="space-y-6 phone:space-y-3">
      <VolumeBalance left={{ value: 1000, unit: 'mL' }} right={{ value: rightValue, unit: 'L' }} />

      {!isCorrect && (
        <div className="flex flex-col items-center gap-4 p-4 sm:p-6 bg-warm-50 rounded-xl phone:gap-3 phone:p-3">
          {/* The instruction above asks the same question; a phone reads it once. */}
          <p className="text-warm-700 font-semibold phone:sr-only">
            Hversu margir lítrar jafngilda 1000 mL?
          </p>

          <div className="flex items-center gap-3">
            <span className="text-4xl font-bold text-warm-800">{formatDecimal(rightValue)}</span>
            <span className="text-2xl font-bold text-warm-800">L</span>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:justify-center sm:gap-3">
            {[-1, -0.5, -0.1, 0.1, 0.5, 1].map((delta) => {
              const sizeClass = Math.abs(delta) === 1 ? 'text-lg' : '';
              return (
                <button
                  key={delta}
                  onClick={() => adjustValue(delta)}
                  aria-disabled={!fits(delta)}
                  aria-label={`${delta > 0 ? 'Bæta við' : 'Draga frá'} ${formatDecimal(Math.abs(delta))} lítra`}
                  className={`min-h-[44px] min-w-[44px] px-2 sm:px-4 py-3 phone:py-2 rounded-lg font-bold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-400 ${fits(delta) ? 'bg-blue-100 text-blue-800 hover:bg-blue-200' : 'cursor-not-allowed bg-warm-100 text-warm-400'} ${sizeClass}`}
                >
                  {`${delta > 0 ? '+' : '−'}${formatDecimal(Math.abs(delta))}`}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
