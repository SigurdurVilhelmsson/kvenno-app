import { type ReactNode } from 'react';

import { PredictionStep, ResultScreen, SectionBar } from '@shared/components';
import { useKept } from '@shared/hooks';
import { useItemTop, useScreenTop } from '@shared/utils';

import {
  FIRST_ENERGIES,
  KANNA_STEPS,
  KANNA_SUMMARY,
  SUCCESSIVE,
  shellFalls,
  type KannaStep,
} from '../data/jonunarorka';
import {
  BoronPicture,
  CalciumPicture,
  LithiumPicture,
  OxygenPicture,
  PotassiumPicture,
} from './KannaAtoms';
import { EnergyDots, SuccessiveBars } from './KannaViews';

export const KANNA_TITLE = 'Kanna';

const { As } = SUCCESSIVE;
const symbolBefore = (z: number) => FIRST_ENERGIES[z - 2].symbol;

/**
 * What the student sees once the prediction is in, beside the card's own picture. The first two
 * have nothing here: their picture opens on the atoms' shells and on the bars.
 */
const OUTCOME: Partial<Record<KannaStep['id'], ReactNode>> = {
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
    <EnergyDots groups={[FIRST_ENERGIES.map((e) => e.symbol)]} mark={['O', 'S']} values="marked" />
  ),
};

/** What the question is about. It opens on the outcome, save the bars of the unknown element. */
const SETUP: Record<KannaStep['id'], (revealed: boolean) => ReactNode> = {
  onnur: (revealed) => <PotassiumPicture revealed={revealed} />,
  stokk: (revealed) => <CalciumPicture revealed={revealed} />,
  othekkt: () => <SuccessiveBars name="Óþekkt frumefni X" energies={As.kJ} />,
  'nytt-hvolf': (revealed) => <LithiumPicture revealed={revealed} />,
  undirhvolf: (revealed) => <BoronPicture revealed={revealed} />,
  porun: (revealed) => <OxygenPicture revealed={revealed} />,
};

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Kanna: the evidence for shells and subshells, met as six predictions on the book's ionisation
 * energies before part 1 names the quantum numbers. Where the large jumps come says how many
 * valence electrons an atom has; where the small dips come says that a shell has subshells and
 * that the fourth p electron pairs. Nothing is counted (`docs/game-ux-standard.md`).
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
          setup={(revealed) => (
            <>
              <p className="text-sm text-warm-700">
                {step.setup} {step.drawn && <span className="sr-only">{step.drawn}</span>}
              </p>
              <div className="mt-2">{SETUP[step.id](revealed)}</div>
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
  );
}
