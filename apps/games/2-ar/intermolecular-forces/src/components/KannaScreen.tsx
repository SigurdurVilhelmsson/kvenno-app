import { type ReactNode, useState } from 'react';

import { PredictionStep, ResultScreen, SectionBar } from '@shared/components';
import { useItemTop, useScreenTop } from '@shared/utils';

import {
  GRAPH_SAID,
  KANNA_STEPS,
  KANNA_SUMMARY,
  PAIR_CAPTIONS,
  type KannaStep,
} from '../data/hydrides';
import { ETHANOL_PAIR, ETHER_PAIR, WATER_PAIR } from '../data/vetnistengi';
import { type Pair, nearestBond } from '../engine/vetnistengi';
import { HydrideGraph } from './HydrideGraph';
import { PairView } from './PairView';

export const KANNA_TITLE = 'Kanna';

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

function Drawn({ pair, caption, label }: { pair: Pair; caption: string; label: string }) {
  return (
    <figure className="mx-auto w-full">
      <PairView pair={pair} label={label} bond={nearestBond(pair)} small />
      <figcaption className="mt-1 text-center text-xs text-warm-600">{caption}</figcaption>
    </figure>
  );
}

/** What stands beside the question, where a graph poses it. It never holds the answer. */
const BEFORE: Partial<Record<KannaStep['id'], ReactNode>> = {
  vatn: <HydrideGraph groups={[16]} lightest="trend" said={GRAPH_SAID.flokkur16Stefna} />,
  'ammoniak-og-hf': (
    <HydrideGraph groups={[15, 17]} lightest="trend" said={GRAPH_SAID.flokkar15og17Stefna} />
  ),
};

/** What the student sees once the prediction is in. */
const OUTCOME: Record<KannaStep['id'], ReactNode> = {
  'flokkur-14': <HydrideGraph groups={[14]} lightest="point" said={GRAPH_SAID.flokkur14} />,
  vatn: <HydrideGraph groups={[16]} lightest="both" said={GRAPH_SAID.flokkur16} />,
  'ammoniak-og-hf': (
    <HydrideGraph groups={[15, 17]} lightest="both" said={GRAPH_SAID.flokkar15og17} />
  ),
  eter: (
    <div className="space-y-3">
      <Drawn
        pair={ETHANOL_PAIR}
        label="Tvær etanólsameindir. Vetnistengi liggur frá H á súrefni annarrar að O í hinni."
        caption={PAIR_CAPTIONS.etanol}
      />
      <Drawn
        pair={ETHER_PAIR}
        label="Tvær dímetýletersameindir. Ekkert vetnistengi er á milli þeirra."
        caption={PAIR_CAPTIONS.eter}
      />
    </div>
  ),
  styrkur: (
    <Drawn
      pair={WATER_PAIR}
      label="Tvær vatnssameindir. Vetnistengi liggur frá H í annarri að O í hinni."
      caption={PAIR_CAPTIONS.vatn}
    />
  ),
};

/**
 * Kanna: five predictions on boiling points, before any force is named. The hydrides of group
 * 14 set the trend that London-kraftar give; water, ammonia and hydrogen fluoride break it, and
 * what breaks it is then given its name. Each step is the shared predict-then-see screen and
 * none is counted (`docs/game-ux-standard.md`).
 */
export function KannaScreen({ onComplete, onBack }: Props) {
  const [index, setIndex] = useState(0);
  const done = index >= KANNA_STEPS.length;
  const cardRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  if (done) {
    return (
      <div className={`${PAGE} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen title={KANNA_TITLE} onMenu={onBack}>
            {KANNA_SUMMARY}
          </ResultScreen>
        </div>
      </div>
    );
  }

  const step = KANNA_STEPS[index];
  const advance = () => {
    if (index === KANNA_STEPS.length - 1) onComplete();
    setIndex((n) => n + 1);
  };

  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-4xl">
        <SectionBar
          title={KANNA_TITLE}
          onBack={onBack}
          position={{ current: index + 1, total: KANNA_STEPS.length }}
        />
        <div ref={cardRef}>
          <PredictionStep
            key={step.id}
            // The outcome draws the same graph with the answer in it, so the graph that poses
            // the question gives way to it.
            setup={(revealed) => (
              <>
                <p className="text-sm text-warm-700">{step.setup}</p>
                {!revealed && BEFORE[step.id] && <div className="mt-2">{BEFORE[step.id]}</div>}
              </>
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
    </div>
  );
}
