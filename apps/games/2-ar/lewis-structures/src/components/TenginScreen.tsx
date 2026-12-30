import { type ReactNode } from 'react';

import { PredictionStep, ResultScreen, SectionBar, Unbroken } from '@shared/components';
import { useKept } from '@shared/hooks';
import { useItemTop, useScreenTop } from '@shared/utils';

import { TENGIN_STEPS, TENGIN_SUMMARY, type TenginStep } from '../data/tengin';
import { BondEnergies, BondLengths, CarbonatePicture } from './TenginViews';

export const KANNA_TITLE = 'Kanna';

/** Each question's picture: what is asked is a question mark until the prediction is in. */
const PICTURE: Record<TenginStep['id'], (props: { revealed: boolean }) => ReactNode> = {
  lengd: BondLengths,
  orka: BondEnergies,
  karbonat: CarbonatePicture,
};

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Kanna: what measurements say about bonds, met as three predictions before part 3 explains
 * vok. A bond of more electron pairs is shorter and stronger; the carbonate ion's three bonds
 * are alike, which no one Lewis formula shows. Nothing is counted
 * (`docs/game-ux-standard.md`).
 */
export function TenginScreen({ onBack, onComplete }: Props) {
  const [index, setIndex] = useKept('TenginScreen.index', 0);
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
  const Picture = PICTURE[step.id];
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
          setup={(revealed) => (
            <>
              <p className="mb-2 text-sm text-warm-700 phone:sr-only">
                <Unbroken text={step.setup} />
              </p>
              <Picture revealed={revealed} />
            </>
          )}
          question={step.question}
          options={step.options}
          outcome={step.outcome}
          explanation={step.explanation}
          onDone={advance}
        >
          {null}
        </PredictionStep>
      </div>
    </div>
  );
}
