import { PaperSection, PaperTable } from '@shared/components/PaperTasks';

import {
  PAPER_TASKS,
  PAPER_TASKS_YEAR_1,
  SETS,
  SKAMMTATOLUR,
  SVIGRUM,
} from '../data/bladaverkefni';
import { SubshellBoxes } from './SvigrumViews';

const GIVEN = {
  [SKAMMTATOLUR.id]: <PaperTable head={['Sett', 'n', 'l', 'mₗ', 'mₛ']} rows={SETS} />,
};
const FIGURES = {
  [SVIGRUM.id]: (
    <div className="flex items-start justify-center gap-4">
      <SubshellBoxes label="3s" boxes={[2]} />
      <SubshellBoxes label="3p" boxes={[1, 1, 1]} />
    </div>
  ),
};

export const BladScreen = ({ year1, onBack }: { year1: boolean; onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 phone:p-2">
    <PaperSection
      tasks={year1 ? PAPER_TASKS_YEAR_1 : PAPER_TASKS}
      onBack={onBack}
      given={GIVEN}
      figures={FIGURES}
    />
  </div>
);
