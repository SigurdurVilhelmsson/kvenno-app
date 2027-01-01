import { PaperSection } from '@shared/components/PaperTasks';

import { FERILLINN, PAPER_TASKS } from '../data/bladaverkefni';
import { BindingCurve } from './BindingCurve';

const FIGURES = {
  [FERILLINN.id]: (
    <BindingCurve
      line
      ways
      height={230}
      marks={[
        { id: 'H-2', text: 'H-2' },
        { id: 'He-4', text: 'He-4' },
        { id: 'Fe-56', text: 'Fe-56' },
        { id: 'U-235', text: 'U-235', dx: -14 },
      ]}
      label="Ferillinn rís bratt frá vetni-2, fer um helíum-4, er hæstur við járn-56 og lækkar svo hægt til úrans-235. Ör sem heitir Samruni liggur upp frá vinstri endanum og ör sem heitir Klofnun upp frá þeim hægri."
    />
  ),
};

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100 px-3 py-4 sm:p-4 phone:pt-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} figures={FIGURES} />
  </div>
);
