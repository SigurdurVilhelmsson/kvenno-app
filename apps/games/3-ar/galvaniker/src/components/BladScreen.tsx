import { PaperSection } from '@shared/components/PaperTasks';
import { reads } from '@shared/engine/potentials';

import { CELLS, PAPER_TASKS } from '../data/bladaverkefni';
import { ecell2 } from '../engine/ker';
import { TwoHalfCells, cellWords } from './cells';

const FIGURES = Object.fromEntries(
  Object.entries(CELLS).map(([id, cell]) => [
    id,
    <TwoHalfCells
      key={id}
      left={cell.anode}
      right={cell.cathode}
      anode="left"
      bridge="KNO₃"
      reading={reads(ecell2(cell))}
      electrons="right"
      label={`${cellWords(cell.anode, cell.cathode)} Anóðan er vinstra megin og rafeindirnar fara um vírinn til hægri.`}
    />,
  ])
);

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100 px-3 py-4 sm:p-4 phone:pt-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} figures={FIGURES} />
  </div>
);
