import { PaperSection } from '@shared/components/PaperTasks';

import { CURVE, FERILL, PAPER_TASKS } from '../data/bladaverkefni';
import { DecayGraph } from './DecayGraph';

const FIGURES = {
  [FERILL.id]: (
    <DecayGraph
      amount={CURVE.amount}
      half={CURVE.half}
      end={CURVE.end}
      timeTicks={[0, 6, 12, 18, 24]}
      amountTicks={[0, 20, 40, 60, 80]}
      timeName="Tími (klst.)"
      amountName="Virkni (MBq)"
      height={230}
      label="Graf af virkni á móti tíma. Ferillinn fer um 80 MBq í upphafi, 40 eftir 6 klst., 20 eftir 12, 10 eftir 18 og 5 eftir 24 klst."
    />
  ),
};

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100 px-3 py-4 sm:p-4 phone:pt-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} figures={FIGURES} />
  </div>
);
