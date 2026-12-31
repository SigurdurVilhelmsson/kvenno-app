import { PaperSection, PaperTable } from '@shared/components/PaperTasks';

import { PAPER_TASKS, TABLE } from '../data/bladaverkefni';

const FIGURES = {
  tafla: <PaperTable head={['Mól', 'Al', 'S', 'Al₂S₃']} rows={TABLE} />,
};

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white px-3 py-4 sm:p-4 phone:pt-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} figures={FIGURES} />
  </div>
);
