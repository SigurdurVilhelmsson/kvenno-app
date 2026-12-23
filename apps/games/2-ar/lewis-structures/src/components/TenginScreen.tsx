import { type ReactNode, useState } from 'react';

import { PredictionStep, ResultScreen, SectionBar } from '@shared/components';
import { useItemTop, useScreenTop } from '@shared/utils';

import { BondEnergies, BondLengths, CarbonateBonds, CarbonateFormula } from './TenginViews';
import { CC_BONDS, TENGIN_STEPS, TENGIN_SUMMARY, type TenginStep } from '../data/tengin';

export const KANNA_TITLE = 'Kanna';

/** What the student sees once the prediction is in. */
const OUTCOME: Record<TenginStep['id'], ReactNode> = {
  lengd: <BondLengths bonds={CC_BONDS} />,
  orka: <BondEnergies bonds={CC_BONDS} />,
  karbonat: <CarbonateBonds />,
};

/** A picture that belongs to the set-up, where the question is about one. */
const BEFORE: Partial<Record<TenginStep['id'], ReactNode>> = {
  karbonat: <CarbonateFormula />,
};

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Kanna: what measurements say about bonds, met as three predictions before Stig 3 explains
 * vok. A bond of more electron pairs is shorter and stronger; the carbonate ion's three bonds
 * are alike, which no one Lewis formula shows. Nothing is counted
 * (`docs/game-ux-standard.md`).
 */
export function TenginScreen({ onBack, onComplete }: Props) {
  const [index, setIndex] = useState(0);
  const done = index >= TENGIN_STEPS.length;
  const cardRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  if (done) {
    return (
      <ResultScreen title={KANNA_TITLE} onMenu={onBack}>
        {TENGIN_SUMMARY}
      </ResultScreen>
    );
  }

  const step = TENGIN_STEPS[index];
  const advance = () => {
    if (index === TENGIN_STEPS.length - 1) onComplete();
    setIndex((n) => n + 1);
  };

  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar
        title={KANNA_TITLE}
        onBack={onBack}
        position={{ current: index + 1, total: TENGIN_STEPS.length }}
      />
      <div ref={cardRef}>
        <PredictionStep
          key={step.id}
          setup={
            <>
              <p className="text-sm text-warm-700">{step.setup}</p>
              {BEFORE[step.id] && <div className="mt-2">{BEFORE[step.id]}</div>}
            </>
          }
          question={step.question}
          options={step.options}
          outcome={step.outcome}
          explanation={step.explanation}
          onDone={advance}
        >
          {OUTCOME[step.id]}
        </PredictionStep>
      </div>
    </div>
  );
}
