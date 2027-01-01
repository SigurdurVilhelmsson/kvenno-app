import type { ReactNode } from 'react';

import { PaperSection } from '@shared/components/PaperTasks';

import { CHAINS, DOUBLES, PAPER_TASKS, ringsOf } from '../data/bladaverkefni';
import { ringName } from '../data/hringur';
import { drawRing } from '../engine/haworth';
import { OneChain, Sheet } from './ChainPictures';
import { RingView } from './RingView';
import { ChainFigure, DoubleFigure, Figure } from './tasks';
import { ringInWords } from './words';

const ROW = 'flex flex-wrap items-end justify-center gap-x-4 gap-y-3';

const GIVEN = Object.fromEntries(
  Object.entries(CHAINS).map(([id, { name, chain }]) => [
    id,
    <div key={id} className="flex justify-center">
      <ChainFigure name={`D-${name}`} chain={chain} />
    </div>,
  ])
);

const FIGURES: Record<string, ReactNode> = {
  ...Object.fromEntries(
    Object.keys(CHAINS).map((id) => [
      id,
      <div key={id} className={ROW}>
        {ringsOf(id).map((ring) => (
          <Figure key={ring.anomer} name={ringName(ring)}>
            <RingView
              drawing={drawRing(ring)}
              label={`${ringName(ring)}. ${ringInWords(ring)}`}
              scale={1.1}
              numbered
              lit={1}
            />
          </Figure>
        ))}
      </div>,
    ])
  ),
  ...Object.fromEntries(
    Object.entries(DOUBLES).map(([id, { sugar }]) => [
      id,
      <div key={id} className="flex justify-center">
        <DoubleFigure sugar={sugar} ends />
      </div>,
    ])
  ),
  bomull: (
    <div className={ROW}>
      <figure className="w-44">
        <Sheet
          label="Sellulósi: beinar keðjur hlið við hlið með vetnistengjum á milli."
          length={8}
        />
        <figcaption className="text-center text-sm text-warm-700">sellulósi</figcaption>
      </figure>
      <figure className="w-44">
        <OneChain bond="α" length={12} label="Sterkja: keðjan vindur sig í gorm." />
        <figcaption className="text-center text-sm text-warm-700">sterkja</figcaption>
      </figure>
    </div>
  ),
};

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100 px-3 py-4 sm:p-4 phone:pt-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} given={GIVEN} figures={FIGURES} />
  </div>
);
