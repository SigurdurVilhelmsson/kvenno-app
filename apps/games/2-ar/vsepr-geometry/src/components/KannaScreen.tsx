import { type ReactNode, useState } from 'react';

import { PredictionStep, ResultScreen, SectionBar } from '@shared/components';
import { useItemTop, useScreenTop } from '@shared/utils';

import {
  FLAT_CROSS,
  KANNA_STEPS,
  KANNA_SUMMARY,
  KANNA_TITLE,
  PAPER_ANGLE,
  TETRAHEDRAL_ANGLE,
  WATER_ANGLE,
  WATER_SITES,
  degrees,
  type KannaStep,
} from '../data/kanna';
import { CO2, H2O, SKAUTUN_ITEMS, drawingLabel, type SkautunItem } from '../data/skautun';
import { ArrowLegend, MoleculeDrawing, SummedMolecule } from './DipoleViews';

const METHANE = SKAUTUN_ITEMS.find((m) => m.id === 'ch4') as SkautunItem;

/** A picture that belongs to the set-up, where the question is about one. */
const BEFORE: Partial<Record<KannaStep['id'], ReactNode>> = {
  metan: (
    <MoleculeDrawing
      molecule={METHANE}
      sites={FLAT_CROSS}
      angle={{ between: [0, 2], label: degrees(PAPER_ANGLE) }}
      label={`Lewis-formúla metans á blaði: kolefni í miðju og fjögur vetnisatóm, upp, niður, til vinstri og til hægri, með ${degrees(PAPER_ANGLE)} á milli tengja.`}
      className="mx-auto"
    />
  ),
  svid: (
    // Side by side at every width: each drawing shrinks to its column on a narrow phone.
    <div className="mx-auto grid max-w-sm grid-cols-[6fr_5fr] items-center justify-items-center gap-2">
      <MoleculeDrawing molecule={CO2} label={drawingLabel(CO2, false)} />
      <MoleculeDrawing molecule={H2O} label={drawingLabel(H2O, false)} />
    </div>
  ),
};

/** What the student sees once the prediction is in. */
const OUTCOME: Record<KannaStep['id'], ReactNode> = {
  metan: (
    <MoleculeDrawing
      molecule={METHANE}
      angle={{ between: [0, 1], label: degrees(TETRAHEDRAL_ANGLE) }}
      label={`Metan sem ferflötungur: eitt tengi upp, eitt niður til vinstri, eitt sem vísar að þér og eitt sem vísar frá þér. Milli tengja eru ${degrees(TETRAHEDRAL_ANGLE)}.`}
      className="mx-auto"
    />
  ),
  vatn: (
    <MoleculeDrawing
      molecule={H2O}
      sites={WATER_SITES}
      angle={{ between: [0, 1], label: degrees(WATER_ANGLE) }}
      label={`Vatn: súrefni með tvö stök rafeindapör og tvö vetnisatóm. H–O–H hornið er ${degrees(WATER_ANGLE)}.`}
      className="mx-auto"
    />
  ),
  svid: (
    <div className="space-y-1.5">
      {/* Side by side on a phone on its side, where two stacked drawings fill the screen. */}
      <div className="grid gap-1 phone-land:grid-cols-2 phone-land:items-start">
        <SummedMolecule molecule={CO2} />
        <SummedMolecule molecule={H2O} />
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
  const [index, setIndex] = useState(0);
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
          setup={
            // A narrow picture stands beside its text: on a laptop the outcome under it then
            // ends on screen at 1366 by 768, and on a 375 by 548 phone the options and
            // `Sjá hvað gerist` do.
            <div className={step.id === 'metan' ? 'flex items-center gap-3 lg:gap-5' : ''}>
              <p className="min-w-0 flex-1 text-sm text-warm-700">{step.setup}</p>
              {BEFORE[step.id] && (
                <div className={step.id === 'metan' ? 'shrink-0' : 'mt-2'}>{BEFORE[step.id]}</div>
              )}
            </div>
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
