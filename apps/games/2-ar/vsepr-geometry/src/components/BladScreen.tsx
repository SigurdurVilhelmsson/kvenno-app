import { PaperSection, PaperTable } from '@shared/components/PaperTasks';

import { BF3, HORN, HORN_ROWS, PAPER_TASKS, PF3, SKAUTUN } from '../data/bladaverkefni';
import { MoleculeDrawing } from './DipoleViews';

const GIVEN = {
  [HORN.id]: <PaperTable head={['Sameind', 'Tengjahorn']} rows={HORN_ROWS} />,
};
const FIGURES = {
  [SKAUTUN.id]: (
    <div className="grid grid-cols-2 gap-3">
      <figure className="rounded-lg border border-warm-200 bg-white p-2 text-center">
        <MoleculeDrawing
          molecule={BF3}
          arrows
          label="BF₃, flöt sameind. Þrjár örvar vísa að F með 120° á milli."
        />
        <figcaption className="text-sm font-semibold text-warm-800">BF₃, óskautuð</figcaption>
      </figure>
      <figure className="rounded-lg border border-warm-200 bg-white p-2 text-center">
        <MoleculeDrawing
          molecule={PF3}
          arrows
          label="PF₃, pýramídi með ótengt rafeindapar á P. Þrjár örvar vísa að F, allar frá ótengda parinu."
        />
        <figcaption className="text-sm font-semibold text-warm-800">PF₃, skautuð</figcaption>
      </figure>
    </div>
  ),
};

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 phone:p-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} given={GIVEN} figures={FIGURES} />
  </div>
);
