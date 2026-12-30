import { type ReactNode } from 'react';

import { PredictionStep, SectionBar } from '@shared/components';
import { useKept } from '@shared/hooks';
import { useIsWide, useItemTop } from '@shared/utils';

import { GLASSES, KANNA_PREDICTIONS, pairingsOf, type KannaPrediction } from '../data/kanna';
import { KannaBench } from './KannaBench';
import { PairTable, Poured, PouredBeside, Unpoured } from './KannaViews';

/** The predictions, and the free pouring after them. */
const STEPS = KANNA_PREDICTIONS.length + 1;

/** The set-up: what is known before the question, in words and as glasses. */
function before(prediction: KannaPrediction): ReactNode {
  const glass = GLASSES[prediction.glass];
  // The pair question is about a glass already poured.
  if (prediction.id === 'par') return <PouredBeside glass={glass}>{prediction.setup}</PouredBeside>;
  return (
    <>
      <p className="text-sm text-warm-700">{prediction.setup}</p>
      <div className="mt-2">
        <Unpoured glass={glass} />
      </div>
    </>
  );
}

/** What the student sees once the prediction is in. */
function after(prediction: KannaPrediction): ReactNode {
  const glass = GLASSES[prediction.glass];
  if (prediction.id === 'par') return <PairTable pairs={pairingsOf(glass)} />;
  // The first glass shows a solid the next question asks the student to name.
  return <Poured glass={glass} named={prediction.id !== 'silfur'} />;
}

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

/**
 * Kanna — the discovery phase. No right or wrong, no score.
 *
 * Five glasses the student calls before they are poured (`data/kanna.ts`),
 * then the pouring bench, where any of the pairs can be tried freely. A
 * prediction is the step that makes a demonstration teach: the student commits
 * to what the glass will do, sees it, and reads why. The predictions build one
 * idea, that the solid is a new pairing of the ions in the glass, and they stop
 * at a glass the idea cannot settle, which is what part 1's table is for.
 *
 * A teaching page in the terms of `docs/game-ux-standard.md`: it opens with the
 * `SectionBar`, each prediction is the shared `PredictionStep`, and the bench
 * ends in the one orange button, `Áfram`, which goes on to part 1.
 */
export function KannaScreen({ onComplete, onBack }: Props) {
  const [index, setIndex] = useKept('KannaScreen.index', 0);
  const cardRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  const wide = useIsWide();

  const prediction = KANNA_PREDICTIONS[index];
  // A prediction is as wide as a lab bench on a laptop; the pouring bench keeps
  // the width it was fitted at.
  const frame = prediction ? 'max-w-4xl' : wide ? 'max-w-5xl' : 'max-w-3xl';

  return (
    <div className={`mx-auto ${frame}`}>
      <SectionBar title="Kanna" onBack={onBack} position={{ current: index + 1, total: STEPS }} />
      <div ref={cardRef}>
        {prediction ? (
          <PredictionStep
            key={prediction.id}
            setup={before(prediction)}
            question={prediction.question}
            options={prediction.options}
            outcome={prediction.outcome}
            explanation={prediction.explanation}
            onDone={() => setIndex((n) => n + 1)}
          >
            {after(prediction)}
          </PredictionStep>
        ) : (
          <KannaBench onComplete={onComplete} />
        )}
      </div>
    </div>
  );
}
