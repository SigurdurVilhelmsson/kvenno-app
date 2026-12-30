import { type ReactNode } from 'react';

import { PredictionStep, ResultScreen, SectionBar } from '@shared/components';
import { useKept } from '@shared/hooks';
import { useItemTop, useScreenTop } from '@shared/utils';

import { KANNA_STEPS, KANNA_SUMMARY, KANNA_TITLE, type KannaStep } from '../data/kanna';
import { CO2, H2O } from '../data/skautun';
import { ArrowLegend, SummedMolecule } from './DipoleViews';
import { FieldPicture, MethanePicture, WaterPicture } from './KannaPictures';

/** The picture of each step: what the student has to go on, and the answer in its place after. */
const PICTURE: Record<KannaStep['id'], (props: { revealed: boolean }) => ReactNode> = {
  metan: MethanePicture,
  vatn: WaterPicture,
  svid: FieldPicture,
};

/** What is seen besides, once the prediction is in: the field's reason, in arrows. */
const OUTCOME: Partial<Record<KannaStep['id'], ReactNode>> = {
  svid: (
    <div className="space-y-1.5">
      {/* Side by side on a laptop, where the reason then ends on screen, and on a phone on its side,
          where two stacked drawings fill the screen. */}
      <div className="grid gap-1 lg:grid-cols-2 lg:items-end phone-land:grid-cols-2 phone-land:items-start">
        <SummedMolecule molecule={CO2} narrow />
        <SummedMolecule molecule={H2O} narrow />
      </div>
      <div className="flex justify-center">
        <ArrowLegend sum />
      </div>
    </div>
  ),
};

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Kanna: the three ideas the levels rest on, each met as a prediction before it is explained.
 * A formula on paper is flat and methane is not; water's lone pairs press its bonds together;
 * and of two molecules with polar bonds, only the bent one turns in a field. Nothing is counted
 * (`docs/game-ux-standard.md`).
 */
export function KannaScreen({ onBack, onComplete }: Props) {
  const [index, setIndex] = useKept('KannaScreen.index', 0);
  const done = index >= KANNA_STEPS.length;
  const cardRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  if (done) {
    return (
      <ResultScreen title={KANNA_TITLE} onMenu={onBack}>
        {KANNA_SUMMARY}
      </ResultScreen>
    );
  }

  const step = KANNA_STEPS[index];
  const Picture = PICTURE[step.id];
  const advance = () => {
    if (index === KANNA_STEPS.length - 1) onComplete();
    setIndex((i) => i + 1);
  };

  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar
        title={KANNA_TITLE}
        onBack={onBack}
        position={{ current: index + 1, total: KANNA_STEPS.length }}
      />
      <div ref={cardRef}>
        <PredictionStep
          key={step.id}
          setup={(revealed) => (
            <div>
              <p
                className={`mb-2 text-sm text-warm-700 ${step.id === 'svid' ? '' : 'phone:sr-only'}`}
              >
                {step.setup}
              </p>
              <Picture revealed={revealed} />
            </div>
          )}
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
