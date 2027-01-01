import type { ReactNode } from 'react';

import { PaperSection } from '@shared/components/PaperTasks';

import { PALMITIC } from '../data/acids';
import { FATS, PAPER_TASKS } from '../data/bladaverkefni';
import { AcidView, FatView } from './ChainView';
import { SoapDrop } from './pictures';

const FIGURES: Record<string, ReactNode> = {
  ...Object.fromEntries(
    Object.entries(FATS).map(([id, { fat }]) => [
      id,
      <div key={id} className="flex justify-center">
        <FatView acids={fat} step={13} />
      </div>,
    ])
  ),
  thvottur: (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <AcidView
        acid={PALMITIC}
        salt
        step={12}
        label="Sápa: löng keðja með 16 kolefnum, COO⁻ á endanum og Na⁺ við hliðina."
      />
      <SoapDrop around="halar-inn" />
    </div>
  ),
};

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100 px-3 py-4 sm:p-4 phone:pt-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} figures={FIGURES} />
  </div>
);
