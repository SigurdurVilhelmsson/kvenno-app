import { type ReactNode } from 'react';

import { PredictionStep, ResultScreen, SectionBar } from '@shared/components';
import { useKept } from '@shared/hooks';
import { useItemTop, useScreenTop } from '@shared/utils';

import { KANNA_STEPS, KANNA_SUMMARY, type KannaStep } from '../data/kanna';
import { CupsView, LedgerCup, LedgerView, SystemView } from './KannaViews';

export const KANNA_TITLE = 'Kanna';

/** The picture on each prediction: as it stands, and what happens once the prediction is in. */
const PICTURE: Record<KannaStep['id'], (revealed: boolean) => ReactNode> = {
  handhitari: (revealed) => (
    <SystemView
      scene="handhitari"
      system="efnin í pokanum"
      surroundings="höndin og loftið"
      note="q < 0: útvermið ferli"
      revealed={revealed}
    />
  ),
  bakstur: (revealed) => (
    <SystemView
      scene="bakstur"
      system="saltið og vatnið"
      surroundings="ökklinn og loftið"
      note="q > 0: innvermið ferli"
      revealed={revealed}
    />
  ),
  'tvo-glos': (revealed) => <CupsView revealed={revealed} />,
  bokhald: (revealed) => <LedgerCup revealed={revealed} />,
  vir: (revealed) => (
    <SystemView
      scene="vir"
      system="vírinn"
      surroundings="hendurnar"
      note="ΔU = q + w"
      revealed={revealed}
    />
  ),
};

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Kanna: the opening of the book's chapter 5, met as five predictions before part 1
 * starts at ΔH. What a system is, which way heat goes and what its sign says, that heat
 * is not temperature, that what one side gives the other takes, and that work changes a
 * system's energy too. Nothing is counted (`docs/game-ux-standard.md`).
 */
export function KannaScreen({ onBack, onComplete }: Props) {
  const [index, setIndex] = useKept('KannaScreen.index', 0);
  const done = index >= KANNA_STEPS.length;
  const cardRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  useScreenTop(done ? 'done' : 'play');

  if (done) {
    return (
      <ResultScreen title={KANNA_TITLE} onMenu={onBack}>
        {KANNA_SUMMARY}
      </ResultScreen>
    );
  }

  const step = KANNA_STEPS[index];
  const advance = () => {
    if (index === KANNA_STEPS.length - 1) onComplete();
    setIndex((n) => n + 1);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <SectionBar
        title={KANNA_TITLE}
        onBack={onBack}
        position={{ current: index + 1, total: KANNA_STEPS.length }}
      />
      <div ref={cardRef}>
        <PredictionStep
          key={step.id}
          setup={(revealed) => (
            <>
              <p className="mb-2 text-sm text-warm-700">
                {step.setup} {step.named && <span className="phone:sr-only">{step.named}</span>}
              </p>
              {PICTURE[step.id](revealed)}
            </>
          )}
          question={step.question}
          options={step.options}
          outcome={step.outcome}
          explanation={step.explanation}
          onDone={advance}
        >
          {step.id === 'bokhald' ? <LedgerView /> : null}
        </PredictionStep>
      </div>
    </div>
  );
}
