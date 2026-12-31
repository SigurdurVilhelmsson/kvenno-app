import { PaperSection, PaperTable } from '@shared/components/PaperTasks';

import { PAPER_TASKS, TABLES } from '../data/bladaverkefni';

const FIGURES = Object.fromEntries(
  TABLES.map(({ id, head, rows }) => [id, <PaperTable key={id} head={head} rows={rows} />])
);

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white px-3 py-4 sm:p-4 phone:pt-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} figures={FIGURES} />
  </div>
);
