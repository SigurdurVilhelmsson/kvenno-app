import { RatioFraction } from './RatioCard';
import { UnitsDisplay } from './UnitsDisplay';
import { asPrinted, formatNumber, type StepResult } from '../engine/units';

interface SolveTraceProps {
  start: StepResult['before'];
  steps: StepResult[];
  /** How many steps to show. The parent reveals them one at a time. */
  revealed: number;
  /** Index of the step that broke the chain, if any. */
  failedStep?: number;
  /** The starting measurement as written, trailing zeros included. */
  startLabel?: string;
}

/**
 * The chain worked one step at a time, with each step's cancellations struck out.
 *
 * A failing step is rendered like any other — the nonsense unit it produces is
 * shown rather than hidden behind an error. Seeing `g Mg·g Mg / mol Mg` on screen
 * is what makes an inverted ratio obvious; being told "wrong" does not. The
 * step that broke the chain is marked in amber: red is the verdict's alone.
 *
 * Each line is worked from the number printed on the line above, so it can be
 * followed on a calculator. The answer beside it comes from the unrounded value.
 */
export function SolveTrace({ start, steps, revealed, failedStep, startLabel }: SolveTraceProps) {
  const carried = [start.value];
  for (const { ratio } of steps) {
    carried.push(asPrinted((carried[carried.length - 1] * ratio.num.value) / ratio.den.value));
  }

  return (
    <ol className="space-y-3 phone:space-y-2" aria-live="polite">
      <li className="rounded-lg bg-white p-3 shadow-sm phone:p-2.5">
        <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-warm-500">
          Byrjun
        </span>
        <UnitsDisplay quantity={start} valueLabel={startLabel} className="text-lg" />
      </li>

      {steps.slice(0, revealed).map((step, index) => {
        const broke = index === failedStep;
        return (
          <li
            key={`${step.ratio.equivalence.id}-${index}`}
            className={`fade-in rounded-lg p-3 shadow-sm phone:p-2.5 ${
              broke ? 'border-2 border-amber-400 bg-amber-50' : 'bg-white'
            }`}
          >
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-warm-500 phone:mb-1">
              Skref {index + 1}
            </span>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-base">
              {/* The first step starts from the measurement, trailing zeros and all:
                  "5 g" under "Byrjun: 5,00 g" would be a second, different claim. */}
              <UnitsDisplay
                quantity={step.before}
                marks={step.marks.quantity}
                valueLabel={index === 0 ? startLabel : formatNumber(carried[index])}
              />
              <span aria-hidden="true" className="text-warm-400">
                ×
              </span>
              <RatioFraction ratio={step.ratio} marks={step.marks.ratio} />
              <span aria-hidden="true" className="text-warm-400">
                =
              </span>
              <UnitsDisplay
                quantity={step.after}
                valueLabel={formatNumber(carried[index + 1])}
                className={broke ? 'text-amber-800' : 'text-warm-900'}
              />
            </div>
            <p className="mt-2 text-sm text-warm-600 phone:mt-1">
              {step.cancelCount > 0
                ? `${step.cancelCount === 1 ? 'Ein eining styttist' : `${step.cancelCount} einingar styttast`} út.`
                : 'Ekkert styttist út: engin eining stendur bæði fyrir ofan og neðan strik.'}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
