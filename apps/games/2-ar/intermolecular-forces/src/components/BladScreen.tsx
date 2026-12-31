import { PaperSection, PaperTable } from '@shared/components/PaperTasks';

import { HALOGENAR, HALOGEN_ROWS, PAPER_TASKS, VETNISTENGI } from '../data/bladaverkefni';
import { PAIR_ITEMS } from '../data/vetnistengi';
import { PairView } from './PairView';

const METHANOL_WATER = PAIR_ITEMS.find(({ id }) => id === 'metanol-vatn')!;
const GIVEN = {
  [HALOGENAR.id]: <PaperTable head={['Efni', 'Hamur við stofuhita']} rows={HALOGEN_ROWS} />,
};
const FIGURES = {
  [VETNISTENGI.id]: (
    <figure className="text-center">
      <PairView
        pair={METHANOL_WATER.pair}
        label="Metanól og vatn. Punktalína er á milli H í OH-hópi metanóls og O í vatni."
        bond={['a-h', 'b-o']}
      />
      <figcaption className="mt-1 text-sm text-warm-700">
        H í metanóli er δ+ og O í vatni er δ−.
      </figcaption>
    </figure>
  ),
};

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 phone:p-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} given={GIVEN} figures={FIGURES} />
  </div>
);
