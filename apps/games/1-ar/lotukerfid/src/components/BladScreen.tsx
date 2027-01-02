import { PaperSection } from '@shared/components/PaperTasks';

import { PAPER_TASKS } from '../data/bladaverkefni';

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white p-4 phone:p-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} />
  </div>
);
