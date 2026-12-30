import { type ReactNode, useId, useRef } from 'react';

import { useKept } from '../../hooks/useKept';
import { useArmedAfter } from '../../utils/armed';
import { useColumns } from '../../utils/columns';
import { useIsWide, useRevealAfterCommit } from '../../utils/reveal';

export interface PredictionOption {
  id: string;
  label: ReactNode;
}

export interface PredictionStepProps {
  /** What the student is asked to predict. */
  question: ReactNode;
  /** Two to four things that could happen. */
  options: PredictionOption[];
  /** The option that is what happens. */
  outcome: string;
  /** What happens, shown only after the prediction is in: a picture, a reading, a run. */
  children: ReactNode;
  /** One or two sentences of why. */
  explanation: ReactNode;
  /** Called with the option picked once the student has pressed `Áfram`. */
  onDone: (picked: string) => void;
  /**
   * Shown above the options before the commit: the set-up the question is about. A function is
   * told whether the outcome is showing, for a set-up whose picture the outcome draws again
   * with the answer in it: one picture then stands where two would.
   */
  setup?: ReactNode | ((revealed: boolean) => ReactNode);
}

/**
 * Predict, then see (`docs/game-ux-standard.md`). The student commits to what
 * will happen before the game shows it, which is the step that makes a
 * demonstration teach. It is the same four moves in every game:
 *
 *   `Spá` and the question → pick an option → `Sjá hvað gerist` → what happens,
 *   whether the prediction held, and why → `Áfram`.
 *
 * Nothing here is counted and nothing is red: a prediction that did not hold
 * is the useful kind.
 */
export function PredictionStep({
  question,
  options,
  outcome,
  children,
  explanation,
  onDone,
  setup,
}: PredictionStepProps) {
  const [picked, setPicked] = useKept<string | null>('PredictionStep.picked', null);
  const [revealed, setRevealed] = useKept('PredictionStep.revealed', false);
  const questionId = useId();
  const verdictId = useId();
  const resultRef = useRef<HTMLDivElement>(null);
  const promptRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);

  // After the commit focus moves to what happened, not to Áfram, and on a phone
  // the page shows Áfram with as much above it as fits. Where what happened is
  // taller than the screen it starts at the top of it (whole).
  useRevealAfterCommit(
    revealed,
    () => ({
      bottom: doneRef.current,
      tops: [promptRef.current, resultRef.current],
      focus: resultRef.current,
    }),
    { whole: true }
  );
  const armed = useArmedAfter(400, revealed);

  const held = picked === outcome;
  const wide = useIsWide();
  const { land } = useColumns();
  const shownSetup = typeof setup === 'function' ? setup(revealed) : setup;

  const prompt = (
    <div ref={promptRef} data-item-start>
      <div className="text-xs font-semibold uppercase tracking-wide text-kvenno-orange-700">
        Spá
      </div>
      {!wide && shownSetup && <div className="mt-2">{shownSetup}</div>}
      <p
        id={questionId}
        data-prediction-question
        className="mt-2 text-base sm:text-lg font-semibold text-warm-800"
      >
        {question}
      </p>
    </div>
  );

  const choices = (
    <div
      role="radiogroup"
      aria-labelledby={questionId}
      className="mt-3 grid gap-2 phone:mt-2 phone-land:mt-0"
    >
      {options.map((option) => {
        const chosen = picked === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={chosen}
            disabled={revealed}
            onClick={() => setPicked(option.id)}
            // Once the outcome is showing, a phone keeps only the option
            // picked, so what happened and Áfram fit under it.
            className={`min-h-11 rounded-lg border-2 px-3 py-2 text-left text-sm sm:text-base font-semibold transition-colors disabled:cursor-not-allowed ${
              chosen
                ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                : `border-warm-200 bg-white text-warm-700 hover:border-warm-400 disabled:opacity-60 ${
                    revealed ? 'phone:hidden' : ''
                  }`
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );

  const action = !revealed ? (
    <button
      key="reveal"
      type="button"
      disabled={picked === null}
      onClick={() => setRevealed(true)}
      className="mt-4 w-full bg-kvenno-orange-600 hover:bg-kvenno-orange-700 text-white font-bold py-3 px-3 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed phone:mt-3"
    >
      Sjá hvað gerist
    </button>
  ) : (
    <button
      key="done"
      type="button"
      ref={doneRef}
      onClick={armed(() => picked !== null && onDone(picked))}
      className="mt-4 w-full bg-kvenno-orange-600 hover:bg-kvenno-orange-700 text-white font-bold py-3 px-3 rounded-xl transition-colors phone:mt-3"
    >
      Áfram
    </button>
  );

  const result = revealed ? (
    <div
      ref={resultRef}
      role="group"
      tabIndex={-1}
      aria-labelledby={verdictId}
      className={wide ? 'outline-none' : 'mt-4 outline-none phone:mt-3'}
    >
      {children}
      <div className="mt-3 rounded-xl border-2 border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
        <p id={verdictId} className="font-bold">
          {held ? 'Spáin stóðst' : 'Spáin stóðst ekki'}
        </p>
        <div className="mt-1">{explanation}</div>
      </div>
    </div>
  ) : null;

  // On a laptop what happens is shown beside the question, as a lab bench
  // shows its apparatus beside its controls: Áfram comes where Sjá hvað gerist
  // was, on screen at 1366 by 768, and the set-up stays above the outcome so
  // before and after can be compared.
  if (wide) {
    return (
      <div
        className="max-w-4xl mx-auto bg-white rounded-xl shadow-lg p-6 grid grid-cols-[3fr_2fr] gap-6 items-start"
        data-prediction
      >
        <div className="space-y-3" data-prediction-view>
          {shownSetup}
          {result ??
            (!setup && (
              <p className="rounded-xl border-2 border-dashed border-warm-200 p-6 text-center text-sm text-warm-600">
                Hér sést hvað gerist þegar þú hefur spáð.
              </p>
            ))}
        </div>
        <div>
          {prompt}
          {choices}
          {action}
        </div>
      </div>
    );
  }

  // On a phone on its side the options and the button stand beside the question, so the button
  // is on screen when the question is. What happened comes under the question, in the wider
  // column that is left once only the option picked is shown, and Áfram stands level with its end,
  // where the page is scrolled to. `transition-none`: under reduced motion every property has a
  // transition of 0.01 ms, so the new columns would come a frame after the reveal has measured.
  if (land) {
    return (
      <div
        className={`grid gap-4 rounded-xl bg-white p-3 shadow-lg transition-none ${
          revealed
            ? 'grid-cols-[1fr_11rem] items-end'
            : `items-start ${shownSetup ? 'grid-cols-[3fr_2fr]' : 'grid-cols-2'}`
        }`}
        data-prediction
      >
        <div>
          {prompt}
          {result}
        </div>
        <div>
          {choices}
          {action}
        </div>
      </div>
    );
  }

  return (
    <div
      className="max-w-lg mx-auto bg-white rounded-xl shadow-lg p-4 sm:p-6 phone:p-3"
      data-prediction
    >
      {prompt}
      {choices}
      {result}
      {action}
    </div>
  );
}
