import { type ReactNode } from 'react';

import { PredictionStep, ResultScreen, SectionBar } from '@shared/components';
import { useKept } from '@shared/hooks';
import { formatDecimal, useItemTop, useScreenTop } from '@shared/utils';

import {
  EQUAL_COUNT,
  EQUAL_MASS,
  KANNA_PREDICTIONS,
  KANNA_SUMMARY,
  SHOP,
  countRow,
  nutOrderG,
  nutsInScrewOrderMass,
  screwOrderG,
  shopGrams,
  type ElementSample,
  type KannaPrediction,
} from '../data/kanna';
import {
  CountTable,
  ELEMENT_PILE,
  OnBalance,
  Pair,
  PanHeap,
  PanNuts,
  PanScrews,
} from './KannaViews';
import { Molvog } from './Molvog';

export const KANNA_TITLE = 'Kanna';

/** The predictions, and the balance that counts after them. */
const STEPS = KANNA_PREDICTIONS.length + 1;

const ELEMENT_NAME: Record<string, string> = {
  C: 'Kolefni',
  Mg: 'Magnesíum',
  Cu: 'Kopar',
  Al: 'Ál',
};

/** Two samples of elements, each on its balance. */
function Samples({ samples }: { samples: [ElementSample, ElementSample] }) {
  return (
    <Pair>
      {samples.map((sample) => (
        <OnBalance
          key={sample.symbol}
          caption={ELEMENT_NAME[sample.symbol]}
          shown={shopGrams(sample.grams)}
          load={ELEMENT_PILE[sample.symbol]}
        />
      ))}
    </Pair>
  );
}

const screwSample = (
  <OnBalance
    caption={`${SHOP.sample} skrúfur`}
    shown={shopGrams(SHOP.screwSampleG)}
    load={<PanScrews />}
  />
);

const screwOrder = (
  <OnBalance
    caption={`${SHOP.order} skrúfur`}
    shown={shopGrams(screwOrderG)}
    load={<PanHeap of="screws" />}
  />
);

/** The picture that belongs to the set-up: what is known before the question. */
const BEFORE: Record<KannaPrediction['id'], ReactNode> = {
  skrufur: screwSample,
  raer: (
    <Pair>
      {screwOrder}
      <OnBalance
        caption={`${SHOP.sample} rær`}
        shown={shopGrams(SHOP.nutSampleG)}
        load={<PanNuts />}
      />
    </Pair>
  ),
  'jafn-morg': <Samples samples={EQUAL_COUNT} />,
  'jafn-thungt': <Samples samples={EQUAL_MASS} />,
};

/** What the student sees once the prediction is in. */
const OUTCOME: Record<KannaPrediction['id'], ReactNode> = {
  skrufur: screwOrder,
  raer: (
    <Pair>
      <OnBalance
        caption={`${formatDecimal(nutsInScrewOrderMass, 0)} rær`}
        shown={shopGrams(screwOrderG)}
        load={<PanHeap of="nuts" />}
      />
      <OnBalance
        caption={`${SHOP.order} rær`}
        shown={shopGrams(nutOrderG)}
        load={<PanHeap of="nuts" size={nutOrderG / screwOrderG < 0.5 ? 0.6 : 0.8} />}
      />
    </Pair>
  ),
  'jafn-morg': <CountTable rows={EQUAL_COUNT.map(countRow)} />,
  'jafn-thungt': <CountTable rows={EQUAL_MASS.map(countRow)} />,
};

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Kanna: counting by weighing, met before part 1 names molar mass. Four
 * predictions take the idea from screws in a shop to atoms, and the balance
 * that counts lets the student weigh out a mole of two substances and see
 * that it weighs as many grams as one particle weighs in amu. Nothing is
 * counted here (`docs/game-ux-standard.md`).
 */
export function KannaScreen({ onBack, onComplete }: Props) {
  const [index, setIndex] = useKept('KannaScreen.index', 0);
  const done = index >= STEPS;
  const cardRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  useScreenTop(done ? 'done' : 'play');

  const page = 'min-h-screen bg-gradient-to-b from-blue-50 to-white px-3 py-4 sm:p-4 phone:pt-2';

  if (done) {
    return (
      <div className={`${page} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen title={KANNA_TITLE} onMenu={onBack}>
            {KANNA_SUMMARY}
          </ResultScreen>
        </div>
      </div>
    );
  }

  const advance = () => {
    if (index === STEPS - 1) onComplete();
    setIndex((n) => n + 1);
  };

  const prediction = KANNA_PREDICTIONS[index];

  return (
    <div className={page}>
      {/* A prediction is as wide as a lab bench on a laptop, and centres itself elsewhere. */}
      <div className="max-w-4xl mx-auto">
        <SectionBar
          title={KANNA_TITLE}
          onBack={onBack}
          position={{ current: index + 1, total: STEPS }}
        />
        <div ref={cardRef}>
          {prediction ? (
            <PredictionStep
              key={prediction.id}
              setup={
                <>
                  <p className="text-sm text-warm-700">{prediction.setup}</p>
                  <div className="mt-2">{BEFORE[prediction.id]}</div>
                </>
              }
              question={prediction.question}
              options={prediction.options}
              outcome={prediction.outcome}
              explanation={prediction.explanation}
              onDone={advance}
            >
              {OUTCOME[prediction.id]}
            </PredictionStep>
          ) : (
            <Molvog onDone={advance} />
          )}
        </div>
      </div>
    </div>
  );
}
