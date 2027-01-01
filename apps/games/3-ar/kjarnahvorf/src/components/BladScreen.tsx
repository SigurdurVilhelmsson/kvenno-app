import { PaperSection } from '@shared/components/PaperTasks';

import { PAPER_TASKS } from '../data/bladaverkefni';

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100 px-3 py-4 sm:p-4 phone:pt-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} />
  </div>
);
