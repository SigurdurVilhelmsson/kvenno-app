import { PaperSection } from '@shared/components/PaperTasks';

import { LINURIT, PAPER_TASKS } from '../data/bladaverkefni';
import { ZeffGraph } from './ZeffGraph';

const GIVEN = {
  [LINURIT.id]: (
    <ZeffGraph
      lines={[{ id: 'slater' }]}
      label="Línurit af virkri kjarnhleðslu, frá liþíum til argons. Hún hækkar frá liþíum til neons, fellur við natríum og hækkar aftur til argons."
    />
  ),
};

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100 px-3 py-4 sm:p-4 phone:pt-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} given={GIVEN} />
  </div>
);
