import { PaperSection, PaperTable } from '@shared/components/PaperTasks';

import { PAPER_TASKS, VERMI_ROWS } from '../data/bladaverkefni';

const GIVEN = Object.fromEntries(
  Object.entries(VERMI_ROWS).map(([id, rows]) => [
    id,
    <PaperTable key={id} head={['Efni', 'Myndunarvermi (kJ/mól)']} rows={rows} />,
  ])
);

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 phone:p-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} given={GIVEN} />
  </div>
);
