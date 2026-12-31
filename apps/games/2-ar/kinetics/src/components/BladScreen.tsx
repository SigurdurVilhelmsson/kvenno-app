import { Orkurit } from '@shared/components/Orkurit';
import { PaperSection, PaperTable } from '@shared/components/PaperTasks';

import { PAPER_TASKS, PROFILE, RATE_TABLES, conc, rateText } from '../data/bladaverkefni';

const GIVEN = Object.fromEntries(
  Object.entries(RATE_TABLES).map(([id, runs]) => [
    id,
    <PaperTable
      key={id}
      head={['Tilraun', '[A] (M)', '[B] (M)', 'Hraði (M/s)']}
      rows={runs.map(({ a, b, rate }, i) => [i + 1, conc(a), conc(b), rateText(rate)])}
    />,
  ])
);
const FIGURES = { orkurit: <Orkurit profile={PROFILE} explained /> };

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 phone:p-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} given={GIVEN} figures={FIGURES} />
  </div>
);
