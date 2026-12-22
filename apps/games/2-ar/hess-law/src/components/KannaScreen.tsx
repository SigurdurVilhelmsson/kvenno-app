import { type ReactNode, useState } from 'react';

import { PredictionStep, ResultScreen, SectionBar } from '@shared/components';
import { useItemTop, useScreenTop } from '@shared/utils';

import { CupsView, LedgerView, SystemView } from './KannaViews';
import { KANNA_STEPS, KANNA_SUMMARY, type KannaStep } from '../data/kanna';

export const KANNA_TITLE = 'Kanna';

/** What the student sees once the prediction is in. */
const OUTCOME: Record<KannaStep['id'], ReactNode> = {
  handhitari: (
    <SystemView
      system="efnin í handhitaranum"
      surroundings="höndin og loftið"
      heat="out"
      note="q < 0: útvermið ferli"
    />
  ),
  bakstur: (
    <SystemView
      system="saltið og vatnið í pokanum"
      surroundings="ökklinn og loftið"
      heat="in"
      note="q > 0: innvermið ferli"
    />
  ),
  'tvo-glos': <CupsView when="after" />,
  bokhald: <LedgerView />,
  vir: <SystemView system="vírinn" surroundings="hendurnar" work="in" note="ΔU = q + w" />,
};

/** A picture that belongs to the set-up, where the question has a before. */
const BEFORE: Partial<Record<KannaStep['id'], ReactNode>> = {
  'tvo-glos': <CupsView when="before" />,
};

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Kanna: the opening of the book's chapter 5, met as five predictions before Stig 1
 * starts at ΔH. What a system is, which way heat goes and what its sign says, that heat
 * is not temperature, that what one side gives the other takes, and that work changes a
 * system's energy too. Nothing is counted (`docs/game-ux-standard.md`).
 */
export function KannaScreen({ onBack, onComplete }: Props) {
  const [index, setIndex] = useState(0);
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
