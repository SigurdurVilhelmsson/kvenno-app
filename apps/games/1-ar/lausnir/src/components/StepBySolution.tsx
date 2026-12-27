import { VerdictDetail } from '@shared/components';

import type { Problem } from '../types';

interface StepBySolutionProps {
  problem: Problem;
}

/**
 * The worked solution under a verdict that shows the answer: what is given,
 * then each step with its line of numbers. The lines are the problem's own
 * (`steps`), written with its question, so every number on them is the
 * question's or the line before's. The answer itself stands in the verdict
 * above.
 */
export function StepBySolution({ problem }: StepBySolutionProps) {
  return (
    <VerdictDetail>
      <h3 className="mb-1 font-bold">Útreikningur</h3>
      <div className="space-y-2 phone:space-y-1.5">
        {problem.steps.map((step) => (
          <div key={step.title}>
            <h4 className="font-semibold">{step.title}</h4>
            {step.lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        ))}
      </div>
    </VerdictDetail>
  );
}
