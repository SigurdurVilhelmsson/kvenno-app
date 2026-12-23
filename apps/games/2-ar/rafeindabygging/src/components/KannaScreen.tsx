import { type ReactNode, useState } from 'react';

import { PredictionStep, ResultScreen, SectionBar } from '@shared/components';
import { useItemTop, useScreenTop } from '@shared/utils';

import { EnergyDots, SuccessiveBars } from './KannaViews';
import { SubshellBoxes } from './SvigrumViews';
import {
  FIRST_ENERGIES,
  KANNA_STEPS,
  KANNA_SUMMARY,
  SUCCESSIVE,
  shellFalls,
  type KannaStep,
} from '../data/jonunarorka';
import { ROWS, expectedFilling } from '../engine/svigrum';

export const KANNA_TITLE = 'Kanna';

const { K, Ca, As } = SUCCESSIVE;
const symbolBefore = (z: number) => FIRST_ENERGIES[z - 2].symbol;
const P2 = ROWS.findIndex((r) => r.label === '2p');

/** What the student sees once the prediction is in. */
const OUTCOME: Record<KannaStep['id'], ReactNode> = {
  onnur: <SuccessiveBars name="Kalíum (K)" energies={K.kJ.slice(0, 4)} jump />,
  stokk: <SuccessiveBars name="Kalsíum (Ca)" energies={Ca.kJ.slice(0, 5)} jump />,
  othekkt: <SuccessiveBars name="X er arsen (As)" energies={As.kJ} jump />,
  // Each noble gas and the element after it, and nothing between: the dips inside a period are
  // the next two predictions.
  'nytt-hvolf': (
    <EnergyDots
      groups={shellFalls().map((e) => [symbolBefore(e.z), e.symbol])}
      mark={shellFalls().map((e) => e.symbol)}
    />
  ),
  undirhvolf: (
    <EnergyDots
      groups={[
        ['Li', 'Be', 'B'],
        ['Na', 'Mg', 'Al'],
      ]}
      mark={['B', 'Al']}
    />
  ),
  porun: (
    <>
      <EnergyDots
        groups={[FIRST_ENERGIES.map((e) => e.symbol)]}
        mark={['O', 'S']}
        values="marked"
      />
      <div className="mt-2 flex justify-center gap-6">
        <SubshellBoxes caption="Nitur" label="2p" boxes={expectedFilling(7)[P2]} />
        <SubshellBoxes caption="Súrefni" label="2p" boxes={expectedFilling(8)[P2]} />
      </div>
    </>
  ),
};

/** A picture that belongs to the set-up, where the question is about one. */
const BEFORE: Partial<Record<KannaStep['id'], ReactNode>> = {
  othekkt: <SuccessiveBars name="Óþekkt frumefni X" energies={As.kJ} />,
};

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Kanna: the evidence for shells and subshells, met as six predictions on the book's ionisation
 * energies before Stig 1 names the quantum numbers. Where the large jumps come says how many
 * valence electrons an atom has; where the small dips come says that a shell has subshells and
 * that the fourth p electron pairs. Nothing is counted (`docs/game-ux-standard.md`).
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
    setIndex((n) => n + 1);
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
